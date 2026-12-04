from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("project", "0001_initial")]

    operations = [
        migrations.AlterField(
            model_name="projectstage",
            name="role",
            field=models.CharField(
                choices=[
                    ("open", "Abierta"),
                    ("waiting", "Espera"),
                    ("in_progress", "En progreso"),
                    ("billing", "Por facturar"),
                    ("done", "Hecho"),
                    ("cancelled", "Cancelado"),
                    ("ignore", "Ignorada"),
                ],
                max_length=16,
            ),
        ),
    ]
