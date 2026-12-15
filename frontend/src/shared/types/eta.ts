/** Tipos del reporte ETA y su configuración. */

export type EtaStats = Record<string, number>;

export interface EtaMetrics {
  total?: number;
  by_technology?: EtaStats;
  by_person?: EtaStats;
  by_state?: EtaStats;
  by_technology_person?: EtaStats;
  by_state_technology?: EtaStats;
  by_state_person?: EtaStats;
  by_state_technology_person?: EtaStats;
  [key: string]: unknown;
}

/**
 * Una fila de la hoja de internet del formulario de la reguladora.
 *
 * `precio` viaja **en divisa, sin convertir**: la renta básica en bolívares es
 * ese precio por la tasa del BCV, y la tasa se aplica al exportar para que un
 * periodo ya calculado no quede congelado a la tasa de aquel día.
 */
export interface EtaInternetForm {
  name: string;
  subscriber_type: string;
  /** Todas las entidades federales del catálogo, encadenadas. */
  entities: string;
  subscribers: number;
  price: number;
  service_type: string;
  uplink_kbps: number;
  downlink_kbps: number;
  avg_speed_kbps: number;
  avg_usage_mb: number;
}

export interface EtaTransportForm {
  name: string;
  subscribers: number;
  price: number;
  speed_kbps: number;
}

export interface EtaTelevisionForm {
  name: string;
  subscriber_type: string;
  entities: string;
  subscribers: number;
  price: number;
}

export interface EtaForms {
  internet: EtaInternetForm[];
  transport: EtaTransportForm[];
  television: EtaTelevisionForm[];
  entities: string;
}

export interface SubscriptionEtaReportResponse {
  status?: string;
  period?: string;
  periods?: string[];
  is_locked?: boolean;
  individual_configs?: unknown[];
  net_metrics?: EtaMetrics;
  transport_metrics?: number;
  tv_metrics?: EtaMetrics;
  speed_metrics?: unknown;
  total_sampled?: number;
  unmapped_plans?: unknown[];
  unmapped_subs?: unknown[];
  /**
   * Las tres hojas del libro que se declara.
   *
   * Ausente en los periodos bloqueados antes de que existieran: hay que
   * recalcular el periodo para que aparezcan.
   */
  forms?: EtaForms;
  /** Planes que cuentan en las matrices pero no tienen plan regulador asignado. */
  plans_without_regulator?: string[];
  /** Tasa del BCV fijada para el periodo. `0` = todavía sin fijar. */
  bcv_rate?: number;
  /** De dónde salió: el día que publicó el BCV, o «Escrita a mano». */
  bcv_rate_source?: string;
  /**
   * Por qué no hay tasa, cuando la consulta automática falló.
   *
   * No impide ver el reporte —las rentas salen vacías, como antes de que
   * hubiera consulta— pero hay que decirlo o parece que la tasa es cero.
   */
  bcv_rate_warning?: string;
  [key: string]: unknown;
}

export interface EtaSubscriptionConfig {
  order: string;
  client?: string;
  product?: string;
  technology?: string;
  person_type?: string;
  data_mbps?: number;
  has_tv?: boolean;
  report?: boolean;
  is_transport?: boolean;
  is_dedicated?: boolean;
  /**
   * La renta de este contrato, en divisa.
   *
   * El catálogo comercial no puede darla: cada enlace dedicado y cada
   * transporte negocia la suya, y es con lo que se declara su renta básica.
   * Las órdenes de la misma velocidad se declaran en una sola fila, con el
   * promedio de sus rentas.
   */
  price?: number;
}

export interface EtaPlanConfig {
  plan_name: string;
  name?: string;
  technology?: string;
  person_type?: string;
  data_mbps?: number;
  has_tv?: boolean;
  is_transport?: boolean;
  is_dedicated?: boolean;
  [key: string]: unknown;
}

export interface EtaDiscoveredSubscription extends EtaSubscriptionConfig {
  order: string;
  client?: string;
  product?: string;
  /** De dónde viene el contrato. Solo para localizarlo: no se declara. */
  sucursal?: string;
  zona?: string;
}

export interface SubscriptionEtaManagementProps {
  individualConfigs?: EtaSubscriptionConfig[];
  discoveredPlans?: string[];
  discoveredSubs?: EtaDiscoveredSubscription[];
  allKnownPlans?: EtaPlanConfig[];
  currentPeriod?: string;
}
