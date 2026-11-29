
from django.db import models


class DateDimension(models.Model):
    date_id = models.BigIntegerField(primary_key=True)
    quarter_start_date = models.DateField()
    quarter_end_date = models.DateField()
    year = models.IntegerField()
    quarter = models.IntegerField()
    year_quarter = models.CharField(max_length=10)
    uk_fiscal_year = models.CharField(max_length=20)
    pandemic_phase = models.CharField(max_length=50)
    is_acute_pandemic = models.BooleanField(default=False)

    class Meta:
        db_table = "date_dimension"
        ordering = ["quarter_start_date"]

    def __str__(self):
        return self.year_quarter
