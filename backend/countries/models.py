
from django.db import models


class Country(models.Model):
    country_id = models.BigIntegerField(primary_key=True)
    iso3 = models.CharField(max_length=3)
    country_name = models.CharField(max_length=150)
    who_region = models.CharField(max_length=100)
    income_group = models.CharField(max_length=100)
    is_oecd_member = models.BooleanField(default=False)
    is_eu_member = models.BooleanField(default=False)
    healthcare_model = models.CharField(max_length=100)
    population_millions = models.DecimalField(
        max_digits=12,
        decimal_places=4
    )

    class Meta:
        db_table = "countries"
        ordering = ["country_name"]

    def __str__(self):
        return self.country_name
