"""El cumplimiento de cada site, unidad de negocio y de la empresa en un mes, en el servidor.

Es el «% Ventas» y el «% Ingresos» que el cliente calcula en el Sales Report y
en Unidades de negocio (`calcComercial`, `lib/commercial.ts`): las instalaciones
del mes (`nuevos`) y el crecimiento neto (`final - inicio`), cada uno contra la
meta del grupo. Lo necesita Comisiones, que paga por esos cumplimientos, y el
cierre se calcula en el servidor: no puede esperar a que un navegador resuelva
los objetivos.

Cada nodo resuelve su objetivo una vez, con la jerarquia del catalogo.
La meta de cualquier grupo suma las metas de sus nodos. Los objetivos
absolutos se reparten por igual entre sus zonas y, dentro de cada zona, entre sus nodos.

- Las zonas sin objetivo (`zonas_sin_objetivo`) no entran: ni en la meta, ni en
  las instalaciones, ni en el crecimiento o el churn.
- Un site se mide sobre todas sus tecnologias juntas. Una unidad de negocio, sobre
  los nodos que Unidades de negocio le asigna (`get_business_units_data`).
- La empresa se mide contra el objetivo general del mes.
- Sin recortar: puede pasar del 100 % (el tope, si lo hay, lo pone quien lo
  aplica).

Se lee del cierre del mes (`analyzer_churn_dimensiones`, dimension
`zona_sucursal`); un mes sin analizar no tiene cumplimiento.
"""

from __future__ import annotations

from typing import Any

from .queries import get_business_units_data, get_periods, get_sales_report_data, get_zones_config
from .targets import get_targets_config

# Del nivel mas alto al mas bajo, igual que el cliente.
_LEVELS = (
    ("sucursal", "sucursales"), ("estado", "estados"), ("site", "sites"),
    ("coordinador", "coordinadores"), ("zona", "zonas"), ("zona_sucursal", "zonas_sucursal"),
)


def _key(name: Any) -> str:
    return str(name or "").strip().lower()


def current_value(tiers: list[dict[str, Any]] | None, month: str) -> tuple[float, bool] | None:
    """El crecimiento del tramo vigente en `mes`: el mas reciente que ya empezo y lo fija.

    >>> current_value([{"desde": None, "crecimiento": 6}, {"desde": "2026-09", "crecimiento": 8}], "2026-10")
    (8.0, False)
    >>> current_value([{"desde": "2026-09", "crecimiento": None}, {"desde": None, "crecimiento": 5}], "2026-10")
    (5.0, False)
    >>> current_value([{"desde": "2026-11", "crecimiento": 8}], "2026-10") is None
    True
    """
    best = None
    for tier in tiers or []:
        if tier.get("crecimiento") is None and tier.get("growth_count") is None:
            continue
        since = tier.get("desde")
        if since is not None and since > month:
            continue
        if best is None or (best.get("desde") or "") <= (since or ""):
            best = tier
    if best is None:
        return None
    if best.get("growth_count") is not None:
        return float(best["growth_count"]), True
    return float(best["crecimiento"]), False


def overall_target(config: dict[str, Any], month: str) -> float:
    """El crecimiento general del mes: su excepcion, o el general."""
    exception = (config.get("meses") or {}).get(month) or {}
    if exception.get("crecimiento") is not None:
        return float(exception["crecimiento"])
    return float((config.get("general") or {}).get("crecimiento") or 0)


def _without_target(config: dict[str, Any], zone: str, month: str) -> bool:
    """Si la zona esta apartada del cumplimiento en `mes`."""
    tiers = {_key(k): v for k, v in (config.get("zonas_sin_objetivo") or {}).items()}
    tier = tiers.get(_key(zone))
    if not tier:
        return False
    return (not tier.get("desde") or tier["desde"] <= month) and (not tier.get("hasta") or month <= tier["hasta"])


class _Group:
    """Lo que se suma de los nodos de un grupo y los cumplimientos que salen de ello."""

    def __init__(self) -> None:
        self.start = 0.0
        self.final = 0.0
        self.new = 0.0
        self.churns = 0.0
        self.meta = 0.0
        self.set_aside = 0

    def add(self, other: _Group) -> None:
        for field in ("start", "final", "new", "churns", "meta", "set_aside"):
            setattr(self, field, getattr(self, field) + getattr(other, field))

    def result(self) -> dict[str, Any]:
        """Los cumplimientos del grupo; nulos si no hay meta (o base) sobre la que medir."""
        with_goal = self.meta > 0
        return {
            "pct_ventas": round(self.new / self.meta * 100, 2) if with_goal else None,
            # `tasaCumplimiento` del cliente: el crecimiento neto contra la meta.
            "pct_ingresos": round((self.final - self.start) / self.meta * 100, 2) if with_goal else None,
            "crecimiento": round((self.final - self.start) / self.start * 100, 2) if self.start > 0 else None,
            "churn_bruto": round(self.churns / self.start * 100, 2) if self.start > 0 else None,
            "nuevos": int(self.new),
            "meta": round(self.meta, 2),
            "zonas_sin_objetivo": self.set_aside,
        }


def _growth_source(config, zones, month):
    tables = {
        level: {_key(k): v for k, v in (config.get(key) or {}).items()}
        for level, key in _LEVELS
    }
    general = overall_target(config, month)

    def locate(node):
        zone = zones.get(_key(node["zona"]), {})
        return {"zona": node["zona"], "zona_sucursal": f'{node["zona"]} - {node["sucursal"]}',
                "sucursal": node.get("sucursal"), "estado": zone.get("estado"),
                "site": zone.get("site"), "coordinador": zone.get("coordinador")}

    def source(node):
        location = locate(node)
        for level, _ in _LEVELS:
            name = _key(location.get(level))
            value = current_value(tables[level].get(name), month)
            if value is not None:
                return level, name, *value
        return "general", "", general, False

    return source


def node_growth_goals(config, zones, month, nodes):
    """Meta de cada nodo medido, calculada sobre toda la red.

    >>> config = {"sucursales": {"NYC": [{"desde": None, "growth_count": 200}]}}
    >>> nodes = [
    ...     {"zona_sucursal": "A - NYC", "zona": "A", "sucursal": "NYC", "activos_inicio": 100},
    ...     {"zona_sucursal": "B - NYC", "zona": "B", "sucursal": "NYC", "activos_inicio": 300},
    ... ]
    >>> node_growth_goals(config, {}, "2026-12", nodes)
    {'A - NYC': 100.0, 'B - NYC': 100.0}
    >>> config = {"sites": {"S": [{"desde": None, "growth_count": 300}]}}
    >>> zones = {"zonas": [{"name": z, "site": "S"} for z in ("A", "B", "C")]}
    >>> nodes += [
    ...     {"zona_sucursal": "C - NYC", "zona": "C", "sucursal": "NYC", "activos_inicio": 500},
    ...     {"zona_sucursal": "A - Otra", "zona": "A", "sucursal": "Otra", "activos_inicio": 200},
    ... ]
    >>> node_growth_goals(config, zones, "2026-12", nodes)
    {'A - NYC': 50.0, 'B - NYC': 100.0, 'C - NYC': 100.0, 'A - Otra': 50.0}
    >>> config["sites"]["S"] = [{"desde": None, "crecimiento": 10}]
    >>> node_growth_goals(config, zones, "2026-12", nodes)
    {'A - NYC': 10.0, 'B - NYC': 30.0, 'C - NYC': 50.0, 'A - Otra': 20.0}
    """
    catalog = {_key(z["name"]): z for z in zones.get("zonas", [])}
    source = _growth_source(config, catalog, month)
    eligible = [node for node in nodes if not _without_target(config, node["zona"], month)]
    targets = {}
    counts = {}
    for node in eligible:
        target = source(node)
        targets[node["zona_sucursal"]] = target
        if target[-1]:
            zone = _key(node["zona"])
            by_zone = counts.setdefault(target, {})
            by_zone[zone] = by_zone.get(zone, 0) + 1

    goals = {}
    for node in eligible:
        name = node["zona_sucursal"]
        target = targets[name]
        start = float(node.get("activos_inicio") or 0)
        if target[-1]:
            by_zone = counts[target]
            goals[name] = target[2] / len(by_zone) / by_zone[_key(node["zona"])]
        else:
            goals[name] = start * target[2] / 100
    return goals


def report_growth_goals(config, zones, month, nodes, day_metrics):
    """Metas del cierre y de cada corte diario, sobre el mismo conjunto de nodos."""
    goals = {"close": node_growth_goals(config, zones, month, nodes)}
    for day, cutoff in (day_metrics.get("dias") or {}).items():
        daily_nodes = []
        for row in cutoff.get("dimensiones") or []:
            value = row["valor"]
            parts = value.split(" - ")
            daily_nodes.append({
                "zona_sucursal": value,
                "zona": parts[0].strip(),
                "sucursal": parts[1].strip() if len(parts) > 1 else "Sin Sucursal",
                "activos_inicio": row.get("activos_inicio"),
            })
        goals[str(day)] = node_growth_goals(config, zones, month, daily_nodes)
    return goals


def month_indicators(month: str) -> dict[str, Any] | None:
    """Los cumplimientos de `mes` por site, unidad de negocio y empresa; None si no esta analizado.

    ```
    {"sites":     {site:   {pct_ventas, pct_ingresos, crecimiento, churn_bruto, nuevos, meta, zonas_sin_objetivo}},
     "unidades":  {unidad: {...lo mismo...}},
     "empresa":   {...lo mismo...}}
    ```

    Cada `pct_*` es nulo en un grupo sin meta (todas sus zonas sin objetivo, o
    sin base). Un site o una unidad que el mes no trae no aparece.
    """
    label = next((p for p in get_periods() if str(p).startswith(month)), None)
    if not label:
        return None
    sales = get_sales_report_data(label)
    if sales.get("status") != "success":
        return None

    all_nodes = [n for site in sales.get("data") or []
                 for tech in site.get("technologies") or [] for n in tech.get("nodes") or []]
    config = get_targets_config()
    goals = node_growth_goals(config, get_zones_config(), month, all_nodes)
    unit_groups = get_business_units_data(label).get("data") or []

    def sum_nodes(nodes: list[dict[str, Any]]) -> _Group:
        group = _Group()
        for node in nodes:
            name = node["zona_sucursal"]
            if name not in goals:
                group.set_aside += 1
                continue
            group.start += float(node.get("activos_inicio") or 0)
            group.final += float(node.get("activos_final") or 0)
            group.new += float(node.get("nuevos") or 0)
            group.churns += float(node.get("bajas") or 0)
            group.meta += goals[name]
        return group

    sites: dict[str, dict[str, Any]] = {}
    company = _Group()
    for site in sales.get("data") or []:
        site_name = site["site"]
        nodes = [n for tech in site.get("technologies") or [] for n in tech.get("nodes") or []]
        group = sum_nodes(nodes)
        sites[site_name] = group.result()
        company.add(group)
    company.meta = company.start * overall_target(config, month) / 100

    units: dict[str, dict[str, Any]] = {}
    for bu_group in unit_groups:
        if bu_group.get("is_rf"):
            continue
        units[bu_group["coordinador"]] = sum_nodes(bu_group.get("nodes") or []).result()

    return {"sites": sites, "unidades": units, "empresa": company.result()}


def site_sales_compliance(month: str) -> dict[str, dict[str, Any]] | None:
    """`{site: {pct, nuevos, meta, zonas_sin_objetivo}}` del mes, o None si no esta analizado.

    `pct` es el «% Ventas», nulo en un site sin meta. Se conserva por quien solo
    quiere los sites; el resto de niveles y el «% Ingresos» salen de `month_indicators`.
    """
    data = month_indicators(month)
    if data is None:
        return None
    return {
        site: {"pct": row["pct_ventas"], "nuevos": row["nuevos"], "meta": row["meta"],
               "zonas_sin_objetivo": row["zonas_sin_objetivo"]}
        for site, row in data["sites"].items()
    }
