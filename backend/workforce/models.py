
from django.db import models
from countries.models import Country
from health_systems.models import HealthSystem
from dates.models import DateDimension


class WorkforceRecord(models.Model):
    workforce_id = models.BigIntegerField(primary_key=True)

    system = models.ForeignKey(
        HealthSystem,
        on_delete=models.PROTECT,
        db_column="system_id",
        related_name="workforce_records"
    )

    country = models.ForeignKey(
        Country,
        on_delete=models.PROTECT,
        db_column="country_id",
        related_name="workforce_records"
    )

    date = models.ForeignKey(
        DateDimension,
        on_delete=models.PROTECT,
        db_column="date_id",
        related_name="workforce_records"
    )

    survey_year = models.IntegerField()
    doctors_per_1000 = models.FloatField(null=True, blank=True)
    nurses_per_1000 = models.FloatField(null=True, blank=True)
    vacancy_rate_pct = models.FloatField(null=True, blank=True)
    burnout_index = models.FloatField(null=True, blank=True)
    international_recruit_pct = models.FloatField(null=True, blank=True)

    class Meta:
        db_table = "workforce_records"
        ordering = ["survey_year"]

    def __str__(self):
        return f"{self.system.system_name} - {self.survey_year}"
