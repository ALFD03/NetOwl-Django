"""Páginas de `/catalogos/`."""

from django.shortcuts import redirect
from django.urls import path
from django.views.generic import RedirectView

from services.config.pages import module_root, page

app_name = "catalogos"

NOTIFICATION_PAGES = (
    ("productos", "product_notifications", "can_manage_operational_catalog"),
    ("zonas", "zone_notifications", "can_manage_commercial_catalog"),
    ("personas", "people_notifications", "can_manage_sales_catalog"),
    ("etapas", "stage_notifications", "can_manage_project_catalog"),
    ("etiquetas", "tag_notifications", "can_manage_project_catalog"),
)

urlpatterns = [
    path("", lambda request: redirect("catalogos:notificaciones"), name="inicio"),
    path(
        "notificaciones/",
        module_root([(f"catalogos:{name}", (permission,)) for _, name, permission in NOTIFICATION_PAGES]),
        name="notificaciones",
    ),
    *[
        path(f"notificaciones/{slug}/", page(permission), name=name)
        for slug, name, permission in NOTIFICATION_PAGES
    ],
    path("notificaciones/project/", RedirectView.as_view(pattern_name="catalogos:tag_notifications")),
    path("productos/", page("can_manage_operational_catalog"), name="productos"),
    path("estructura/", page("can_manage_commercial_catalog"), name="estructura"),
    path("project/", RedirectView.as_view(pattern_name="catalogos:stage_notifications"), name="project"),
    path("ventas/", page("can_manage_sales_catalog"), name="ventas"),
]
