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
    return geography_tag_keys() | {
        header_key(value) for field in ("zone", "branch", "site") for value in tasks[field].dropna()
    }


def geography_tag_keys():
    return {header_key(name) for name in [*zones_by_name(), *sites_order(), *states()]}


def detect_tag(tag, geography):
    """Sugiere tipo y nombre para una etiqueta sin regla explícita."""
    key = header_key(tag)
    if key in geography or CREW_TAG.fullmatch(key):
        return TagRole.IGNORE, tag, False
    for pattern, role in ((MANAGER_PREFIX, TagRole.MANAGER), (REASON_PREFIX, TagRole.REASON)):
        if match := pattern.fullmatch(tag):
            label = match.group(1).strip()
            if label:
                return role, label, False
    if PERSON_NAME.fullmatch(tag):
        return TagRole.MANAGER, tag, True
    return None, tag, False


def classify_tags(tags, role, geography, rules):
    """Usa las reglas explícitas antes de inferir un único nombre de persona."""
    managers = {}
    reasons = {}
    candidates = {}
    for tag in tags or ():
        key = header_key(tag)
        tag_role, label, inferred = detect_tag(tag, geography)
        if key in rules:
            rule_role, rule_label = rules[key]
            if rule_role != tag_role or label == tag:
                label = rule_label
            tag_role, inferred = rule_role, False
        label_key = header_key(label)
        if tag_role == TagRole.MANAGER and role != StageRole.CANCELLED:
            group = candidates if inferred else managers
            group[label_key] = label
        if tag_role == TagRole.REASON and role == StageRole.CANCELLED:
            reasons[label_key] = label
    if role == StageRole.CANCELLED:
        return None, list(reasons.values())
    managers = managers or candidates
    return next(iter(managers.values())) if len(managers) == 1 else None, []
