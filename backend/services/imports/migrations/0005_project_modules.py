"""Identifica las cargas y análisis de Proyectos en la bitácora."""

from django.db import migrations, models

MODULES = [
    ("subs_subscriptions", "Subscriptions - Suscripciones"),
    ("subs_logs", "Subscriptions - Logs"),
    ("subs_analysis", "Subscriptions - Calculo de metricas"),
    ("crm", "CRM Analytics - Odoo Export"),
    ("crm_analysis", "CRM Analytics - Calculo de metricas"),
    ("support", "Support - Tickets"),
    ("support_analysis", "Support - Calculo de metricas"),
    ("subs_lifetime", "Subscriptions - Ciclo de vida"),
    ("project", "Proyectos - Carga de tareas"),
    ("project_analysis", "Proyectos - Cálculo de métricas"),
]


class Migration(migrations.Migration):
    dependencies = [("imports", "0004_english_names")]
    operations = [
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.AlterField(
                    model_name=model,
                    name="module",
                    field=models.CharField(choices=MODULES, max_length=50),
                )
                for model in ("analysisjob", "importactionlog")
            ],
        ),
    ]
