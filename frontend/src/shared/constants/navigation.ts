/**
 * El registro de navegación: los módulos y sus páginas, que el sidebar pinta
 * como un árbol. Es la única navegación de la app: no hay pestañas por módulo.
 *
 * Añadir una página es añadir una entrada aquí; ni el sidebar ni la ruta de
 * migas de `AppLayout` necesitan saber nada más.
 */

import {
  Activity, ArrowUpDown, BarChart3, Bell, BookMarked, ClipboardCheck, ClipboardList, Clock, CloudDownload, Contact, FileSpreadsheet, Gauge, GitBranch, FolderKanban,
  HandCoins, Headset, Layers, Lock, Network, Package, ScrollText, SlidersHorizontal, Table, TrendingUp,
  UserCheck, Users,
} from 'lucide-react';

import { PERMISSIONS } from './permissions';
import type { Permission } from '@/shared/types/auth';
import type { AppNavigationItem, NavigationPage } from '@/shared/types/navigation';

const REPORTS = 'Reportes';
// Acceso a las notificaciones de los catálogos compartidos.
const CATALOGS = [
  PERMISSIONS.MANAGE_OPERATIONAL_CATALOG,
  PERMISSIONS.MANAGE_COMMERCIAL_CATALOG,
  PERMISSIONS.MANAGE_SALES_CATALOG,
  PERMISSIONS.MANAGE_PROJECT_CATALOG,
] as const;
const SETTINGS = 'Configuración';

export const APP_NAVIGATION: AppNavigationItem[] = [
  {
    module: 'subscriptions',
    name: 'Suscripciones',
    icon: Layers,
    pathPrefix: '/subscriptions',
    permission: PERMISSIONS.VIEW_SUBSCRIPTIONS,
    pages: [
      { id: 'dashboard', label: 'Dashboard', href: '/subscriptions/dashboard/', icon: Gauge, permission: PERMISSIONS.VIEW_SUBS_DASHBOARD },
      { id: 'analytics', label: 'Analytics', href: '/subscriptions/analytics/', icon: BarChart3, permission: PERMISSIONS.VIEW_SUBS_ANALYTICS },
      { id: 'results', label: 'Resultados', href: '/subscriptions/results/', icon: Table, permission: PERMISSIONS.VIEW_SUBS_RESULTS },
      { id: 'lifetime', label: 'Ciclo de vida', href: '/subscriptions/lifetime/', icon: TrendingUp, permission: PERMISSIONS.VIEW_SUBS_LIFETIME, section: REPORTS },
      { id: 'sales', label: 'Reporte de ventas', href: '/subscriptions/sales-report/', icon: FileSpreadsheet, permission: PERMISSIONS.VIEW_SUBS_SALES, section: REPORTS },
      { id: 'business_units', label: 'Unidades de negocio', href: '/subscriptions/business-units/', icon: UserCheck, permission: PERMISSIONS.VIEW_SUBS_BUSINESS_UNITS, section: REPORTS },
      { id: 'plan_changes', label: 'Cambios de plan', href: '/subscriptions/plan-changes/', icon: ArrowUpDown, permission: PERMISSIONS.VIEW_SUBS_PLAN_CHANGES, section: REPORTS },
      { id: 'eta', label: 'Reporte ETA', href: '/subscriptions/eta-report/', icon: Lock, permission: PERMISSIONS.VIEW_ETA, section: REPORTS },
    ],
  },
  {
    module: 'crm',
    name: 'CRM',
    icon: Users,
    pathPrefix: '/crm',
    permission: PERMISSIONS.VIEW_CRM,
    pages: [
      { id: 'dashboard', label: 'Dashboard', href: '/crm/dashboard/', icon: Gauge, permission: PERMISSIONS.VIEW_CRM_DASHBOARD },
      { id: 'analytics', label: 'Analytics', href: '/crm/analytics/', icon: BarChart3, permission: PERMISSIONS.VIEW_CRM_ANALYTICS },
      { id: 'results', label: 'Resultados', href: '/crm/results/', icon: Table, permission: PERMISSIONS.VIEW_CRM_RESULTS },
    ],
  },
  {
    module: 'support',
    name: 'Soporte técnico',
    icon: Headset,
    pathPrefix: '/support',
    permission: PERMISSIONS.VIEW_SUPPORT,
    pages: [
      { id: 'dashboard', label: 'Dashboard', href: '/support/dashboard/', icon: Gauge, permission: PERMISSIONS.VIEW_SUPPORT_DASHBOARD },
      { id: 'analytics', label: 'Analytics', href: '/support/analytics/', icon: BarChart3, permission: PERMISSIONS.VIEW_SUPPORT_ANALYTICS },
      { id: 'results', label: 'Resultados', href: '/support/results/', icon: Table, permission: PERMISSIONS.VIEW_SUPPORT_RESULTS },
      { id: 'usuarios', label: 'Usuarios', href: '/support/users/', icon: Contact, permission: PERMISSIONS.MANAGE_SUPPORT_USERS, section: SETTINGS },
      { id: 'etapas', label: 'Etapas', href: '/support/etapas/', icon: GitBranch, permission: PERMISSIONS.MANAGE_SUPPORT_USERS, section: SETTINGS },
    ],
  },
  {
    module: 'project',
    name: 'Proyectos',
    icon: FolderKanban,
    pathPrefix: '/project',
    permission: PERMISSIONS.VIEW_PROJECT,
    pages: [
      { id: 'dashboard', label: 'Dashboard', href: '/project/dashboard/', icon: Gauge, permission: PERMISSIONS.VIEW_PROJECT },
      { id: 'analytics', label: 'Analytics', href: '/project/analytics/', icon: BarChart3, permission: PERMISSIONS.VIEW_PROJECT },
      { id: 'results', label: 'Resultados', href: '/project/results/', icon: Table, permission: PERMISSIONS.VIEW_PROJECT },
    ],
  },
  {
    module: 'catalogos',
    name: 'Catálogos',
    icon: BookMarked,
    pathPrefix: '/catalogos',
    permission: CATALOGS,
    pages: [
      { id: 'notificaciones', label: 'General', href: '/catalogos/notificaciones/', icon: Bell, permission: CATALOGS, section: 'Notificaciones' },
      { id: 'productos', label: 'Productos', href: '/catalogos/productos/', icon: Package, permission: PERMISSIONS.MANAGE_OPERATIONAL_CATALOG },
      { id: 'estructura', label: 'Estructura', href: '/catalogos/estructura/', icon: Network, permission: PERMISSIONS.MANAGE_COMMERCIAL_CATALOG },
      { id: 'project', label: 'Proyectos', href: '/catalogos/project/', icon: FolderKanban, permission: PERMISSIONS.MANAGE_PROJECT_CATALOG },
      { id: 'ventas', label: 'Ventas', href: '/catalogos/ventas/', icon: UserCheck, permission: PERMISSIONS.MANAGE_SALES_CATALOG },
    ],
  },
  {
    module: 'comisiones',
    name: 'Comisiones',
    icon: HandCoins,
    pathPrefix: '/comisiones',
    permission: [PERMISSIONS.VIEW_COMMISSIONS, PERMISSIONS.MANAGE_COMMISSIONS],
    pages: [
      { id: 'informe', label: 'Informe', href: '/comisiones/', icon: FileSpreadsheet, permission: PERMISSIONS.VIEW_COMMISSIONS },
      { id: 'condiciones', label: 'Ventana de pago y PYME', href: '/comisiones/condiciones/', icon: SlidersHorizontal, permission: PERMISSIONS.MANAGE_COMMISSIONS, section: SETTINGS },
    ],
  },
  {
    module: 'encuestas',
    name: 'Encuestas',
    icon: ClipboardList,
    pathPrefix: '/encuestas',
    permission: [PERMISSIONS.VIEW_SURVEYS, PERMISSIONS.MANAGE_SURVEYS],
    pages: [
      { id: 'instalados', label: 'Instalados', href: '/encuestas/instalados/', icon: ClipboardCheck, permission: PERMISSIONS.VIEW_SURVEYS },
      { id: 'bajas', label: 'Bajas', href: '/encuestas/bajas/', icon: ClipboardList, permission: PERMISSIONS.VIEW_SURVEYS },
      { id: 'configuracion', label: 'Preguntas', href: '/encuestas/configuracion/', icon: SlidersHorizontal, permission: PERMISSIONS.MANAGE_SURVEYS, section: SETTINGS },
    ],
  },
  {
    module: 'imports',
    name: 'Importaciones',
    icon: CloudDownload,
    pathPrefix: '/imports',
    permission: PERMISSIONS.VIEW_IMPORTS,
    pages: [
      { id: 'subscriptions', label: 'Suscripciones', href: '/imports/subscriptions/', icon: Layers, permission: PERMISSIONS.VIEW_IMPORTS_SUBS },
      { id: 'crm', label: 'CRM', href: '/imports/crm/', icon: Users, permission: PERMISSIONS.VIEW_IMPORTS_CRM },
      { id: 'support', label: 'Soporte técnico', href: '/imports/support/', icon: Headset, permission: PERMISSIONS.VIEW_IMPORTS_SUPPORT },
      { id: 'project', label: 'Proyectos', href: '/imports/project/', icon: FolderKanban, permission: PERMISSIONS.VIEW_IMPORTS_PROJECT },
      { id: 'history', label: 'Historial', href: '/imports/history/', icon: Clock, permission: PERMISSIONS.VIEW_IMPORT_HISTORY },
    ],
  },
  {
    module: 'auditoria',
    name: 'Auditoría',
    icon: ScrollText,
    pathPrefix: '/auditoria',
    permission: PERMISSIONS.VIEW_AUDIT,
    pages: [
      { id: 'registro', label: 'Registro', href: '/auditoria/', icon: ScrollText },
      { id: 'monitoreo', label: 'Monitoreo', href: '/auditoria/monitoreo/', icon: Activity },
    ],
  },
];

/**
 * Si el usuario ve la página (o el módulo): sin permiso declarado, siempre;
 * con una lista, basta con uno (Catálogos abre con cualquiera de sus tres).
 */
export function pageVisible(
  page: Pick<NavigationPage, 'permission'>,
  can: (permission: Permission) => boolean,
): boolean {
  if (!page.permission) return true;
  return typeof page.permission === 'string' ? can(page.permission) : page.permission.some(can);
}

/** Los módulos que el usuario puede abrir, cada uno solo con sus páginas visibles. */
export function visibleNavigation(can: (permission: Permission) => boolean): AppNavigationItem[] {
  // Un módulo sin ninguna página visible se oculta entero: enlazarlo lo
  // expulsaría de vuelta a su página de inicio. `/imports/` hace en el
  // servidor la misma resolución para quien entra por la URL.
  return APP_NAVIGATION.flatMap((item) => {
    if (!pageVisible(item, can)) return [];
    const pages = item.pages.filter((page) => pageVisible(page, can));
    return pages.length ? [{ ...item, pages }] : [];
  });
}

export interface NavigationLocation {
  item: AppNavigationItem;
  page: NavigationPage;
}

/**
 * El módulo y la página de una URL, o `null` fuera de los módulos (login,
 * gestión de usuarios).
 *
 * Gana la página cuyo `href` es el prefijo más largo de la ruta, así que las
 * subrutas cuelgan de su página (`eta-report/config/` es Reporte ETA,
 * `results/2026-08/` es Resultados). La raíz del módulo (`/crm/`) es su
 * primera página: el servidor redirige ahí a la primera que el usuario pueda ver.
 */
export function resolveLocation(url: string): NavigationLocation | null {
  const path = url.split(/[?#]/)[0];
  const item = APP_NAVIGATION.find(
    (candidate) => path === candidate.pathPrefix || path.startsWith(`${candidate.pathPrefix}/`),
  );
  if (!item) return null;

  const page = item.pages
    .filter((candidate) => path.startsWith(candidate.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return { item, page: page ?? item.pages[0] };
}

export interface NavigationSection {
  /** `undefined` en el grupo principal, que va sin encabezado. */
  title?: string;
  pages: NavigationPage[];
}

/** Las páginas agrupadas por `section`, las que no tienen ninguna primero. */
export function groupBySection(pages: NavigationPage[]): NavigationSection[] {
  const sections: NavigationSection[] = [{ title: undefined, pages: [] }];
  for (const page of pages) {
    let section = sections.find((s) => s.title === page.section);
    if (!section) {
      section = { title: page.section, pages: [] };
      sections.push(section);
    }
    section.pages.push(page);
  }
  return sections.filter((s) => s.pages.length > 0);
}
