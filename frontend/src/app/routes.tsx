import { lazy, Suspense } from 'react';
import type { ComponentType } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import { useAuth } from '@/shared/auth/AuthContext';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { AnalysisQueueAlert } from '@/shared/layout/AnalysisQueueAlert';
import type { Permission } from '@/shared/types/auth';
import { Button, EmptyState } from '@/shared/ui';

import { apiPage } from './apiPage';
import { RouteSkeleton } from './RouteSkeleton';

const LOGIN_PATH = '/auth/login/';
const Login = lazy(() => import('@/pages/Config/Login'));
const Tokens = lazy(() => import('@/pages/Config/Tokens'));
const Monitoring = lazy(() => import('@/pages/Audit/Monitoring'));

/** La sesión se resuelve antes de montar cualquier pantalla, incluido el login con CSRF. */
function SessionRoute() {
  const { isLoading, error, retry } = useAuth();
  if (isLoading) return <RouteSkeleton />;
  if (error) {
    return (
      <EmptyState
        title="No se pudo comprobar la sesión"
        tone="warning"
        action={<Button onClick={retry}>Reintentar</Button>}
      />
    );
  }
  return <Outlet />;
}

function PrivateRoutes() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (!user) {
    const next = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + search + hash)}`;
    return <Navigate to={LOGIN_PATH + next} replace />;
  }
  return (
    <>
      <Outlet />
      <AnalysisQueueAlert />
    </>
  );
}

function LandingRedirect() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // Si el destino coincide, la cuenta no tiene otra pantalla a la cual ir.
  if (user?.landing && user.landing !== pathname) return <Navigate to={user.landing} replace />;
  return (
    <EmptyState
      title="Acceso denegado"
      description="Tu cuenta no tiene acceso a esta página. Contacta al administrador."
      tone="warning"
    />
  );
}

function nextPath(search: string): string {
  const next = new URLSearchParams(search).get('next');
  if (!next?.startsWith('/') || next.startsWith('//')) return '/';
  try {
    const url = new URL(next, window.location.origin);
    const pathname = url.pathname.toLowerCase().replace(/\/+$/, '');
    if (
      url.origin === window.location.origin &&
      !url.pathname.startsWith('//') &&
      pathname !== '/auth/login' &&
      !/^\/(api|static)(\/|$)/.test(pathname)
    ) {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    // Una URL inválida vuelve a la portada.
  }
  return '/';
}

function LoginRoute() {
  const { user } = useAuth();
  const { search } = useLocation();
  if (user) return <Navigate to={nextPath(search)} replace />;
  return <Suspense fallback={<RouteSkeleton />}><Login /></Suspense>;
}

interface ProtectedPage {
  path: string;
  permissions: readonly Permission[];
  Component: ComponentType;
}

function ProtectedRoute({ permissions, Component }: ProtectedPage) {
  const { canAll } = usePermissions();
  if (!canAll(permissions)) return <LandingRedirect />;
  return (
    <Suspense fallback={<RouteSkeleton withLayout />}>
      <Component />
    </Suspense>
  );
}

function ModuleRedirect({ pages }: { pages: ProtectedPage[] }) {
  const { canAll } = usePermissions();
  const target = pages.find(({ permissions }) => canAll(permissions));
  return target ? <Navigate to={target.path} replace /> : <LandingRedirect />;
}

const subscriptionResults: ProtectedPage = {
  path: '/subscriptions/results/',
  permissions: ['can_view_subs_results'],
  Component: apiPage('/api/subscriptions/results/', () => import('@/pages/Subscriptions/Results')),
};

const subscriptions: ProtectedPage[] = [
  { path: '/subscriptions/dashboard/', permissions: ['can_view_subscriptions', 'can_view_subs_dashboard'], Component: apiPage('/api/subscriptions/dashboard/', () => import('@/pages/Subscriptions/Dashboard')) },
  { path: '/subscriptions/analytics/', permissions: ['can_view_subs_analytics'], Component: apiPage('/api/subscriptions/analytics/', () => import('@/pages/Subscriptions/Analytics')) },
  subscriptionResults,
  { path: '/subscriptions/lifetime/', permissions: ['can_view_subs_lifetime'], Component: apiPage('/api/subscriptions/lifetime/', () => import('@/pages/Subscriptions/Lifetime')) },
  { path: '/subscriptions/sales-report/', permissions: ['can_view_subs_sales'], Component: apiPage('/api/subscriptions/sales-report/', () => import('@/pages/Subscriptions/SalesReport')) },
  { path: '/subscriptions/business-units/', permissions: ['can_view_subs_business_units'], Component: apiPage('/api/subscriptions/business-units/', () => import('@/pages/Subscriptions/BusinessUnits')) },
  { path: '/subscriptions/plan-changes/', permissions: ['can_view_subs_plan_changes'], Component: apiPage('/api/subscriptions/plan-changes/', () => import('@/pages/Subscriptions/PlanChanges')) },
  { path: '/subscriptions/eta-report/', permissions: ['can_view_eta'], Component: apiPage('/api/subscriptions/eta-report/', () => import('@/pages/Subscriptions/EtaReport')) },
];

const crm: ProtectedPage[] = [
  { path: '/crm/dashboard/', permissions: ['can_view_crm', 'can_view_crm_dashboard'], Component: apiPage('/api/crm/dashboard/', () => import('@/pages/CRM/Dashboard')) },
  { path: '/crm/analytics/', permissions: ['can_view_crm_analytics'], Component: apiPage('/api/crm/analytics/', () => import('@/pages/CRM/Analytics')) },
  { path: '/crm/results/', permissions: ['can_view_crm_results'], Component: apiPage('/api/crm/results/', () => import('@/pages/CRM/Results')) },
];

const project: ProtectedPage[] = [
  { path: '/project/dashboard/', permissions: ['can_view_project'], Component: apiPage('/api/project/dashboard/history/', () => import('@/pages/Project/Dashboard')) },
  { path: '/project/analytics/', permissions: ['can_view_project'], Component: apiPage('/api/project/dashboard/', () => import('@/pages/Project/Analytics')) },
  { path: '/project/results/', permissions: ['can_view_project'], Component: apiPage('/api/project/results/', () => import('@/pages/Project/Results')) },
];

const support: ProtectedPage[] = [
  { path: '/support/dashboard/', permissions: ['can_view_support', 'can_view_support_dashboard'], Component: apiPage('/api/support/dashboard/', () => import('@/pages/Support/Dashboard')) },
  { path: '/support/analytics/', permissions: ['can_view_support_analytics'], Component: apiPage('/api/support/analytics/', () => import('@/pages/Support/Analytics')) },
  { path: '/support/results/', permissions: ['can_view_support_results'], Component: apiPage('/api/support/results/', () => import('@/pages/Support/Results')) },
  { path: '/support/users/', permissions: ['can_manage_support_users'], Component: apiPage('/api/support/users/', () => import('@/pages/Support/Users')) },
];

const imports: ProtectedPage[] = [
  { path: '/imports/subscriptions/', permissions: ['can_view_imports', 'can_view_imports_subs'], Component: apiPage('/api/imports/subscriptions/', () => import('@/pages/Imports/Subscriptions')) },
  { path: '/imports/crm/', permissions: ['can_view_imports', 'can_view_imports_crm'], Component: apiPage('/api/imports/crm/', () => import('@/pages/Imports/Crm')) },
  { path: '/imports/support/', permissions: ['can_view_imports', 'can_view_imports_support'], Component: apiPage('/api/imports/support/', () => import('@/pages/Imports/Support')) },
  { path: '/imports/project/', permissions: ['can_view_imports', 'can_view_imports_project'], Component: apiPage('/api/imports/project/', () => import('@/pages/Imports/Project')) },
  { path: '/imports/history/', permissions: ['can_view_imports', 'can_view_import_history'], Component: apiPage('/api/imports/history/', () => import('@/pages/Imports/History')) },
];

const notifications: ProtectedPage[] = [
  ...([
    ['productos', 'can_manage_operational_catalog'],
    ['zonas', 'can_manage_commercial_catalog'],
    ['personas', 'can_manage_sales_catalog'],
  ] satisfies [string, Permission][]).map(([section, permission]) => ({
    path: `/catalogos/notificaciones/${section}/`,
    permissions: [permission],
    Component: apiPage('/api/catalogs/notifications/', () => import('@/pages/Catalogs/Notifications')),
  })),
  { path: '/catalogos/notificaciones/etapas/', permissions: ['can_manage_project_catalog'], Component: apiPage('/api/project/notifications/stages/', () => import('@/pages/Catalogs/ProjectStageNotifications')) },
  { path: '/catalogos/notificaciones/etiquetas/', permissions: ['can_manage_project_catalog'], Component: apiPage('/api/project/notifications/tags/', () => import('@/pages/Catalogs/ProjectTagNotifications')) },
];

const surveys: ProtectedPage[] = [
  { path: '/encuestas/instalados/', permissions: ['can_view_surveys'], Component: apiPage('/api/surveys/installed/', () => import('@/pages/Surveys/Survey')) },
  { path: '/encuestas/bajas/', permissions: ['can_view_surveys'], Component: apiPage('/api/surveys/churned/', () => import('@/pages/Surveys/Survey')) },
  { path: '/encuestas/configuracion/', permissions: ['can_manage_surveys'], Component: apiPage('/api/surveys/settings/', () => import('@/pages/Surveys/Settings')) },
];

const pages: ProtectedPage[] = [
  ...subscriptions,
  ...crm,
  ...project,
  ...support,
  ...imports,
  ...notifications,
  ...surveys,
  { ...subscriptionResults, path: '/subscriptions/results/:period/' },
  { path: '/subscriptions/eta-report/config/', permissions: ['can_manage_eta'], Component: apiPage('/api/subscriptions/eta-report/config/', () => import('@/pages/Subscriptions/EtaManagement')) },
  { path: '/support/etapas/', permissions: ['can_manage_support_users'], Component: apiPage('/api/support/stages/', () => import('@/pages/Support/Stages')) },
  { path: '/catalogos/productos/', permissions: ['can_manage_operational_catalog'], Component: apiPage('/api/catalogs/products/', () => import('@/pages/Catalogs/Products')) },
  { path: '/catalogos/estructura/', permissions: ['can_manage_commercial_catalog'], Component: apiPage('/api/catalogs/structure/', () => import('@/pages/Catalogs/Structure')) },
  { path: '/catalogos/project/', permissions: ['can_manage_project_catalog'], Component: apiPage('/api/project/catalog/', () => import('@/pages/Catalogs/Project')) },
  { path: '/catalogos/ventas/', permissions: ['can_manage_sales_catalog'], Component: apiPage('/api/catalogs/sales/', () => import('@/pages/Catalogs/Sales')) },
  { path: '/comisiones/', permissions: ['can_view_commissions'], Component: apiPage('/api/commissions/report/', () => import('@/pages/Commissions/Report')) },
  { path: '/comisiones/condiciones/', permissions: ['can_manage_commissions'], Component: apiPage('/api/commissions/conditions/', () => import('@/pages/Commissions/Conditions')) },
  { path: '/auth/users/', permissions: ['can_view_users'], Component: apiPage('/api/auth/users/', () => import('@/pages/Config/Management')) },
  { path: '/auth/tokens/', permissions: ['can_manage_api_tokens'], Component: Tokens },
  { path: '/auditoria/', permissions: ['can_view_audit'], Component: apiPage('/api/audit/logs/', () => import('@/pages/Audit/Log')) },
  { path: '/auditoria/monitoreo/', permissions: ['can_view_audit'], Component: Monitoring },
];

const moduleRoots = {
  '/subscriptions/': subscriptions,
  '/crm/': crm,
  '/project/': project.slice(0, 1),
  '/support/': support,
  '/imports/': imports,
  '/catalogos/': notifications,
  '/catalogos/notificaciones/': notifications,
  '/encuestas/': surveys,
};

export const routes: RouteObject[] = [{
  element: <SessionRoute />,
  errorElement: <EmptyState title="No se pudo abrir la página" description="Vuelve a cargar la página." tone="warning" />,
  children: [
    { path: LOGIN_PATH, element: <LoginRoute /> },
    {
      element: <PrivateRoutes />,
      children: [
        { path: '/', element: <LandingRedirect /> },
        ...Object.entries(moduleRoots).map(([path, modulePages]) => ({
          path,
          element: <ModuleRedirect pages={modulePages} />,
        })),
        // Las URL públicas de catálogos siguen llevando al mismo destino.
        { path: '/catalogos/notificaciones/project/', element: <Navigate to="/catalogos/notificaciones/etiquetas/" replace /> },
        ...pages.map((page) => ({
          path: page.path,
          element: <ProtectedRoute key={page.path} {...page} />,
        })),
      ],
    },
    { path: '*', element: <EmptyState title="Página no encontrada" /> },
  ],
}];
