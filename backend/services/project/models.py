"""Catálogos de etapas y etiquetas importadas de Odoo."""

from django.db import models


class ProjectKind(models.TextChoices):
    INSTALLATIONS = "installations", "Instalaciones"
    ASSISTANCE = "assistance", "Asistencias técnicas"


class StageRole(models.TextChoices):
    OPEN = "open", "Abierta"
    WAITING = "waiting", "Espera"
    IN_PROGRESS = "in_progress", "En progreso"
    BILLING = "billing", "Por facturar"
    DONE = "done", "Hecho"
    CANCELLED = "cancelled", "Cancelado"
    IGNORE = "ignore", "Ignorada"


TERMINAL_ROLES = {StageRole.DONE, StageRole.CANCELLED}


class TagRole(models.TextChoices):
    MANAGER = "manager", "Gestor GPI"
    REASON = "reason", "Motivo de cancelación"
    IGNORE = "ignore", "Ignorar"


class ProjectStage(models.Model):
    project = models.CharField(max_length=16, choices=ProjectKind.choices)
    external_id = models.PositiveBigIntegerField()
    name = models.CharField(max_length=160)
    name_key = models.CharField(max_length=160)
    role = models.CharField(max_length=16, choices=StageRole.choices)

    class Meta:
        db_table = "project_stages"
        ordering = ("project", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("project", "external_id"), name="project_stage_external_id"
            ),
            models.UniqueConstraint(fields=("project", "name_key"), name="project_stage_name_key"),
        ]


class ProjectTag(models.Model):
    name = models.CharField(max_length=160)
    name_key = models.CharField(max_length=160, unique=True)
    role = models.CharField(max_length=16, choices=TagRole.choices)

    class Meta:
        db_table = "project_tags"
        ordering = ("name",)
