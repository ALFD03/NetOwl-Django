"""Agrega los cortes de Proyectos autorizados para el Dashboard."""

from collections import defaultdict

import pandas as pd

from core.durations import duration_stats
from core.utils import parse_jsonb

from ..models import ProjectKind, StageRole

OUTCOME_FIELDS = ("total", "done", "cancelled", "pending")


def _outcomes(rows):
    totals = {field: sum(row[field] for row in rows) for field in OUTCOME_FIELDS}
    return totals | {
        f"{outcome}_rate": _rate(totals[outcome], totals["total"]) for outcome in OUTCOME_FIELDS[1:]
    }


def _rate(count, total):
    return round(100 * count / total, 2) if total else 0.0


def _duration(pairs):
    """Conserva el estadístico mensual y exige muestras completas para combinar cortes."""
    measured = [(stats, values) for stats, values in pairs if stats["sample"]]
    if not measured:
        return duration_stats(pd.Series(dtype=float)), False
    if len(measured) == 1:
        return measured[0][0], False
    if any(values is None for _, values in measured):
        return None, True
    values = [value for _, samples in measured for value in samples]
    return duration_stats(pd.Series(values), digits=4), False


def _activity(reports):
    summary = _outcomes([report["summary"] for report in reports])
    composition = defaultdict(int)
    zones = defaultdict(lambda: {"total": 0, "done": 0})
    stage_samples = defaultdict(list)
    stage_labels = {}
    completion_samples = []
    for report in reports:
        monthly = report["summary"]
        samples = report.get("duration_samples", {})
        completion_samples.append(
            (monthly["durations"]["completion_hours"], samples.get("completion"))
        )
        for stage in monthly["stages"]:
            stage_id = stage["id"]
            stage_labels[stage_id] = stage["label"]
            stage_samples[stage_id].append(
                (stage["stats"], samples.get("stages", {}).get(str(stage_id)))
            )
        for row in monthly["composition"]:
            composition[row["outcome"], row["new"]] += row["count"]
        for zone in report["dimensions"]["zone"]:
            totals = zones[zone["label"]]
            totals["total"] += zone["total"]
            totals["done"] += zone["done"]

    completion, incomplete = _duration(completion_samples)
    stages = []
    for stage_id, pairs in stage_samples.items():
        stats, missing = _duration(pairs)
        stages.append({"id": stage_id, "label": stage_labels[stage_id], "stats": stats})
        incomplete |= missing
    closed = summary["done"] + summary["cancelled"]
    return {
        "summary": summary,
        "latest": _outcomes([reports[-1]["summary"]]),
        "composition": [
            {"outcome": outcome, "new": new, "count": count, "rate": _rate(count, closed)}
            for outcome in (StageRole.DONE, StageRole.CANCELLED)
            for new in (True, False)
            for count in [composition[outcome, new]]
        ],
        "completion": completion,
        "stages": stages,
        "incomplete_durations": incomplete,
        "zones": [
            {"label": label, **totals, "done_rate": _rate(totals["done"], totals["total"])}
            for label, totals in sorted(
                zones.items(), key=lambda item: (-item[1]["done"], item[0] or "")
            )
        ],
    }


def summarize_history(period_rows):
    """Devuelve el histórico ligero y los totales por actividad del rango visible."""
    history = {project: [] for project in ProjectKind}
    months = []
    for row in period_rows:
        payload = parse_jsonb(row.payload)
        activities = {}
        for project in ProjectKind:
            if (report := payload.get(project)) is not None:
                history[project].append(report)
                activities[project] = _outcomes([report["summary"]])
        months.append({"period": row.period, "activities": activities})
    return {
        "months": months,
        "activities": {project: _activity(rows) for project, rows in history.items() if rows},
    }
