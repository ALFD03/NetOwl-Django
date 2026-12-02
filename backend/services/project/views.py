"""Informe mensual de Proyectos y configuración de su catálogo."""

from django.db import IntegrityError
from pydantic import BaseModel, Field

from core.config import DB_SCHEMA
from core.database import DBConnector
from core.exports import header_key
from core.utils import parse_jsonb
from services.config.api import ApiError, endpoint
from services.config.periods import visible_periods

from .analytics.tables import REPORTS
from .models import TERMINAL_ROLES, ProjectKind, ProjectStage, ProjectTag, StageRole, TagRole


class ReportQuery(BaseModel):
    period: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")


class StageBody(BaseModel):
    project: ProjectKind
    external_id: int = Field(gt=0, le=2_147_483_647)
    name: str = Field(min_length=1, max_length=160)
    role: StageRole


class TagBody(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    role: TagRole


@endpoint(perms=["can_view_project"], query=ReportQuery, nullable=True)
def dashboard(request, *, query):
    """Sirve solo los periodos autorizados para la cuenta."""
    db = DBConnector()
    table = f'"{DB_SCHEMA}"."{REPORTS.name}"'
    period_rows = db.query(f"SELECT period FROM {table} ORDER BY period DESC")
    periods = visible_periods(request, period_rows["period"].tolist())
    period = query.period if query.period in periods else next(iter(periods), None)
    report = (
        db.query(f"SELECT payload FROM {table} WHERE period = %s", [period]) if period else None
    )
    return {
        "periods": periods,
        "period": period,
        "activities": parse_jsonb(report["payload"].iloc[0])
        if report is not None and not report.empty
        else {},
    }


def _choices(options):
    return [{"value": value, "label": label} for value, label in options.choices]


@endpoint(perms=["can_manage_project_catalog"])
def catalog(request):
    """Etapas por proyecto y reglas explícitas de etiquetas."""
    stages = ProjectStage.objects.values("project", "external_id", "name", "role")
    return {
        "projects": _choices(ProjectKind),
        "stage_roles": _choices(StageRole),
        "tag_roles": _choices(TagRole),
        "stages": [dict(stage, terminal=stage["role"] in TERMINAL_ROLES) for stage in stages],
        "tags": list(ProjectTag.objects.values("name", "role")),
    }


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
        ProjectStage.objects.update_or_create(
            project=body.project,
            external_id=body.external_id,
            defaults={"name": name, "name_key": key, "role": body.role},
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
