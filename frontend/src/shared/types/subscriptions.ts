/**
 * Tipos de los props y respuestas del módulo de suscripciones.
 *
 * Viven en `shared` y no en el feature porque `shared/lib/api` tipa con ellos sus
 * respuestas y no puede depender de un feature; el feature los reexporta.
 */

export interface SubscriptionResultDimensionRow {
  value: string;
  active_start: number;
  active_end: number;
  new_subs: number;
  growth: number;
  churned: number;
  net_churn_pct: number;
  gross_churn_pct: number;
  unpaid_cuts: number;
  suspension_pct: number;
  total_inactive: number;
  reactivations: number;
  react_6_churn: number;
  react_8_30days: number;
  react_4_paused: number;
  react_4_P: number;
  react_4_H: number;
  winback_rate_pct: number;
  total_billing: number;
  arpu: number;
  react_val: number;
  react_contribution_pct: number;
  react_replacement_pct: number;
  net_adds: number;
  gross_adds: number;
  free_clients: number;
  free_new: number;
  free_returned: number;
  cumplimiento_ingresos: number;
  cumplimiento_ventas: number;
  cumplimiento_cierre: number;
}

export interface SubscriptionResultsResponse {
  dimensions: Record<string, SubscriptionResultDimensionRow[]>;
}

/**
 * Una baja del periodo con la ficha de su cliente.
 *
 * La ficha es la que la suscripción tiene **hoy**, no la que tenía el mes en
 * que se dio de baja: las tablas de origen se truncan en cada importación (el
 * mismo aviso que el reporte ETA lleva en `services/subscriptions/analytics/
 * churn_detail.py`).
 */
export interface ChurnDetail {
  order: string;
  client: string;
  id_number: string;
  sucursal: string;
  zona: string;
  campanna: string;
  producto: string;
  service_type: string;
  /** Número, para que la hoja lo pueda sumar; `null` cuando no hay dato. */
  subtotal: number | null;
  since_date: string;
  subscription_status: string;
  phone1: string;
  phone2: string;
}

export interface ChurnDetailResponse {
  status?: 'success' | 'empty' | 'error';
  period?: string;
  periods?: string[];
  total?: number;
  message?: string;
  churned: ChurnDetail[];
}

export interface PeriodData {
  report_period: string;
  active_start: number;
  active_end: number;
  new_in_month: number;
  inflows: number,
  churned: number;
  net_churn_pct: number;
  gross_churn_pct: number;
  react_4_P: number;
  react_val: number;
  winback_rate_pct: number;
  react_contribution_pct: number;
  react_replacement_pct: number;
  suspension_pct: number;
  arpu: number;
  unpaid_cuts: number;
  reactivations: number;
}

export interface ZoneData {
  value: string;
  churned: number;
  new_subs: number;
  active_start: number;
  active_end: number;
  gross_churn_pct: number;
  growth: number;
}

/**
 * El rendimiento del año: la base al inicio de su mes más antiguo, la final de
 * su último mes, los nuevos sumados, la media del churn bruto mensual y el
 * churn de la cohorte (`services/subscriptions/analytics/year.py`).
 */
export interface YearSummary {
  months: number;
  since: string;
  until: string;
  active_start: number;
  active_end: number;
  new_in_month: number;
  growth: number;
  avg_gross_churn_pct: number;
  /** Activos al cierre del mes más antiguo del año. */
  cohort: number;
  /** De esa cohorte, los que no están activos al cierre del último mes. */
  cohort_lost: number;
  cohort_churn_pct: number;
}

export interface SubscriptionDashboardProps {
  years: string[];
  year: string;
  closings: PeriodData[];
  /** `null` cuando el año no tiene cierres. */
  year_summary: YearSummary | null;
  dimensions?: Record<string, ZoneData[]>;
}

// --- Lifetime: cuánto duraron activas las bajas de un mes -------------------
// Ver services/subscriptions/analytics/lifetime/. Una sola duración, de la
// instalación a la baja, y solo de las bajas instaladas desde `instaladas_desde`
// que no son de las campañas excluidas.

/** Estadísticos de una duración en días; null si no hay ninguna baja. */
export interface LifetimeSummary {
  n: number;
  mean: number | null;
  median: number | null;
  p25: number | null;
  p75: number | null;
  min: number | null;
  max: number | null;
}

/**
 * Un tramo de duración (un mes de 30 días): cuántas bajas caen en él, su %
 * sobre las bajas que cuentan y el % acumulado hasta ese tramo.
 */
export interface LifetimeTier {
  bucket: string;
  since: number;
  /** Null en el último tramo, que no tiene tope. */
  until: number | null;
  churned: number;
  pct: number;
  cumulative_pct: number;
}

/** Un valor de una dimensión, con sus bajas que cuentan. */
export interface LifetimeDimensionRow {
  value: string;
  churned: number;
  mean: number | null;
  median: number | null;
  p25: number | null;
  p75: number | null;
  /** % de esas bajas que se fue en sus primeros 30 / 90 días. */
  pct_30: number;
  pct_90: number;
}

export interface LifetimeMonth {
  churn_month: string;
  /** Hasta dónde llegan los logs (YYYY-MM-DD). */
  cutoff_date: string;
  /** El mes de la fecha de corte: sus bajas todavía pueden volver antes del cierre. */
  in_progress: boolean;
  /** Las bajas que cuentan: instaladas desde `instaladas_desde` y fuera de las campañas excluidas. */
  churned: number;
  /** Todas las bajas del mes, excluidas incluidas: es lo que cuadra con el cierre mensual. */
  churned_in_month: number;
  /** Cuántas bajas se quitaron de cada campaña excluida ("Sin campanna", "Exonerado"). */
  excluded: Record<string, number>;
  /** Del resto, cuántas se instalaron antes de `instaladas_desde` y no se miden. */
  earlier: number;
  /** Las bajas del cierre mensual guardado; si difiere de `bajas_mes`, uno de los dos se hizo con otros datos. */
  churned_reported: number | null;
  /** Fecha (YYYY-MM-DD) de instalación desde la que se miden las bajas. */
  installed_since: string;
  summary: LifetimeSummary;
  buckets: LifetimeTier[];
  by_dimension: Record<string, LifetimeDimensionRow[]>;
}

/** Una baja del mes, tal y como se exporta. */
export interface LifetimeChurn {
  order: string;
  start_date: string | null;
  churn_date: string | null;
  close_status: string;
  days_since_install: number | null;
  zona?: string;
  sucursal?: string;
  municipio?: string;
  campanna?: string;
  zona_sucursal?: string;
}

export interface LifetimeDetailResponse {
  period: string | null;
  churned: LifetimeChurn[];
}

// --- Cambios de plan y EVPET ------------------------------------------------

/** Resumen de upgrades, downgrades y clientes activos EVPET del mes seleccionado. */
export interface PlanChangeSummary {
  upgrades: number;
  downgrades: number;
  upgradeClients: number;
  downgradeClients: number;
  upgradeAmount: number;
  downgradeAmount: number;
  netAmount: number;
  activeEvpet: number;
}

export interface EvpetStateCount {
  state: string;
  count: number;
}

export interface PlanChangesEvpetSummary {
  totalEvpet: number;
  totalSubscriptions: number;
  byState: EvpetStateCount[];
}

/** Cliente con upgrade en el periodo y EVPET activo. */
export interface UpgradeWithEvpetClient {
  order: string;
  client: string;
  plan: string;
  evpetState: string;
  changeDate: string;
  difference: number;
}

export interface PlanChangesUpgradeEvpet {
  total: number;
  clients: UpgradeWithEvpetClient[];
}

export interface PlanChangesResponse {
  selectedMonth: string;
  /** Meses con movimientos de cambio de plan, ordenados del más reciente al más antiguo. */
  months: string[];
  summary: PlanChangeSummary;
  evpetSummary: PlanChangesEvpetSummary;
  upgradeWithEvpet: PlanChangesUpgradeEvpet;
}
