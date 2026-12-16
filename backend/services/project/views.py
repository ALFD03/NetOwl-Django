"""Informe mensual de Proyectos y configuración de su catálogo."""

from django.db import IntegrityError, transaction
from pydantic import BaseModel, Field

from core.config import DB_SCHEMA
from core.database import DBConnector
from core.exports import header_key
from core.utils import parse_jsonb
from services.config.api import ApiError, endpoint
from services.config.periods import visible_periods

from .analytics.config import MAX_STAGE_ID
from .analytics.dimensions import detect_tag, load_dimensions
from .analytics.history import summarize_history
from .analytics.queries import observed_stage_ids
from .analytics.tables import REPORTS, TASKS
from .models import TERMINAL_ROLES, ProjectKind, ProjectStage, ProjectTag, StageRole, TagRole

STAGE_TYPES = {
    StageRole.OPEN: "Activa",
    StageRole.DONE: "Terminal positiva",
    StageRole.CANCELLED: "Terminal negativa",
    StageRole.IGNORE: "Ignorada",
}
ACTIVE_STAGE_ROLES = {
    "asignado": StageRole.WAITING,
    "en progreso": StageRole.IN_PROGRESS,
    "por facturar": StageRole.BILLING,
}
REPORT_TABLE = f'"{DB_SCHEMA}"."{REPORTS.name}"'


class ReportQuery(BaseModel):
    period: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")


class StageBody(BaseModel):
    project: ProjectKind
    external_id: int = Field(gt=0, le=MAX_STAGE_ID)
    name: str = Field(min_length=1, max_length=160)
    role: StageRole


class TagBody(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    role: TagRole


class TagBatchBody(BaseModel):
    tags: list[TagBody] = Field(min_length=1, max_length=5000)


@endpoint(perms=["can_view_project"], query=ReportQuery, nullable=True)
def dashboard(request, *, query):
    """Sirve solo los periodos autorizados para la cuenta."""
    db = DBConnector()
    periods = _periods(request, db)
    return _monthly_report(db, periods, query.period)


def _monthly_report(db, periods, requested):
    period = requested if requested in periods else next(iter(periods), None)
    report = (
        db.query(f"SELECT payload FROM {REPORT_TABLE} WHERE period = %s", [period])
        if period
        else None
    )
    activities = (
        parse_jsonb(report["payload"].iloc[0]) if report is not None and not report.empty else {}
    )
    for activity in activities.values():
        activity.pop("duration_samples", None)
    return {"periods": periods, "period": period, "activities": activities}


def _periods(request, db):
    period_rows = db.query(f"SELECT period FROM {REPORT_TABLE} ORDER BY period DESC")
    return visible_periods(request, period_rows["period"].tolist())


@endpoint(perms=["can_view_project"], query=ReportQuery, nullable=True)
def results(request, *, query):
    """Devuelve el historial de cierres y el detalle de un periodo visible."""
    db = DBConnector()
    periods = _periods(request, db)
    detail = _monthly_report(db, periods, query.period)
    if not periods:
        return {**detail, "history": []}

    rows = db.query(
        f"""
        SELECT period, jsonb_object_agg(
            activity.key, (activity.value -> 'summary') - 'stages' - 'composition'
        ) AS activities
        FROM {REPORT_TABLE}
        CROSS JOIN LATERAL jsonb_each(payload) AS activity
        WHERE period = ANY(%s)
        GROUP BY period
        ORDER BY period DESC
        """,
        [periods],
    )
    return {
        **detail,
        "history": [
            {"period": row.period, "activities": parse_jsonb(row.activities)}
            for row in rows.itertuples(index=False)
        ],
    }


@endpoint(perms=["can_view_project"], query=ReportQuery, nullable=True)
def history(request, *, query):
    """Consolida los periodos visibles antes de calcular estadísticas históricas."""
    db = DBConnector()
    periods = _periods(request, db)
    selected = query.period if query.period in periods else None
    rows = (
        db.query(
            f"SELECT period, payload FROM {REPORT_TABLE} WHERE period = ANY(%s) ORDER BY period",
            [[selected] if selected else periods],
        )
        if periods
        else None
    )
    summary = summarize_history(rows.itertuples(index=False) if rows is not None else ())
    return {"periods": periods, "period": selected, **summary}


def _choices(options):
    return [{"value": value, "label": label} for value, label in options.choices]


def _tag_notifications(rules, stages):
    db = DBConnector()
    observed = {}
    active_labels = set()
    geography = set()
    if db.table_exists(TASKS.name):
        rows = db.query(
            "SELECT DISTINCT tag, task.project, task.stage_id, task.subscription, task.zone, "
            f'task.branch FROM "{DB_SCHEMA}"."{TASKS.name}" AS task '
            "CROSS JOIN LATERAL jsonb_array_elements_text(task.tags) AS labels(tag) "
            "ORDER BY tag"
        )
        if not rows.empty:
            geography = load_dimensions(db, rows)

            cancelled_stages = {
                (stage["project"], stage["external_id"])
                for stage in stages
                if stage["role"] == StageRole.CANCELLED
            }
            for row in rows.itertuples(index=False):
                if not row.tag:
                    continue
                key = header_key(row.tag)
                if not key:
                    continue
                observed.setdefault(key, row.tag)
                if (row.project, row.stage_id) not in cancelled_stages:
                    active_labels.add(key)
    detected = []
    for key, name in observed.items():
        if key in rules:
            continue
        role, label, inferred = detect_tag(name, geography)
        review = inferred or role is None
        if review and key not in active_labels:
            role = TagRole.REASON
        detected.append({"name": name, "role": role, "detected_label": label, "review": review})
    return {
        "tag_roles": _choices(TagRole),
        "tags": [
            {"name": tag["name"], "role": tag["role"]}
            for tag in rules.values()
        ],
        "detected_tags": sorted(detected, key=lambda tag: tag["name"].casefold()),
    }


def _stage_options():
    return {
        "projects": _choices(ProjectKind),
        "stage_roles": [{"value": role, "label": label} for role, label in STAGE_TYPES.items()],
    }


@endpoint(perms=["can_manage_project_catalog"])
def catalog(request):
    """Devuelve las etapas y etiquetas registradas."""
    stages = ProjectStage.objects.exclude(role=StageRole.IGNORE).values(
        "project", "external_id", "name", "role"
    )
    return {
        **_stage_options(),
        "stages": [
            {**stage, "role": stage["role"] if stage["role"] in TERMINAL_ROLES else StageRole.OPEN}
            for stage in stages
        ],
        "tag_roles": _choices(TagRole),
        "tags": list(ProjectTag.objects.exclude(role=TagRole.IGNORE).values("name", "role")),
    }


@endpoint(perms=["can_manage_project_catalog"])
def stage_notifications(request):
    """Detecta IDs de etapas actuales e históricas en las tareas importadas."""
    saved = list(ProjectStage.objects.values("project", "external_id", "name", "role"))
    known = {(stage["project"], stage["external_id"]) for stage in saved}
    detected = [
        {"project": project, "external_id": stage_id, "name": "", "role": StageRole.OPEN}
        for project, stage_id in sorted(observed_stage_ids(DBConnector()) - known)
    ]
    return {
        **_stage_options(),
        "detected_stages": detected,
        "ignored_stages": [stage for stage in saved if stage["role"] == StageRole.IGNORE],
    }


@endpoint(perms=["can_manage_project_catalog"], nullable=True)
def tag_notifications(request):
    rules = {tag["name_key"]: tag for tag in ProjectTag.objects.values("name", "name_key", "role")}
    stages = ProjectStage.objects.values("project", "external_id", "role")
    return _tag_notifications(rules, stages)


def _normalized_name(value):
    name = " ".join(value.split())
    key = header_key(name)
    if not key or len(key) > 160:
        raise ApiError("Indica un nombre válido.")
    return name, key


@endpoint(methods=["POST"], perms=["can_manage_project_catalog"], rate="60/m", body=StageBody)
def save_stage(request, *, body):
    """Crea o actualiza la etapa identificada por el proyecto y su ID de Odoo."""
    name, key = _normalized_name(body.name)
    try:
        with transaction.atomic():
            stages = ProjectStage.objects.select_for_update()
            entry = stages.filter(project=body.project, external_id=body.external_id).first()
            role = body.role
            if role == StageRole.OPEN:
                # La etapa sigue siendo activa y conserva su participación en los tiempos.
                previous = entry.role if entry else None
                role = (
                    previous
                    if previous in ACTIVE_STAGE_ROLES.values()
                    else ACTIVE_STAGE_ROLES.get(key, StageRole.OPEN)
                )
            stages.update_or_create(
                project=body.project,
                external_id=body.external_id,
                defaults={"name": name, "name_key": key, "role": role},
            )
    except IntegrityError as exc:
        raise ApiError(f"Ya existe una etapa «{name}» en este proyecto.", 409) from exc
    return {"message": "Etapa guardada. Ejecuta de nuevo el análisis para aplicar el cambio."}


@endpoint(methods=["POST"], perms=["can_manage_project_catalog"], rate="60/m", body=TagBody)
def save_tag(request, *, body):
    """Registra la clasificación de una etiqueta por su nombre en Odoo."""
    name, key = _normalized_name(body.name)
    ProjectTag.objects.update_or_create(name_key=key, defaults={"name": name, "role": body.role})
    return {"message": "Etiqueta guardada. Ejecuta de nuevo el análisis para aplicar el cambio."}


@endpoint(methods=["POST"], perms=["can_manage_project_catalog"], rate="60/m", body=TagBatchBody)
def save_tags(request, *, body):
    """Aplica las reglas seleccionadas en una sola escritura."""
    tags = {}
    for entry in body.tags:
        name, key = _normalized_name(entry.name)
        tags[key] = ProjectTag(name=name, name_key=key, role=entry.role)
    ProjectTag.objects.bulk_create(
        tags.values(),
        update_conflicts=True,
        update_fields=["name", "role"],
        unique_fields=["name_key"],
    )
    return {"message": f"Reglas guardadas: {len(tags)}. Recalcula el periodo para aplicarlas."}
