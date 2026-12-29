"""Página de inicio que la API indica para cada cuenta."""

from .auth import has_permission

LANDING_ROUTES = [
    ("/subscriptions/dashboard/", ("can_view_subscriptions", "can_view_subs_dashboard")),
    ("/crm/dashboard/", ("can_view_crm", "can_view_crm_dashboard")),
    ("/support/dashboard/", ("can_view_support", "can_view_support_dashboard")),
    ("/subscriptions/analytics/", ("can_view_subs_analytics",)),
    ("/subscriptions/results/", ("can_view_subs_results",)),
    ("/subscriptions/lifetime/", ("can_view_subs_lifetime",)),
    ("/subscriptions/sales-report/", ("can_view_subs_sales",)),
    ("/subscriptions/business-units/", ("can_view_subs_business_units",)),
    ("/subscriptions/plan-changes/", ("can_view_subs_plan_changes",)),
    ("/subscriptions/eta-report/", ("can_view_eta",)),
    ("/crm/analytics/", ("can_view_crm_analytics",)),
    ("/crm/results/", ("can_view_crm_results",)),
    ("/support/analytics/", ("can_view_support_analytics",)),
    ("/support/results/", ("can_view_support_results",)),
    ("/project/dashboard/", ("can_view_project",)),
    ("/imports/subscriptions/", ("can_view_imports", "can_view_imports_subs")),
    ("/imports/crm/", ("can_view_imports", "can_view_imports_crm")),
    ("/imports/support/", ("can_view_imports", "can_view_imports_support")),
    ("/imports/project/", ("can_view_imports", "can_view_imports_project")),
    ("/imports/history/", ("can_view_imports", "can_view_import_history")),
    ("/catalogos/notificaciones/", ("can_manage_operational_catalog",)),
    ("/catalogos/notificaciones/", ("can_manage_commercial_catalog",)),
    ("/catalogos/notificaciones/", ("can_manage_sales_catalog",)),
    ("/support/users/", ("can_manage_support_users",)),
    ("/catalogos/notificaciones/", ("can_manage_project_catalog",)),
    ("/comisiones/", ("can_view_commissions",)),
    ("/comisiones/condiciones/", ("can_manage_commissions",)),
    ("/encuestas/instalados/", ("can_view_surveys",)),
    ("/encuestas/configuracion/", ("can_manage_surveys",)),
    ("/auth/users/", ("can_view_users",)),
    ("/auditoria/", ("can_view_audit",)),
]


def resolve_landing_url(user) -> str | None:
    return next(
        (url for url, permissions in LANDING_ROUTES if all(has_permission(user, perm) for perm in permissions)),
        None,
    )
