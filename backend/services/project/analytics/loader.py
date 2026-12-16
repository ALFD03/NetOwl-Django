"""Consolida las líneas de etiquetas y actualiza las tareas por ID de Odoo."""

import ast
import json
import math
import re

from django.utils import timezone

from core.database import DBConnector
from core.exports import InvalidExport, header_key, read_export
from core.tables import to_datetime, upsert

from ..models import TERMINAL_ROLES, ProjectKind, ProjectStage
from .config import EXPORT, PROJECT_NAMES, external_stage_id
from .tables import TASKS

DATES = ("created_at", "assigned_at", "stage_updated_at")


def _stage_seconds(raw: str | None, line: int) -> dict[str, float] | None:
    if raw is None:
        return None
    try:
        try:
            values = json.loads(raw)
        except json.JSONDecodeError:
            values = ast.literal_eval(raw)
        if not isinstance(values, dict):
            raise ValueError
        result = {}
        for key, value in values.items():
            if not str(key).isascii() or not str(key).isdecimal() or isinstance(value, bool):
                raise ValueError
            seconds = float(value)
            if not math.isfinite(seconds) or not 0 <= seconds < 2**63:
                raise ValueError
            result[str(int(key))] = seconds
        return result
    except (TypeError, ValueError, SyntaxError, OverflowError, RecursionError) as exc:
        raise InvalidExport(
            f"Fila {line}: «Tiempo del estado» debe contener IDs y segundos válidos."
        ) from exc


def read_tasks(path: str, project: ProjectKind, stages) -> list[dict]:
    """Valida el CSV entero antes de escribir y agrupa las etiquetas bajo su tarea."""
    df = read_export(path, EXPORT)
    by_name = {stage.name_key: stage for stage in stages}
    by_id = {stage.external_id: stage for stage in by_name.values()}
    for field in DATES:
        converted = to_datetime(df[field])
        invalid = df[field].notna() & converted.isna()
        if invalid.any():
            line = invalid[invalid].index[0] + 2
            column = next(name for name, key in EXPORT.columns.items() if key == field)
            raise InvalidExport(f"Fila {line}: fecha inválida en «{column}».")
        df[field] = converted
    rows = df.astype(object).where(df.notna(), None).to_dict("records")
    tasks = {}
    current = None
    imported_at = timezone.localtime().replace(tzinfo=None)
    for line, row in enumerate(rows, 2):
        task_id = row.pop("task_id")
        tag = row.pop("tag")
        if task_id is None:
            if all(value is None for value in row.values()):
                if tag is None:
                    continue
                if current is not None:
                    current["tags"].append(tag)
                    continue
            raise InvalidExport(
                f"Fila {line}: una continuación sin ID solo puede traer una etiqueta."
            )
        if not re.fullmatch(r"[0-9]{1,19}", task_id) or not 0 < int(task_id) < 2**63:
            raise InvalidExport(f"Fila {line}: ID de tarea inválido.")
        task_id = int(task_id)
        if task_id in tasks:
            raise InvalidExport(f"Fila {line}: la tarea {task_id} ya aparece en el archivo.")
        if header_key(row["project_name"]) not in PROJECT_NAMES[project]:
            raise InvalidExport(
                f"Fila {line}: el proyecto «{row['project_name'] or 'vacío'}» no es de {project.label}."
            )
        stage_name = row.pop("stage")
        imported_stage_id = external_stage_id(stage_name)
        stage = by_id.get(imported_stage_id) or by_name.get(header_key(stage_name))
        stage_id = stage.external_id if stage else imported_stage_id
        if stage_id is None:
            raise InvalidExport(
                f"Fila {line}: registra la etapa «{stage_name or 'vacía'}» en el catálogo de Proyectos."
            )
        if row["created_at"] is None:
            raise InvalidExport(f"Fila {line}: falta la fecha de creación.")
        if stage and stage.role in TERMINAL_ROLES and (
            row["stage_updated_at"] is None or row["stage_updated_at"] < row["created_at"]
        ):
            raise InvalidExport(
                f"Fila {line}: la etapa terminal necesita una actualización posterior a la creación."
            )
        current = {
            **row,
            "project": project,
            "task_id": task_id,
            "stage_id": stage_id,
            "stage_seconds": _stage_seconds(row["stage_seconds"], line),
            "tags": [tag] if tag else [],
            "imported_at": imported_at,
        }
        tasks[task_id] = current
    if not tasks:
        raise InvalidExport("El archivo no contiene tareas de proyectos.")
    return list(tasks.values())


def import_tasks(path: str, project: ProjectKind) -> int:
    """Suma lotes y actualiza las tareas que vuelven a aparecer."""
    rows = read_tasks(path, project, ProjectStage.objects.filter(project=project))
    with DBConnector().transaction() as cur:
        upsert(cur, TASKS, rows, newer_by="stage_updated_at")
    return len(rows)
