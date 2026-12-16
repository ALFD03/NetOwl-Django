from django.db import migrations, models


def seed_stages(apps, schema_editor):
    stage = apps.get_model("project", "ProjectStage")
    stage.objects.using(schema_editor.connection.alias).bulk_create(
        [
            stage(
                project=project,
                external_id=external_id,
                name=name,
                name_key=name.lower(),
                role=role,
            )
            for project in ("installations", "assistance")
            for external_id, name, role in (
                (9, "Nuevo", "open"),
                (10, "Asignado", "waiting"),
                (11, "En Progreso", "in_progress"),
                (82, "Por facturar", "billing"),
                (12, "Hecho", "done"),
                (13, "Cancelado", "cancelled"),
            )
        ]
    )


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name='ProjectTag',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name='ID'
                    ),
                ),
                ('name', models.CharField(max_length=160)),
                ('name_key', models.CharField(max_length=160, unique=True)),
                (
                    'role',
                    models.CharField(
                        choices=[
                            ('manager', 'Gestor GPI'),
                            ('reason', 'Motivo de cancelación'),
                            ('ignore', 'Ignorar'),
                        ],
                        max_length=16,
                    ),
                ),
            ],
            options={
                'db_table': 'project_tags',
                'ordering': ('name',),
            },
        ),
        migrations.CreateModel(
            name='ProjectStage',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name='ID'
                    ),
                ),
                (
                    'project',
                    models.CharField(
                        choices=[
                            ('installations', 'Instalaciones'),
                            ('assistance', 'Asistencias técnicas'),
                        ],
                        max_length=16,
                    ),
                ),
                ('external_id', models.PositiveBigIntegerField()),
                ('name', models.CharField(max_length=160)),
                ('name_key', models.CharField(max_length=160)),
                (
                    'role',
                    models.CharField(
                        choices=[
                            ('open', 'Abierta'),
                            ('waiting', 'Espera'),
                            ('in_progress', 'En progreso'),
                            ('billing', 'Por facturar'),
                            ('done', 'Hecho'),
                            ('cancelled', 'Cancelado'),
                        ],
                        max_length=16,
                    ),
                ),
            ],
            options={
                'db_table': 'project_stages',
                'ordering': ('project', 'id'),
                'constraints': [
                    models.UniqueConstraint(
                        fields=('project', 'external_id'), name='project_stage_external_id'
                    ),
                    models.UniqueConstraint(
                        fields=('project', 'name_key'), name='project_stage_name_key'
                    ),
                ],
            },
        ),
        migrations.RunPython(seed_stages, migrations.RunPython.noop),
    ]
