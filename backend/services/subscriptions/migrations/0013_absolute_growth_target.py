from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("subscriptions", "0012_english_names")]

    operations = [
        migrations.AddField(
            model_name="commercialtarget",
            name="growth_count",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.RemoveConstraint(
            model_name="commercialtarget",
            name="objetivo_con_algun_valor",
        ),
        migrations.AddConstraint(
            model_name="commercialtarget",
            constraint=models.CheckConstraint(
                condition=models.Q(growth_pct__isnull=False)
                | models.Q(growth_count__isnull=False)
                | models.Q(churn_pct__isnull=False),
                name="objetivo_con_algun_valor",
            ),
        ),
        migrations.AddConstraint(
            model_name="commercialtarget",
            constraint=models.CheckConstraint(
                condition=models.Q(growth_count__isnull=True) | (
                    models.Q(growth_count__gt=0, growth_pct__isnull=True) & ~models.Q(level="general")
                ),
                name="objetivo_crecimiento_absoluto_valido",
            ),
        ),
        *[
            migrations.AlterField(
                model_name=model,
                name=field,
                field=models.DecimalField(
                    blank=True, decimal_places=2, max_digits=16, null=True,
                    db_column="crecimiento_pct" if field == "growth_pct" else None,
                ),
            )
            for model in ("commercialtarget", "monthtarget")
            for field in ("growth_pct", "churn_pct")
        ],
    ]
