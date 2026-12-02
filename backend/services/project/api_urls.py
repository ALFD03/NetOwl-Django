"""Rutas de la API de Proyectos."""

from django.urls import path

from . import views

app_name = "project"

urlpatterns = [
    path("dashboard/", views.dashboard, name="dashboard"),
    path("dashboard/history/", views.history, name="history"),
    path("catalog/", views.catalog, name="catalog"),
    path("catalog/stages/", views.save_stage, name="save_project_stage"),
    path("catalog/tags/", views.save_tag, name="save_project_tag"),
]
