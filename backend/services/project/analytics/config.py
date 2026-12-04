"""Cabeceras y nombres de los proyectos en los exports de Odoo."""

from core.exports import ExportSpec

MAX_STAGE_ID = 2_147_483_647


def external_stage_id(raw: str | None) -> int | None:
    if raw and len(raw) <= 10 and raw.isascii() and raw.isdecimal():
        value = int(raw)
        if 0 < value <= MAX_STAGE_ID:
            return value
    return None

EXPORT = ExportSpec(
    label="tareas de proyectos",
    columns={
        "ID": "task_id",
        "Título": "title",
        "Proyecto": "project_name",
        "Cliente": "customer",
        "Suscripción": "subscription",
        "Zona": "zone",
        "Zona/Sucursal": "branch",
        "Personas asignadas": "crew",
        "Etapa": "stage",
        "Etiquetas": "tag",
        "Creado el": "created_at",
        "Fecha de asignación": "assigned_at",
        "Última actualización de la etapa": "stage_updated_at",
        "Tiempo del estado": "stage_seconds",
    },
    required=(
        "ID",
        "Título",
        "Proyecto",
        "Cliente",
        "Suscripción",
        "Zona",
        "Zona/Sucursal",
        "Personas asignadas",
        "Etapa",
        "Etiquetas",
        "Creado el",
        "Fecha de asignación",
        "Última actualización de la etapa",
        "Tiempo del estado",
    ),
    blanks=("false",),
)

PROJECT_NAMES = {
    "installations": {"instalaciones", "instalacion"},
    "assistance": {"asistencias tecnicas", "asistencia tecnica"},
}
