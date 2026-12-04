"""Consultas de descubrimiento sobre las tareas importadas."""

from core.config import DB_SCHEMA

from .config import external_stage_id
from .tables import TASKS


def observed_stage_ids(db):
    """Devuelve los IDs de la etapa actual y del tiempo registrado por etapa."""
    if not db.table_exists(TASKS.name):
        return set()

    tasks = f'"{DB_SCHEMA}"."{TASKS.name}"'
    rows = db.query(
        f"""
        SELECT project, stage_id::text AS stage_id FROM {tasks} WHERE stage_id IS NOT NULL
        UNION
        SELECT project, jsonb_object_keys(
            CASE WHEN jsonb_typeof(stage_seconds) = 'object' THEN stage_seconds ELSE '{{}}'::jsonb END
        ) AS stage_id
        FROM {tasks}
        """
    )
    return {
        (row.project, stage_id)
        for row in rows.itertuples(index=False)
        if (stage_id := external_stage_id(row.stage_id)) is not None
    }
