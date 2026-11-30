
from django.contrib import admin

from .models import (
    ResourceUsageRecord,
    WasteRecord,
    MedicineInventoryRecord,
)


@admin.register(ResourceUsageRecord)
class ResourceUsageRecordAdmin(admin.ModelAdmin):
    list_display = (
        "system",
        "reporting_year",
        "reporting_quarter",
        "electricity_kwh",
        "diesel_litres",
        "water_m3",
        "data_quality",
    )

    list_filter = (
        "reporting_year",
        "reporting_quarter",
        "data_quality",
    )

    search_fields = ("system__system_name",)


@admin.register(WasteRecord)
class WasteRecordAdmin(admin.ModelAdmin):
    list_display = (
        "system",
        "reporting_year",
        "reporting_quarter",
        "waste_category",
        "generated_kg",
        "recycled_kg",
        "disposed_kg",
    )

    list_filter = (
        "waste_category",
        "reporting_year",
        "reporting_quarter",
        "data_quality",
    )

    search_fields = ("system__system_name",)


@admin.register(MedicineInventoryRecord)
class MedicineInventoryRecordAdmin(admin.ModelAdmin):
    list_display = (
        "system",
        "medicine_name",
        "reporting_year",
        "reporting_quarter",
        "opening_quantity",
        "used_quantity",
        "expired_quantity",
        "closing_quantity",
    )

    list_filter = (
        "reporting_year",
        "reporting_quarter",
        "data_quality",
        "unit_of_measure",
    )

    search_fields = (
        "system__system_name",
        "medicine_name",
        "product_code",
        "batch_number",
    )
