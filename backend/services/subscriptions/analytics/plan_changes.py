"""Cambios de plan (upgrade/downgrade) y clientes EVPET.

Lee la diferencia de precio que trae cada log de cambio de plan y el estado
EVPET de las suscripciones importadas. Los valores vienen de los exports de
Odoo; un export antiguo sin estas columnas deja las métricas en cero.
"""

from __future__ import annotations

from typing import Any

from core.config import DB_SCHEMA, TableNames
from core.database import DBConnector

# Valores que indican que el cliente tiene el servicio EVPET habilitado.
_EVPET_TRUE_VALUES = "'true', 't', '1', 'si', 'sí', 'yes', 'x'"
# Valores que indican que el estado del servicio EVPET está activo.
_EVPET_ACTIVE_PATTERN = "activ"


def _evpet_true_sql(alias: str = "") -> str:
    prefix = f"{alias}." if alias else ""
    return f"LOWER(TRIM(COALESCE({prefix}cliente_evpet, ''))) IN ({_EVPET_TRUE_VALUES})"


def _evpet_active_sql(alias: str = "") -> str:
    prefix = f"{alias}." if alias else ""
    return f"STRPOS(LOWER(TRIM(COALESCE({prefix}estado_evpet, ''))), '{_EVPET_ACTIVE_PATTERN}') > 0"


def get_plan_changes_data(month: str | None = None) -> dict[str, Any]:
    """Métricas de cambios de plan, resumen EVPET y cruce de upgrades con EVPET activo.

    `month` (`YYYY-MM`) acota el resumen y el cruce a ese mes; sin él se toma el
    último mes con movimientos. Los meses disponibles son los que tienen logs
    con diferencia distinta de cero.
    """
    db = DBConnector()
    logs_table = f'"{DB_SCHEMA}"."{TableNames.SUBSCRIPTIONS_LOGS}"'
    subs_table = f'"{DB_SCHEMA}"."{TableNames.SUBSCRIPTIONS}"'

    months_df = db.query(
        f"""
        SELECT DISTINCT TO_CHAR(fecha_log, 'YYYY-MM') AS month
        FROM {logs_table}
        WHERE fecha_log IS NOT NULL AND diferencia IS NOT NULL AND diferencia <> 0
        ORDER BY 1 DESC
        """
    )
    months = [str(row["month"]) for _, row in months_df.iterrows() if row["month"]]
    selected_month = month if month in months else (months[0] if months else "")
    month_filter = " AND TO_CHAR(fecha_log, 'YYYY-MM') = %s"
    month_params: list[Any] = [selected_month]

    summary_df = db.query(
        f"""
        SELECT
            COUNT(*) FILTER (WHERE diferencia > 0) AS upgrades,
            COUNT(*) FILTER (WHERE diferencia < 0) AS downgrades,
            COUNT(DISTINCT orden) FILTER (WHERE diferencia > 0) AS upgrade_clients,
            COUNT(DISTINCT orden) FILTER (WHERE diferencia < 0) AS downgrade_clients,
            COALESCE(SUM(diferencia) FILTER (WHERE diferencia > 0), 0) AS upgrade_amount,
            COALESCE(SUM(diferencia) FILTER (WHERE diferencia < 0), 0) AS downgrade_amount,
            COALESCE(SUM(diferencia) FILTER (WHERE diferencia <> 0), 0) AS net_amount
        FROM {logs_table}
        WHERE diferencia IS NOT NULL AND diferencia <> 0{month_filter}
        """,
        params=month_params,
    )
    summary = summary_df.iloc[0] if not summary_df.empty else None
    upgrades = int(summary["upgrades"] or 0) if summary is not None else 0
    downgrades = int(summary["downgrades"] or 0) if summary is not None else 0
    upgrade_clients = int(summary["upgrade_clients"] or 0) if summary is not None else 0
    downgrade_clients = int(summary["downgrade_clients"] or 0) if summary is not None else 0
    upgrade_amount = float(summary["upgrade_amount"] or 0.0) if summary is not None else 0.0
    downgrade_amount = float(summary["downgrade_amount"] or 0.0) if summary is not None else 0.0
    net_amount = float(summary["net_amount"] or 0.0) if summary is not None else 0.0

    total_subs_df = db.query(f"SELECT COUNT(*) AS total FROM {subs_table}")
    total_subscriptions = (
        int(total_subs_df.iloc[0]["total"] or 0) if not total_subs_df.empty else 0
    )

    evpet_df = db.query(
        f"""
        SELECT
            COALESCE(NULLIF(TRIM(estado_evpet), ''), 'Sin estado') AS state,
            COUNT(*) AS total
        FROM {subs_table}
        WHERE {_evpet_true_sql()}
        GROUP BY 1
        ORDER BY total DESC, state ASC
        """
    )
    by_state = [
        {"state": str(row["state"]), "count": int(row["total"] or 0)}
        for _, row in evpet_df.iterrows()
    ]
    total_evpet = sum(item["count"] for item in by_state)
    active_evpet = sum(
        item["count"] for item in by_state if _EVPET_ACTIVE_PATTERN in item["state"].lower()
    )

    evpet_clients_df = db.query(
        f"""
        WITH upgrades AS (
            SELECT
                orden,
                MAX(fecha_log) AS change_date,
                SUM(diferencia) AS total_diff
            FROM {logs_table}
            WHERE diferencia > 0{month_filter}
            GROUP BY orden
        )
        SELECT
            s.orden_producto,
            COALESCE(s.cliente, '') AS cliente,
            COALESCE(s.producto, '') AS producto,
            COALESCE(s.estado_evpet, '') AS estado_evpet,
            TO_CHAR(u.change_date, 'YYYY-MM-DD') AS change_date,
            u.total_diff,
            COUNT(*) OVER() AS total_count
        FROM upgrades u
        JOIN {subs_table} s ON s.orden_producto = u.orden
        WHERE ({_evpet_true_sql("s")}) AND ({_evpet_active_sql("s")})
        ORDER BY u.change_date DESC NULLS LAST, s.orden_producto ASC
        LIMIT 200
        """,
        params=month_params,
    )
    if not evpet_clients_df.empty:
        upgrade_evpet_total = int(evpet_clients_df.iloc[0]["total_count"] or 0)
    else:
        upgrade_evpet_total = 0
    evpet_clients = [
        {
            "order": str(row["orden_producto"]),
            "client": str(row["cliente"] or ""),
            "plan": str(row["producto"] or ""),
            "evpetState": str(row["estado_evpet"] or ""),
            "changeDate": str(row["change_date"] or ""),
            "difference": round(float(row["total_diff"] or 0.0), 2),
        }
        for _, row in evpet_clients_df.iterrows()
    ]

    return {
        "selectedMonth": selected_month,
        "months": months,
        "summary": {
            "upgrades": upgrades,
            "downgrades": downgrades,
            "upgradeClients": upgrade_clients,
            "downgradeClients": downgrade_clients,
            "upgradeAmount": round(upgrade_amount, 2),
            "downgradeAmount": round(downgrade_amount, 2),
            "netAmount": round(net_amount, 2),
            "activeEvpet": active_evpet,
        },
        "evpetSummary": {
            "totalEvpet": total_evpet,
            "totalSubscriptions": total_subscriptions,
            "byState": by_state,
        },
        "upgradeWithEvpet": {
            "total": upgrade_evpet_total,
            "clients": evpet_clients,
        },
    }
