"""Rutas de la API de Proyectos."""

from django.urls import path

from . import views

app_name = "project"

urlpatterns = [
    path("dashboard/", views.dashboard, name="dashboard"),
    path("dashboard/history/", views.history, name="history"),
    path("results/", views.results, name="results"),
    path("catalog/", views.catalog, name="catalog"),
    path("catalog/stages/", views.save_stage, name="save_project_stage"),
    path("notifications/stages/", views.stage_notifications, name="stage_notifications"),
    path("notifications/tags/", views.tag_notifications, name="tag_notifications"),
    path("catalog/tags/batch/", views.save_tags, name="save_project_tags"),
    path("catalog/tags/", views.save_tag, name="save_project_tag"),
]
