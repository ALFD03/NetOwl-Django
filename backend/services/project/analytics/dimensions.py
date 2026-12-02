"""Dimensiones de suscripción y clasificación de etiquetas de tareas."""

import re

from core.config import DB_SCHEMA, TableNames
from core.exports import header_key
from core.fixtures import sites_order, states, zones_by_name

from ..models import StageRole, TagRole

CREW_TAG = re.compile(r"c\s*\d+", re.I)
MANAGER_PREFIX = re.compile(r"^(?:gestor(?:\s+gpi)?|gpi)\s*[:–-]\s*(.+)$", re.I)
REASON_PREFIX = re.compile(
    r"^(?:motivo(?:\s+de\s+cancelaci[oó]n)?|cancelaci[oó]n)\s*[:–-]\s*(.+)$", re.I
)
PERSON_NAME = re.compile(r"[^\W\d_]+(?:[’'-][^\W\d_]+)?(?:\s+[^\W\d_]+(?:[’'-][^\W\d_]+)?){2,}")


def load_dimensions(db, tasks):
    """Toma zona y sucursal de la suscripción y resuelve su site en el catálogo."""
    zones = zones_by_name()
    refs = tasks["subscription"].str.split(" - ", n=1).str[0].str.strip()
    if refs.notna().any() and db.table_exists(TableNames.SUBSCRIPTIONS):
        subscriptions = (
            db.query(
                f'SELECT orden_producto, zona, sucursal FROM "{DB_SCHEMA}"."{TableNames.SUBSCRIPTIONS}"'
                ' WHERE orden_producto = ANY(%s)',
                [refs.dropna().unique().tolist()],
            )
            .drop_duplicates("orden_producto")
            .set_index("orden_producto")
        )
        for field, column in (("zone", "zona"), ("branch", "sucursal")):
            tasks[field] = refs.map(subscriptions[column]).combine_first(tasks[field])
    tasks["zone"] = tasks["zone"].where(refs.notna())
    tasks["branch"] = tasks["branch"].where(refs.notna())
    zone_keys = tasks["zone"].str.strip().str.lower()
    tasks["zone"] = zone_keys.map(
        {key: entry["name"] for key, entry in zones.items()}
    ).combine_first(tasks["zone"])
    tasks["site"] = zone_keys.map({key: entry["Site"] for key, entry in zones.items()})
    geography = {header_key(name) for name in [*zones, *sites_order(), *states()]}
    return geography | {
        header_key(value) for field in ("zone", "branch", "site") for value in tasks[field].dropna()
    }


def classify_tags(tags, role, geography, rules):
    """Usa las reglas explícitas antes de inferir un único nombre de persona."""
    managers = {}
    reasons = {}
    candidates = {}
    for tag in tags or ():
        key = header_key(tag)
        if key in rules:
            rule, label = rules[key]
            if rule == TagRole.MANAGER and role != StageRole.CANCELLED:
                managers[key] = label
            if rule == TagRole.REASON and role == StageRole.CANCELLED:
                reasons[key] = label
        elif key not in geography and not CREW_TAG.fullmatch(key):
            manager_match = MANAGER_PREFIX.fullmatch(tag)
            reason_match = REASON_PREFIX.fullmatch(tag)
            if manager_match and role != StageRole.CANCELLED:
                label = manager_match[1].strip()
                managers[header_key(label)] = label
            elif reason_match and role == StageRole.CANCELLED:
                label = reason_match[1].strip()
                reasons[header_key(label)] = label
            elif (
                not manager_match
                and not reason_match
                and role != StageRole.CANCELLED
                and PERSON_NAME.fullmatch(tag)
            ):
                candidates[key] = tag
    if role == StageRole.CANCELLED:
        return None, list(reasons.values())
    managers = managers or candidates
    return next(iter(managers.values())) if len(managers) == 1 else None, []
