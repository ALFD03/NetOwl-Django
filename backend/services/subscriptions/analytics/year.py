"""El rendimiento de un año a partir de sus cierres mensuales.

La base al inicio es la del mes más antiguo calculado y la base final la del
último; los nuevos son la suma de los meses y el churn, la media del churn
bruto de cada mes.

El churn del año es el de la cohorte: de los activos al cierre del mes más
antiguo calculado, los que ya no están activos al cierre del último. Las bajas
que se reactivaron dentro del año no cuentan, y las instalaciones del año
tampoco entran en la cohorte.
"""

from __future__ import annotations

from typing import Any

from .queries import get_cohort_loss


def year_summary(closings: list[dict[str, Any]]) -> dict[str, Any] | None:
    """El resumen del año de los cierres dados (`get_churn_close`), o `None` sin cierres."""
    if not closings:
        return None
    months = sorted(closings, key=lambda c: c["periodo_reporte"])
    first, last = months[0], months[-1]
    start, end = first["activos_inicio"], last["activos_final"]
    cohort, lost = get_cohort_loss(first["periodo_reporte"], last["periodo_reporte"])
    return {
        "meses": len(months),
        "desde": first["periodo_reporte"],
        "hasta": last["periodo_reporte"],
        "activos_inicio": start,
        "activos_final": end,
        "nuevos_mes": sum(int(c.get("nuevos_mes") or 0) for c in months),
        "crecimiento": round((end - start) / start * 100, 4) if start > 0 else 0.0,
        "churn_bruto_promedio_pct": round(sum(c.get("churn_bruto_pct") or 0 for c in months) / len(months), 4),
        "cohorte": cohort,
        "cohorte_perdida": lost,
        "churn_cohorte_pct": round(lost / cohort * 100, 4) if cohort > 0 else 0.0,
    }
