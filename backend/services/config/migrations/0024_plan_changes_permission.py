"""Permiso de la página de cambios de plan y EVPET."""

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("config", "0023_project_permissions")]
    operations = [
        migrations.AddField(
            model_name=model,
            name="can_view_subs_plan_changes",
            field=models.BooleanField(default=False),
        )
        for model in ("permissiongroup", "profile")
    ]
