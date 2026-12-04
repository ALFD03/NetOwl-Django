"""Consolida el corte mensual de instalaciones y asistencias técnicas."""

from collections import Counter
from datetime import timedelta

import pandas as pd
from django.utils import timezone

from core.config import DB_SCHEMA
from core.database import DBConnector
from core.durations import duration_stats
from core.exports import header_key
from core.models import Period
from core.tables import upsert
from core.utils import clean_json_nullable, parse_jsonb

from ..models import TERMINAL_ROLES, ProjectKind, ProjectStage, ProjectTag, StageRole
from .dimensions import classify_tags, load_dimensions
from .tables import REPORTS, TASKS

DIMENSIONS = ("zone", "branch", "crew", "site")


def _rate(count, total):
    return round(100 * count / total, 2) if total else 0.0


def _outcomes(tasks):
    total = len(tasks)
    done = tasks["outcome"].eq(StageRole.DONE)
    cancelled = tasks["outcome"].eq(StageRole.CANCELLED)
    pending = ~(done | cancelled)
    return {
        "total": total,
        "done": int(done.sum()),
        "cancelled": int(cancelled.sum()),
        "pending": int(pending.sum()),
        "done_rate": _rate(done.sum(), total),
        "cancelled_rate": _rate(cancelled.sum(), total),
        "pending_rate": _rate(pending.sum(), total),
    }


def _ages(start, end):
    hours = (end - start).dt.total_seconds() / 3600
    return hours.where(hours >= 0)


def _reasons(tasks):
    cancelled = tasks[tasks["outcome"].eq(StageRole.CANCELLED)]
    labels = {}
    counts = Counter()
    for reasons in cancelled["reasons"]:
        keys = {header_key(reason): reason for reason in reasons}
        labels.update(keys)
        counts.update(keys.keys())
    reasons = [{"label": labels[key], "count": count} for key, count in counts.most_common()]
    missing = int(cancelled["reasons"].map(len).eq(0).sum())
    return {"items": reasons, "unclassified": missing}


def _summary(tasks, stages):
    rates = _outcomes(tasks)
    composition = []
    for outcome in (StageRole.DONE, StageRole.CANCELLED):
        for new in (True, False):
            count = int((tasks["outcome"].eq(outcome) & tasks["new"].eq(new)).sum())
            composition.append(
                {"outcome": outcome, "new": new, "count": count, "rate": _rate(count, len(tasks))}
            )
    return {
        **rates,
        "composition": composition,
        "durations": {
            field: duration_stats(tasks[field], digits=4)
            for field in (
                "completion_hours",
                "assignment_hours",
                "waiting_hours",
                "work_hours",
                "manager_hours",
            )
        },
        "stages": [
            {
                "id": stage.external_id,
                "label": stage.name,
                "terminal": stage.role in TERMINAL_ROLES,
                "stats": duration_stats(tasks[f"stage_{stage.external_id}"], digits=4),
            }
            for stage in stages
        ],
    }


def analyze_tasks(tasks, stages, start, cutoff, geography, rules):
    """Reconstruye el estado al cierre con la creación y el último cambio de etapa."""
    tasks = tasks.copy()
    stage_roles = {stage.external_id: stage.role for stage in stages}
    roles = tasks["stage_id"].map(stage_roles)
    terminal = roles.isin(TERMINAL_ROLES)
    updated = pd.to_datetime(tasks["stage_updated_at"])
    created = pd.to_datetime(tasks["created_at"])
    eligible = created.lt(cutoff) & ~(terminal & updated.lt(start))
    tasks = tasks.loc[eligible].copy()
    roles, terminal, updated, created = (
        series.loc[eligible] for series in (roles, terminal, updated, created)
    )
    closed = terminal & updated.lt(cutoff)
    tasks["new"] = created.ge(start)
    tasks["outcome"] = roles.where(closed, StageRole.OPEN)
    tasks["completion_hours"] = _ages(created, updated.where(closed & roles.eq(StageRole.DONE)))
    tasks["assignment_hours"] = _ages(
        pd.to_datetime(tasks["assigned_at"]),
        updated.where(updated.lt(cutoff)),
    )

    available = closed | pd.to_datetime(tasks["imported_at"]).lt(cutoff)
    samples = tasks["stage_seconds"].where(available)
    for stage in stages:
        column = f"stage_{stage.external_id}"
        tasks[column] = (
            samples.map(
                lambda values, key=str(stage.external_id): (
                    values.get(key) if isinstance(values, dict) else None
                ),
            ).astype(float)
            / 3600
        )

    for field, roles_for_duration in (
        ("waiting_hours", {StageRole.WAITING}),
        ("work_hours", {StageRole.IN_PROGRESS}),
        ("manager_hours", {StageRole.IN_PROGRESS, StageRole.BILLING}),
    ):
        columns = [
            f"stage_{stage.external_id}" for stage in stages if stage.role in roles_for_duration
        ]
        tasks[field] = tasks[columns].sum(axis=1, min_count=1)

    classified = [
        classify_tags(tags, role, geography, rules)
        for tags, role in zip(tasks["tags"], roles, strict=True)
    ]
    tasks["manager"] = [manager for manager, _ in classified]
    tasks["reasons"] = [reasons for _, reasons in classified]
    dimensions = {
        column: [
            {"label": label if pd.notna(label) else None, **_summary(group, stages)}
            for label, group in tasks.groupby(column, dropna=False)
        ]
        for column in DIMENSIONS
    }
    return {
        "summary": _summary(tasks, stages),
        "duration_samples": {
            "completion": tasks["completion_hours"].dropna().tolist(),
            "stages": {
                str(stage.external_id): tasks[f"stage_{stage.external_id}"].dropna().tolist()
                for stage in stages
            },
        },
        "dimensions": dimensions,
        "cancellation_reasons": {
            "global": _reasons(tasks),
            "crews": [
                {"label": label if pd.notna(label) else None, **_reasons(group)}
                for label, group in tasks[tasks["outcome"].eq(StageRole.CANCELLED)].groupby(
                    "crew", dropna=False
                )
            ],
        },
        "managers": [
            {
                "label": group["manager"].iloc[0],
                **_outcomes(group),
                "hours_total": round(float(group["manager_hours"].sum()), 4),
                "hours": duration_stats(group["manager_hours"], digits=4),
            }
            for _, group in tasks.dropna(subset=["manager"]).groupby(
                tasks["manager"].map(lambda value: header_key(value) if value else None)
            )
        ]
        if tasks["manager"].notna().any()
        else [],
    }


def run_project_analysis(month, progress):
    """Guarda las dos actividades del mes en una sola transacción."""
    period = Period.build(f"{month}-01")
    end = period.end_date + timedelta(seconds=1)
    cutoff = min(end, timezone.localtime().replace(tzinfo=None))
    db = DBConnector()
    tasks = db.query(
        'SELECT project, subscription, zone, branch, crew, stage_id, tags, created_at, '
        'assigned_at, stage_updated_at, stage_seconds, imported_at '
        f'FROM "{DB_SCHEMA}"."{TASKS.name}" WHERE created_at < %s',
        [cutoff],
    )
    if tasks.empty:
        message = "No hay tareas de Proyectos cargadas hasta el cierre de este mes."
        print(message)
        raise ValueError(message)
    for column in ("tags", "stage_seconds"):
        tasks[column] = tasks[column].map(parse_jsonb)
    geography = load_dimensions(db, tasks)
    rules = {tag.name_key: (tag.role, tag.name) for tag in ProjectTag.objects.all()}
    stages = list(ProjectStage.objects.exclude(role=StageRole.IGNORE))
    result = {}
    for done, project in enumerate(ProjectKind, 1):
        print(f"Calculando {project.label.lower()} para {month}.")
        result[project] = analyze_tasks(
            tasks.loc[tasks["project"].eq(project)],
            [stage for stage in stages if stage.project == project],
            period.start_date,
            cutoff,
            geography,
            rules,
        )
        progress(done, len(ProjectKind), project.label)
    with db.transaction() as cur:
        upsert(cur, REPORTS, [{"period": month, "payload": clean_json_nullable(result)}])
