
from django.db import models
from countries.models import Country


class HealthSystem(models.Model):
    system_id = models.BigIntegerField(primary_key=True)
    country = models.ForeignKey(
        Country,
        on_delete=models.PROTECT,
        db_column="country_id",
        related_name="health_systems"
    )
    system_code = models.CharField(max_length=50)
    system_name = models.CharField(max_length=200)
    area_type = models.CharField(max_length=100)
    population_thousands = models.DecimalField(
        max_digits=14,
        decimal_places=4
    )
    hospitals_count = models.IntegerField()

    class Meta:
        db_table = "health_systems"
        ordering = ["system_name"]

    def __str__(self):
        return self.system_name
