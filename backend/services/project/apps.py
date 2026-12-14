"""Registro del módulo de Proyectos."""

from django.apps import AppConfig


class ProjectConfig(AppConfig):
    name = "services.project"
    verbose_name = "Proyectos"

    def ready(self):
        from .analytics import tables  # noqa: F401
