"""Permisos del módulo de Proyectos."""

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("config", "0022_survey_permissions")]
    operations = [
        migrations.AddField(model_name=model, name=name, field=models.BooleanField(default=False))
        for model in ("permissiongroup", "profile")
        for name in (
            "can_view_project",
            "can_view_imports_project",
            "can_import_project",
            "can_run_project_analysis",
            "can_manage_project_catalog",
        )
    ]
