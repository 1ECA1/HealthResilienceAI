
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models


class SustainabilityBaseRecord(models.Model):
    """
    Shared fields for sustainability records.
    Reporting periods are independent of the historical DateDimension.
    """

    DATA_QUALITY_CHOICES = [
        ("measured", "Measured"),
        ("estimated", "Estimated"),
    ]

    system = models.ForeignKey(
        "health_systems.HealthSystem",
        on_delete=models.PROTECT,
        related_name="%(class)s_records",
    )

    reporting_year = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(2000),
            MaxValueValidator(2100),
        ]
    )

    reporting_quarter = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(4),
        ]
    )

    data_quality = models.CharField(
        max_length=20,
        choices=DATA_QUALITY_CHOICES,
        default="measured",
    )

    source_reference = models.CharField(
        max_length=255,
        blank=True,
    )

    notes = models.TextField(blank=True)

    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="%(class)s_submissions",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True

    @property
    def reporting_period(self):
        return f"{self.reporting_year} Q{self.reporting_quarter}"


class ResourceUsageRecord(SustainabilityBaseRecord):

    electricity_kwh = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    diesel_litres = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    water_m3 = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    electricity_cost = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    diesel_cost = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    water_cost = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    currency_code = models.CharField(
        max_length=3,
        blank=True,
    )

    class Meta:
        db_table = "sustainability_resource_usage"
        ordering = ["-reporting_year", "-reporting_quarter"]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "system",
                    "reporting_year",
                    "reporting_quarter",
                ],
                name="uniq_resource_system_period",
            )
        ]

    def clean(self):
        super().clean()

        if all(
            value is None
            for value in [
                self.electricity_kwh,
                self.diesel_litres,
                self.water_m3,
            ]
        ):
            raise ValidationError(
                "At least one resource consumption measurement is required."
            )

    def __str__(self):
        return (
            f"{self.system.system_name} - "
            f"Resource Usage - {self.reporting_period}"
        )


class WasteRecord(SustainabilityBaseRecord):

    WASTE_CATEGORY_CHOICES = [
        ("infectious", "Infectious Waste"),
        ("sharps", "Sharps"),
        ("pharmaceutical", "Pharmaceutical Waste"),
        ("chemical", "Chemical Waste"),
        ("general", "General Waste"),
        ("recyclable", "Recyclable Waste"),
    ]

    DISPOSAL_METHOD_CHOICES = [
        ("incineration", "Incineration"),
        ("autoclave", "Autoclaving"),
        ("landfill", "Landfill"),
        ("chemical_treatment", "Chemical Treatment"),
        ("other", "Other"),
    ]

    waste_category = models.CharField(
        max_length=30,
        choices=WASTE_CATEGORY_CHOICES,
    )

    generated_kg = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )

    recycled_kg = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    disposed_kg = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    disposal_method = models.CharField(
        max_length=30,
        choices=DISPOSAL_METHOD_CHOICES,
        blank=True,
    )

    class Meta:
        db_table = "sustainability_waste_records"
        ordering = ["-reporting_year", "-reporting_quarter"]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "system",
                    "reporting_year",
                    "reporting_quarter",
                    "waste_category",
                ],
                name="uniq_waste_system_period_category",
            )
        ]

    def clean(self):
        super().clean()

        if (
            self.recycled_kg is not None
            and self.disposed_kg is not None
            and self.generated_kg is not None
            and self.recycled_kg + self.disposed_kg > self.generated_kg
        ):
            raise ValidationError(
                "Recycled and disposed waste cannot exceed generated waste."
            )

    def __str__(self):
        return (
            f"{self.system.system_name} - "
            f"{self.waste_category} - {self.reporting_period}"
        )


class MedicineInventoryRecord(SustainabilityBaseRecord):

    UNIT_CHOICES = [
        ("unit", "Unit"),
        ("tablet", "Tablet"),
        ("capsule", "Capsule"),
        ("vial", "Vial"),
        ("ampoule", "Ampoule"),
        ("bottle", "Bottle"),
        ("pack", "Pack"),
        ("box", "Box"),
        ("litre", "Litre"),
        ("kg", "Kilogram"),
        ("other", "Other"),
    ]

    medicine_name = models.CharField(
        max_length=200,
    )

    product_code = models.CharField(
        max_length=100,
        blank=True,
    )

    batch_number = models.CharField(
        max_length=100,
        blank=True,
    )

    expiry_date = models.DateField(
        null=True,
        blank=True,
    )

    unit_of_measure = models.CharField(
        max_length=20,
        choices=UNIT_CHOICES,
        default="unit",
    )

    opening_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    received_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    used_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    expired_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    closing_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)],
    )

    reorder_level = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    unit_cost = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    currency_code = models.CharField(
        max_length=3,
        blank=True,
    )

    class Meta:
        db_table = "sustainability_medicine_inventory"
        ordering = ["-reporting_year", "-reporting_quarter", "medicine_name"]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "system",
                    "reporting_year",
                    "reporting_quarter",
                    "medicine_name",
                    "batch_number",
                ],
                name="uniq_medicine_system_period_batch",
            )
        ]

    @property
    def stock_variance(self):
        expected_closing = (
            self.opening_quantity
            + self.received_quantity
            - self.used_quantity
            - self.expired_quantity
        )

        return self.closing_quantity - expected_closing

    def __str__(self):
        return (
            f"{self.system.system_name} - "
            f"{self.medicine_name} - {self.reporting_period}"
        )



class MedicineConsumptionRecord(models.Model):

    DATA_QUALITY_CHOICES = [
        ("measured", "Measured"),
        ("estimated", "Estimated"),
    ]

    system = models.ForeignKey(
        "health_systems.HealthSystem",
        on_delete=models.PROTECT,
        related_name="medicine_consumption_records",
    )

    medicine_name = models.CharField(
        max_length=200,
    )

    product_code = models.CharField(
        max_length=100,
        blank=True,
    )

    unit_of_measure = models.CharField(
        max_length=20,
        choices=MedicineInventoryRecord.UNIT_CHOICES,
        default="unit",
    )

    reporting_year = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(2000),
            MaxValueValidator(2100),
        ]
    )

    reporting_month = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(12),
        ]
    )

    quantity_used = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        validators=[MinValueValidator(0)],
    )

    stock_on_hand = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    on_order_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    lead_time_days = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[
            MinValueValidator(1),
            MaxValueValidator(365),
        ],
    )

    safety_stock_quantity = models.DecimalField(
        max_digits=16,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0)],
    )

    stockout_days = models.PositiveSmallIntegerField(
        default=0,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(31),
        ],
    )

    data_quality = models.CharField(
        max_length=20,
        choices=DATA_QUALITY_CHOICES,
        default="measured",
    )

    source_reference = models.CharField(
        max_length=255,
        blank=True,
    )

    notes = models.TextField(blank=True)

    submitted_by = models.ForeignKey(
        "auth.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="medicine_consumption_submissions",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "sustainability_medicine_monthly_consumption"

        ordering = [
            "-reporting_year",
            "-reporting_month",
            "medicine_name",
        ]

        constraints = [
            models.UniqueConstraint(
                fields=[
                    "system",
                    "medicine_name",
                    "product_code",
                    "reporting_year",
                    "reporting_month",
                ],
                name="uniq_monthly_medicine_use",
            )
        ]

    def __str__(self):
        return (
            f"{self.system.system_name} - "
            f"{self.medicine_name} - "
            f"{self.reporting_year}-{self.reporting_month:02d}"
        )
