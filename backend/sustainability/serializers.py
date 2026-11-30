


from calendar import monthrange
from decimal import Decimal

from rest_framework import serializers

from accounts.access import get_accessible_health_systems
from health_systems.models import HealthSystem

from .models import (
    ResourceUsageRecord,
    WasteRecord,
    MedicineInventoryRecord,
    MedicineConsumptionRecord,
)


class BaseSustainabilitySerializer(serializers.ModelSerializer):
    system = serializers.PrimaryKeyRelatedField(
        queryset=HealthSystem.objects.none()
    )

    system_name = serializers.CharField(
        source="system.system_name",
        read_only=True,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        request = self.context.get("request")

        if request and request.user.is_authenticated:
            self.fields["system"].queryset = (
                get_accessible_health_systems(request.user)
            )


class ResourceUsageRecordSerializer(BaseSustainabilitySerializer):

    class Meta:
        model = ResourceUsageRecord
        fields = [
            "id",
            "system",
            "system_name",
            "reporting_year",
            "reporting_quarter",
            "data_quality",
            "source_reference",
            "notes",
            "electricity_kwh",
            "diesel_litres",
            "water_m3",
            "electricity_cost",
            "diesel_cost",
            "water_cost",
            "currency_code",
            "submitted_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "submitted_by",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        instance = self.instance

        resource_fields = [
            "electricity_kwh",
            "diesel_litres",
            "water_m3",
        ]

        values = [
            attrs.get(
                field,
                getattr(instance, field, None) if instance else None,
            )
            for field in resource_fields
        ]

        if all(value is None for value in values):
            raise serializers.ValidationError({
                "resource_usage": (
                    "Provide at least one measurement: electricity, "
                    "diesel or water consumption."
                )
            })

        return attrs


class WasteRecordSerializer(BaseSustainabilitySerializer):

    class Meta:
        model = WasteRecord
        fields = [
            "id",
            "system",
            "system_name",
            "reporting_year",
            "reporting_quarter",
            "data_quality",
            "source_reference",
            "notes",
            "waste_category",
            "generated_kg",
            "recycled_kg",
            "disposed_kg",
            "disposal_method",
            "submitted_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "submitted_by",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        instance = self.instance

        generated = attrs.get(
            "generated_kg",
            getattr(instance, "generated_kg", None) if instance else None,
        )

        recycled = attrs.get(
            "recycled_kg",
            getattr(instance, "recycled_kg", Decimal("0")) if instance else Decimal("0"),
        )

        disposed = attrs.get(
            "disposed_kg",
            getattr(instance, "disposed_kg", Decimal("0")) if instance else Decimal("0"),
        )

        if generated is not None and recycled + disposed > generated:
            raise serializers.ValidationError({
                "waste_balance": (
                    "Recycled and disposed quantities cannot exceed "
                    "the total quantity generated."
                )
            })

        return attrs


class MedicineInventoryRecordSerializer(BaseSustainabilitySerializer):

    stock_variance = serializers.DecimalField(
        max_digits=16,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = MedicineInventoryRecord
        fields = [
            "id",
            "system",
            "system_name",
            "reporting_year",
            "reporting_quarter",
            "data_quality",
            "source_reference",
            "notes",
            "medicine_name",
            "product_code",
            "batch_number",
            "unit_of_measure",
            "opening_quantity",
            "received_quantity",
            "used_quantity",
            "expired_quantity",
            "closing_quantity",
            "reorder_level",
            "unit_cost",
            "batch_number",
            "expiry_date",
            "unit_of_measure",
            "currency_code",
            "stock_variance",
            "submitted_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "stock_variance",
            "submitted_by",
            "created_at",
            "updated_at",
        ]


from calendar import monthrange


class MedicineConsumptionRecordSerializer(BaseSustainabilitySerializer):

    class Meta:
        model = MedicineConsumptionRecord

        fields = [
            "id",
            "system",
            "system_name",
            "medicine_name",
            "product_code",
            "unit_of_measure",
            "reporting_year",
            "reporting_month",
            "quantity_used",
            "stock_on_hand",
            "on_order_quantity",
            "lead_time_days",
            "safety_stock_quantity",
            "stockout_days",
            "data_quality",
            "source_reference",
            "notes",
            "submitted_by",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "submitted_by",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        instance = self.instance

        year = attrs.get(
            "reporting_year",
            getattr(instance, "reporting_year", None) if instance else None,
        )

        month = attrs.get(
            "reporting_month",
            getattr(instance, "reporting_month", None) if instance else None,
        )

        stockout_days = attrs.get(
            "stockout_days",
            getattr(instance, "stockout_days", 0) if instance else 0,
        )

        if year and month:
            days_in_month = monthrange(year, month)[1]

            if stockout_days > days_in_month:
                raise serializers.ValidationError({
                    "stockout_days": (
                        f"Stockout days cannot exceed {days_in_month} "
                        "days for the selected reporting month."
                    )
                })

        return attrs
