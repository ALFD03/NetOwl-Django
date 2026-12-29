/**
 * Los nombres de los permisos, **espejo manual** de `PERMISSION_FIELDS` en
 * `services/config/models.py`.
 *
 * Nada comprueba que las dos listas estén en paso: al añadir un permiso en el
 * backend hay que añadirlo también aquí.
 */

import { FolderKanban, BookMarked, ClipboardList, CloudDownload, HandCoins, Headset, KeyRound, Layers, ScrollText, UserCog, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { Permission } from '@/shared/types/auth';
import type { MetricColor } from '@/shared/ui/theme/types';

export const PERMISSIONS = {
  VIEW_PROJECT: 'can_view_project',
  VIEW_IMPORTS_PROJECT: 'can_view_imports_project',
  IMPORT_PROJECT: 'can_import_project',
  RUN_PROJECT_ANALYSIS: 'can_run_project_analysis',
  MANAGE_PROJECT_CATALOG: 'can_manage_project_catalog',
  VIEW_SUBSCRIPTIONS: 'can_view_subscriptions',
  VIEW_CRM: 'can_view_crm',
  VIEW_IMPORTS: 'can_view_imports',
  VIEW_SUPPORT: 'can_view_support',
  VIEW_SUBS_DASHBOARD: 'can_view_subs_dashboard',
  VIEW_CRM_DASHBOARD: 'can_view_crm_dashboard',
  VIEW_SUPPORT_DASHBOARD: 'can_view_support_dashboard',
  VIEW_SUBS_ANALYTICS: 'can_view_subs_analytics',
  VIEW_SUBS_RESULTS: 'can_view_subs_results',
  VIEW_SUBS_LIFETIME: 'can_view_subs_lifetime',
  VIEW_SUBS_SALES: 'can_view_subs_sales',
  VIEW_SUBS_BUSINESS_UNITS: 'can_view_subs_business_units',
  VIEW_SUBS_PLAN_CHANGES: 'can_view_subs_plan_changes',
  VIEW_ETA: 'can_view_eta',
  VIEW_CRM_ANALYTICS: 'can_view_crm_analytics',
  VIEW_CRM_RESULTS: 'can_view_crm_results',
  VIEW_SUPPORT_ANALYTICS: 'can_view_support_analytics',
  VIEW_SUPPORT_RESULTS: 'can_view_support_results',
  VIEW_SUPPORT_OPEN: 'can_view_support_open',
  VIEW_IMPORTS_SUBS: 'can_view_imports_subs',
  VIEW_IMPORTS_CRM: 'can_view_imports_crm',
  VIEW_IMPORTS_SUPPORT: 'can_view_imports_support',
  VIEW_IMPORT_HISTORY: 'can_view_import_history',
  VIEW_COMMISSIONS: 'can_view_commissions',
  VIEW_SURVEYS: 'can_view_surveys',
  VIEW_ALL_PERIODS: 'can_view_all_periods',
  VIEW_ALL_BUSINESS_UNITS: 'can_view_all_business_units',
  VIEW_USERS: 'can_view_users',
  VIEW_AUDIT: 'can_view_audit',
  USE_API: 'can_use_api',
  IMPORT_DATA: 'can_import_data',
  RUN_CALCULATIONS: 'can_run_calculations',
  RUN_LIFETIME: 'can_run_lifetime',
  MANAGE_ETA: 'can_manage_eta',
  MANAGE_COMMERCIAL_CATALOG: 'can_manage_commercial_catalog',
  MANAGE_OPERATIONAL_CATALOG: 'can_manage_operational_catalog',
  MANAGE_SALES_CATALOG: 'can_manage_sales_catalog',
  MANAGE_SUPPORT_USERS: 'can_manage_support_users',
  MANAGE_COMMISSIONS: 'can_manage_commissions',
  REOPEN_COMMISSIONS: 'can_reopen_commissions',
  DELETE_COMMISSIONS: 'can_delete_commissions',
  ANSWER_SURVEYS: 'can_answer_surveys',
  MANAGE_SURVEYS: 'can_manage_surveys',
  DELETE_SURVEYS: 'can_delete_surveys',
  CREATE_USERS: 'can_create_users',
  EDIT_USER_PERMISSIONS: 'can_edit_user_permissions',
  CHANGE_PASSWORDS: 'can_change_passwords',
  DELETE_USERS: 'can_delete_users',
  MANAGE_GROUPS: 'can_manage_groups',
  MANAGE_API_TOKENS: 'can_manage_api_tokens',
  IMPORT_SUBS: 'can_import_subs',
  IMPORT_CRM: 'can_import_crm',
  IMPORT_SUPPORT: 'can_import_support',
  RUN_SUBS_ANALYSIS: 'can_run_subs_analysis',
  RUN_CRM_ANALYSIS: 'can_run_crm_analysis',
  RUN_SUPPORT_ANALYSIS: 'can_run_support_analysis',
} as const satisfies Record<string, Permission>;

/*
 * Aqui habia un Set `VIEW_PERMISSIONS` con los diecisiete permisos de lectura,
 * que existia solo para premarcarlos en el formulario de un grupo nuevo. Ya no
 * se premarcan (ver abajo), asi que la division lectura/accion vive unicamente
 * donde es normativa: `VIEW_PERMISSION_FIELDS` y `ACTION_PERMISSION_FIELDS` en
 * services/config/models.py.
 */

/**
 * Matriz con la que se abre el formulario de un grupo nuevo: todo cerrado.
 *
 * Antes venia con los permisos de lectura marcados, reflejando el `default=True`
 * que tenian esos campos en el modelo. Ya no lo tienen (ver la migracion
 * `config/0004_cerrar_permisos_de_lectura`): conceder lectura es un acto
 * explicito, y dejar el formulario premarcado volveria a abrirla de hecho,
 * porque el formulario envia la matriz entera tal y como se ve.
 */
export const DEFAULT_GROUP_PERMISSIONS = Object.fromEntries(
  Object.values(PERMISSIONS).map((permission) => [permission, false]),
) as Record<Permission, boolean>;

/**
 * Matriz con la que se abre el formulario de "Nuevo Usuario": solo el modulo de
 * suscripciones y su dashboard.
 *
 * Es el espejo de `INITIAL_PERMISSIONS` en services/config/models.py, y hay que
 * mantener las dos listas de acuerdo (ver CLAUDE.md): el backend lo aplica a la
 * cuenta que crea la senal `create_user_profile`, pero el formulario manda la
 * matriz entera y `apply_permissions` escribe los campos ausentes como false,
 * asi que si aqui no estuviera, la cuenta acabaria sin ningun modulo.
 */
export const DEFAULT_USER_PERMISSIONS = {
  ...DEFAULT_GROUP_PERMISSIONS,
  [PERMISSIONS.VIEW_SUBSCRIPTIONS]: true,
  [PERMISSIONS.VIEW_SUBS_DASHBOARD]: true,
} as Record<Permission, boolean>;

/**
 * El catálogo tal y como se ve en el editor: **una categoría por módulo**, con
 * su icono, su tono y una línea que dice qué concede.
 *
 * Están agrupados por *a qué módulo afectan* y no por tipo de acción, que es
 * como estaban antes. Conceder el acceso a CRM significaba entonces marcar en
 * cuatro categorías distintas —el módulo, sus páginas, su carga de CSV y su
 * análisis— y nada en la pantalla decía que esas cuatro casillas eran el mismo
 * encargo. Dentro de la tarjeta, `section` vuelve a separar ver / cargar y
 * calcular / administrar, que es la escalada de riesgo dentro de un módulo.
 *
 * Es metadato de presentación, no normativo —quien manda sobre qué permisos
 * existen sigue siendo `PERMISSIONS`, espejo del modelo—, pero vive aquí porque
 * es la misma lista, y separarla obligaría a mantener dos órdenes de acuerdo.
 */
export interface PermissionCategory {
  category: string;
  /** Una línea que explica qué abre la categoría, bajo el título. */
  hint: string;
  icon: LucideIcon;
  tone: MetricColor;
  /**
   * Los permisos, en plano y cada uno con el bloque al que pertenece. Plano y
   * no anidado para que contar y filtrar sigan siendo una línea; el editor los
   * agrupa por `section` al pintarlos.
   */
  perms: readonly { key: Permission; label: string; section: string }[];
}

/** Los bloques dentro de una tarjeta, en orden de riesgo creciente. */
export const PERMISSION_SECTIONS = ['Ver', 'Cargar y calcular', 'Administrar'] as const;

export const PERMISSION_GROUPS: readonly PermissionCategory[] = [
  {
    category: 'Subscriptions',
    hint: 'Churn, ciclo de vida, ventas, cambios de plan y el reporte regulatorio ETA.',
    icon: Layers,
    tone: 'blue',
    perms: [
      { key: PERMISSIONS.VIEW_SUBSCRIPTIONS, label: 'Entrar al módulo', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_DASHBOARD, label: 'Dashboard', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_ANALYTICS, label: 'Subscriptions Analytics', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_RESULTS, label: 'Subscriptions Results', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_LIFETIME, label: 'Life Time Cycle', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_SALES, label: 'Sales Report', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_BUSINESS_UNITS, label: 'Business Units', section: 'Ver' },
      { key: PERMISSIONS.VIEW_ALL_BUSINESS_UNITS, label: 'Todas las unidades de negocio (sin él, solo las asignadas a cada usuario)', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUBS_PLAN_CHANGES, label: 'Cambios de plan y EVPET', section: 'Ver' },
      { key: PERMISSIONS.VIEW_ETA, label: 'Reporte Regulatorio ETA', section: 'Ver' },
      { key: PERMISSIONS.VIEW_IMPORTS_SUBS, label: 'Página de importación', section: 'Ver' },
      { key: PERMISSIONS.IMPORT_SUBS, label: 'Cargar el CSV de suscripciones', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_SUBS_ANALYSIS, label: 'Ejecutar el análisis de churn', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_LIFETIME, label: 'Ejecutar el motor Kaplan-Meier', section: 'Cargar y calcular' },
      { key: PERMISSIONS.MANAGE_ETA, label: 'Administrar el Maestro ETA', section: 'Administrar' },
    ],
  },
  {
    category: 'Catálogos',
    hint: 'Los catálogos de referencia que usan Suscripciones y Comisiones. Un permiso por grupo.',
    icon: BookMarked,
    tone: 'yellow',
    perms: [
      { key: PERMISSIONS.MANAGE_OPERATIONAL_CATALOG, label: 'Productos (planes, reguladores y sus pendientes)', section: 'Administrar' },
      { key: PERMISSIONS.MANAGE_COMMERCIAL_CATALOG, label: 'Estructura (zonas, estados y sus pendientes)', section: 'Administrar' },
      { key: PERMISSIONS.MANAGE_SALES_CATALOG, label: 'Ventas (sites, unidades de negocio, equipos de ventas con sus condiciones de pago, y objetivos)', section: 'Administrar' },
    ],
  },
  {
    category: 'CRM Analytics',
    hint: 'Oportunidades, efectividad y tiempos de la fuerza comercial.',
    icon: Users,
    tone: 'purple',
    perms: [
      { key: PERMISSIONS.VIEW_CRM, label: 'Entrar al módulo', section: 'Ver' },
      { key: PERMISSIONS.VIEW_CRM_DASHBOARD, label: 'Dashboard', section: 'Ver' },
      { key: PERMISSIONS.VIEW_CRM_ANALYTICS, label: 'CRM Analytics', section: 'Ver' },
      { key: PERMISSIONS.VIEW_CRM_RESULTS, label: 'CRM Results', section: 'Ver' },
      { key: PERMISSIONS.VIEW_IMPORTS_CRM, label: 'Página de importación', section: 'Ver' },
      { key: PERMISSIONS.IMPORT_CRM, label: 'Cargar el CSV de CRM', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_CRM_ANALYSIS, label: 'Ejecutar el análisis de CRM', section: 'Cargar y calcular' },
    ],
  },
  {
    category: 'Technical Support',
    hint: 'Tickets, grupos de trabajo y el directorio de técnicos.',
    icon: Headset,
    tone: 'green',
    perms: [
      { key: PERMISSIONS.VIEW_SUPPORT, label: 'Entrar al módulo', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUPPORT_DASHBOARD, label: 'Dashboard', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUPPORT_ANALYTICS, label: 'Support Analytics', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUPPORT_RESULTS, label: 'Support Results', section: 'Ver' },
      { key: PERMISSIONS.VIEW_SUPPORT_OPEN, label: 'Tickets abiertos (Dashboard)', section: 'Ver' },
      { key: PERMISSIONS.VIEW_IMPORTS_SUPPORT, label: 'Página de importación', section: 'Ver' },
      { key: PERMISSIONS.IMPORT_SUPPORT, label: 'Cargar el CSV de soporte', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_SUPPORT_ANALYSIS, label: 'Ejecutar el análisis de soporte', section: 'Cargar y calcular' },
      { key: PERMISSIONS.MANAGE_SUPPORT_USERS, label: 'Administrar el directorio de soporte y el catálogo de etapas', section: 'Administrar' },
    ],
  },
  {
    category: 'Comisiones',
    hint: 'El informe de comisiones de la fuerza de ventas y su configuración de pago.',
    icon: HandCoins,
    tone: 'green',
    perms: [
      { key: PERMISSIONS.VIEW_COMMISSIONS, label: 'Ver el informe de comisiones', section: 'Ver' },
      { key: PERMISSIONS.MANAGE_COMMISSIONS, label: 'Calcular, revisar y cerrar periodos; ventana de pago y PYME', section: 'Administrar' },
      { key: PERMISSIONS.REOPEN_COMMISSIONS, label: 'Reabrir un periodo cerrado (archiva el cierre)', section: 'Administrar' },
      { key: PERMISSIONS.DELETE_COMMISSIONS, label: 'Borrar un informe en borrador (no se deshace)', section: 'Administrar' },
    ],
  },
  {
    category: 'Proyectos',
    hint: 'Instalaciones, asistencias técnicas y sus catálogos.',
    icon: FolderKanban,
    tone: 'blue',
    perms: [
      { key: PERMISSIONS.VIEW_PROJECT, label: 'Ver el informe mensual', section: 'Ver' },
      { key: PERMISSIONS.VIEW_IMPORTS_PROJECT, label: 'Abrir la pantalla de importación', section: 'Ver' },
      { key: PERMISSIONS.IMPORT_PROJECT, label: 'Cargar CSV de tareas', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_PROJECT_ANALYSIS, label: 'Calcular periodos', section: 'Cargar y calcular' },
      { key: PERMISSIONS.MANAGE_PROJECT_CATALOG, label: 'Editar etapas y etiquetas', section: 'Administrar' },
    ],
  },
  {
    category: 'Encuestas',
    hint: 'Las encuestas de satisfacción (instalados) y de bajas del mes cerrado.',
    icon: ClipboardList,
    tone: 'blue',
    perms: [
      { key: PERMISSIONS.VIEW_SURVEYS, label: 'Ver las encuestas y sus resultados', section: 'Ver' },
      { key: PERMISSIONS.ANSWER_SURVEYS, label: 'Abrir el mes y registrar lo que contesta cada cliente', section: 'Atender' },
      { key: PERMISSIONS.MANAGE_SURVEYS, label: 'Editar preguntas y opciones de las encuestas', section: 'Administrar' },
      { key: PERMISSIONS.DELETE_SURVEYS, label: 'Borrar un mes de una encuesta con sus respuestas (no se deshace)', section: 'Administrar' },
    ],
  },
  {
    category: 'Importaciones',
    hint: 'El módulo en sí. Lo que se carga en él va en cada módulo de arriba.',
    icon: CloudDownload,
    tone: 'slate',
    perms: [
      { key: PERMISSIONS.VIEW_IMPORTS, label: 'Entrar al módulo', section: 'Ver' },
      { key: PERMISSIONS.VIEW_IMPORT_HISTORY, label: 'Historial de acciones', section: 'Ver' },
    ],
  },
  {
    category: 'Transversales',
    hint: 'Permisos compartidos entre módulos.',
    icon: KeyRound,
    tone: 'red',
    perms: [
      { key: PERMISSIONS.VIEW_ALL_PERIODS, label: 'Ver todos los periodos evaluados (sin él, solo el último)', section: 'Ver' },
      { key: PERMISSIONS.IMPORT_DATA, label: 'Cargar cualquier CSV', section: 'Cargar y calcular' },
      { key: PERMISSIONS.RUN_CALCULATIONS, label: 'Ejecutar cualquier análisis', section: 'Cargar y calcular' },
    ],
  },
  {
    category: 'Usuarios y permisos',
    hint: 'Un permiso por acción. Nadie concede lo que no tiene ni toca una cuenta con más permisos que la suya.',
    icon: UserCog,
    tone: 'red',
    perms: [
      { key: PERMISSIONS.VIEW_USERS, label: 'Ver usuarios y grupos', section: 'Ver' },
      { key: PERMISSIONS.CREATE_USERS, label: 'Crear usuarios', section: 'Administrar' },
      { key: PERMISSIONS.EDIT_USER_PERMISSIONS, label: 'Editar rol, grupo y permisos de un usuario', section: 'Administrar' },
      { key: PERMISSIONS.CHANGE_PASSWORDS, label: 'Cambiar la contraseña de otro usuario', section: 'Administrar' },
      { key: PERMISSIONS.DELETE_USERS, label: 'Eliminar usuarios', section: 'Administrar' },
      { key: PERMISSIONS.MANAGE_GROUPS, label: 'Crear, editar y eliminar grupos de permisos', section: 'Administrar' },
      { key: PERMISSIONS.USE_API, label: 'Usar la API con un token propio', section: 'Ver' },
      { key: PERMISSIONS.MANAGE_API_TOKENS, label: 'Crear y revocar tokens de API de otras cuentas', section: 'Administrar' },
    ],
  },
  {
    category: 'Auditoría',
    hint: 'El registro de quién hizo qué, cuándo y desde dónde.',
    icon: ScrollText,
    tone: 'slate',
    perms: [
      { key: PERMISSIONS.VIEW_AUDIT, label: 'Ver el registro de auditoría', section: 'Ver' },
    ],
  },
];

/** Cuántos permisos hay en total, para el contador del editor. */
export const TOTAL_PERMISSIONS = PERMISSION_GROUPS.reduce(
  (total, group) => total + group.perms.length,
  0,
);

/**
 * Permisos que habilitan cada acción del módulo de Importaciones.
 *
 * Basta con uno: el permiso granular o el comodín global heredado. Los
 * decoradores de `frontend/imports/views.py` evalúan exactamente estos pares.
 */
export const IMPORT_ACTION_PERMISSIONS = {
  subs: [PERMISSIONS.IMPORT_SUBS, PERMISSIONS.IMPORT_DATA],
  crm: [PERMISSIONS.IMPORT_CRM, PERMISSIONS.IMPORT_DATA],
  project: [PERMISSIONS.IMPORT_PROJECT, PERMISSIONS.IMPORT_DATA],
  support: [PERMISSIONS.IMPORT_SUPPORT, PERMISSIONS.IMPORT_DATA],
} as const satisfies Record<string, readonly Permission[]>;

export const ANALYSIS_ACTION_PERMISSIONS = {
  subs: [PERMISSIONS.RUN_SUBS_ANALYSIS, PERMISSIONS.RUN_CALCULATIONS],
  crm: [PERMISSIONS.RUN_CRM_ANALYSIS, PERMISSIONS.RUN_CALCULATIONS],
  project: [PERMISSIONS.RUN_PROJECT_ANALYSIS, PERMISSIONS.RUN_CALCULATIONS],
  support: [PERMISSIONS.RUN_SUPPORT_ANALYSIS, PERMISSIONS.RUN_CALCULATIONS],
} as const satisfies Record<string, readonly Permission[]>;
