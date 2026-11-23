"""El analisis de soporte: la cohorte de cada periodo y su cierre."""

from __future__ import annotations

import logging
from collections.abc import Callable

from core.database import DBConnector
from core.tables import ensure_tables, upsert
from services.support.analytics import tables
from services.support.analytics.cohorts import available_periods, build_cohort
from services.support.analytics.day_metrics import build_support_day_metrics
from services.support.analytics.dimensions import (
    build_dimension_rows,
    save_dimensions,
)
from services.support.analytics.escalation import load_tickets
from services.support.analytics.flow import run_flow_analysis
from services.support.analytics.metrics import compute_metrics_for_period

logger = logging.getLogger(__name__)


def _save_close(db: DBConnector, period: str, metrics: dict) -> None:
    """Guarda (o actualiza) el bloque de métricas de un periodo."""
    with db.transaction() as cur:
        upsert(cur, tables.CLOSE_HISTORY, [{"periodo_reporte": period, "metricas": metrics}])


def run_support_analysis(
    period_str: str | None = None,
    progress: Callable[[int, int, str], None] | None = None,
) -> dict:
    """
    Recalcula soporte: la cohorte de cada periodo, su cierre y su desglose.

    De la misma tabla ya clasificada salen también los cortes de cada día del
    periodo (`build_support_day_metrics`): leer y clasificar los tickets es el
    coste, recortar la cohorte treinta y un veces no. `progreso` es lo que
    alimenta la barra de la interfaz mientras los recorre.

    Lo primero es rehacer el recorrido de cada ticket desde sus logs de etapa
    (`run_flow_analysis`): de él sale cuándo se escaló cada uno, y con eso
    `load_tickets` le devuelve a ATC lo que escaló (ver `escalation.py`).
    Sin logs cargados no hace nada y los tickets quedan como dice el export.
    """
    db = DBConnector()
    ensure_tables(db, *tables.ALL)
    run_flow_analysis(db=db)

    df_all = load_tickets(db)

    if df_all.empty:
        print("⚠️ No hay tickets de soporte para analizar.")
        return {"status": "empty", "message": "No hay tickets cargados."}

    single_month = bool(period_str and len(period_str) == 7)
    target_periods = [period_str] if single_month else available_periods(df_all)

    print(f"\n📊 PROCESANDO SOPORTE TÉCNICO PARA {len(target_periods)} PERIODO(S)...")

    summaries: dict[str, dict] = {}

    for period in target_periods:
        cohort = build_cohort(df_all, period)
        metrics = compute_metrics_for_period(cohort)

        _save_close(db, period, metrics)
        save_dimensions(db, period, build_dimension_rows(cohort))
        # Solo del mes pedido: recorrer los dias de todo el historico son
        # treinta y un cortes por cada mes que haya, y nadie lanza un analisis
        # global esperando eso. El cierre de cada mes si se recalcula entero.
        if single_month:
            build_support_day_metrics(period, db=db, df_all=df_all, progress=progress)

        summaries[period] = metrics
        print(f"   · {period}: {metrics['tickets_creados']} creados, "
              f"{metrics['tickets_cerrados']} cerrados, "
              f"{metrics['tickets_escalados']} escalados de ATC a Soporte")

    print("✅ ANÁLISIS DE SUPPORT COMPLETADO CON ÉXITO.\n")
    return summaries
