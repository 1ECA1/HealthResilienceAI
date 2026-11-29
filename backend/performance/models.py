
from django.db import models
from countries.models import Country
from health_systems.models import HealthSystem
from dates.models import DateDimension


class PerformanceRecord(models.Model):
    perf_id = models.BigIntegerField(primary_key=True)

    system = models.ForeignKey(
        HealthSystem,
        on_delete=models.PROTECT,
        db_column="system_id",
        related_name="performance_records"
    )

    country = models.ForeignKey(
        Country,
        on_delete=models.PROTECT,
        db_column="country_id",
        related_name="performance_records"
    )

    date = models.ForeignKey(
        DateDimension,
        on_delete=models.PROTECT,
        db_column="date_id",
        related_name="performance_records"
    )

    beds_per_1000 = models.FloatField(null=True, blank=True)
    icu_occupancy_pct = models.FloatField(null=True, blank=True)
    ed_4hr_pct = models.FloatField(null=True, blank=True)
    elective_wait_weeks = models.FloatField(null=True, blank=True)
    excess_mortality_per_100k = models.FloatField(null=True, blank=True)
    mortality_per_1000 = models.FloatField(null=True, blank=True)
    readmission_30d_pct = models.FloatField(null=True, blank=True)
    avg_length_of_stay_days = models.FloatField(null=True, blank=True)
    cardiovascular_prevalence_pct = models.FloatField(null=True, blank=True)
    diabetes_prevalence_pct = models.FloatField(null=True, blank=True)
    cancer_incidence_per_100k = models.FloatField(null=True, blank=True)
    respiratory_illness_pct = models.FloatField(null=True, blank=True)
    health_spend_per_capita_usd = models.FloatField(null=True, blank=True)

    class Meta:
        db_table = "performance_records"
        ordering = ["date"]

    def __str__(self):
        return f"{self.system.system_name} - {self.date.year_quarter}"
