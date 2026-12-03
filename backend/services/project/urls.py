"""Páginas del módulo de Proyectos."""

from django.urls import path

from services.config.pages import module_root, page

app_name = "project"
PAGES = [("project:dashboard", ("can_view_project",))]

urlpatterns = [
    path("", module_root(PAGES), name="index"),
    path("dashboard/", page("can_view_project"), name="dashboard"),
    path("analytics/", page("can_view_project"), name="analytics"),
    path("results/", page("can_view_project"), name="results"),
]
