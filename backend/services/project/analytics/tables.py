"""Tablas de las tareas y sus informes mensuales."""

from core.config import TableNames
from core.tables import INT, JSON, TEXT, TIMESTAMP, Table, register

TASKS = Table(
    TableNames.PROJECT_TASKS,
    {
        "project": TEXT,
        "task_id": INT,
        "title": TEXT,
        "project_name": TEXT,
        "customer": TEXT,
        "subscription": TEXT,
        "zone": TEXT,
        "branch": TEXT,
        "crew": TEXT,
        "stage_id": INT,
        "tags": JSON,
        "created_at": TIMESTAMP,
        "assigned_at": TIMESTAMP,
        "stage_updated_at": TIMESTAMP,
        "stage_seconds": JSON,
        "imported_at": TIMESTAMP,
    },
    primary_key=("project", "task_id"),
    indexes=(("created_at",),),
)
REPORTS = Table(
    TableNames.PROJECT_REPORTS,
    {"period": TEXT, "payload": JSON},
    primary_key=("period",),
)
register(TASKS, REPORTS)
