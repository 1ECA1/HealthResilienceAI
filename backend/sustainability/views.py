
from datetime import date

from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.access import get_accessible_health_systems
from health_systems.models import HealthSystem

from .models import (
    ResourceUsageRecord,
    WasteRecord,
    MedicineInventoryRecord,
    MedicineConsumptionRecord,
)

from .permissions import ReadOnlyPublicWriteAuthenticated

from .serializers import (
    ResourceUsageRecordSerializer,
    WasteRecordSerializer,
    MedicineInventoryRecordSerializer,
    MedicineConsumptionRecordSerializer,
)

from .services.medicine_forecasting import forecast_medicine_stockouts


def get_accessible_systems_for_request(request):
    """
    Anonymous visitors can read all public synthetic health-system data.
    Authenticated users retain their organization-level access restrictions.
    """
    if request.user and request.user.is_authenticated:
        return get_accessible_health_systems(request.user)

    return HealthSystem.objects.all()


class SustainabilityQuerysetMixin:
    permission_classes = [ReadOnlyPublicWriteAuthenticated]

    model = None

    def apply_integer_filter(
        self,
        queryset,
        parameter,
        field,
        minimum,
        maximum=None,
    ):
        raw_value = self.request.query_params.get(parameter)

        if raw_value is None:
            return queryset

        try:
            value = int(raw_value)
        except (TypeError, ValueError):
            raise ValidationError({
                parameter: "Enter a valid whole number."
            })

        if value < minimum:
            raise ValidationError({
                parameter: f"Value must be at least {minimum}."
            })

        if maximum is not None and value > maximum:
            raise ValidationError({
                parameter: f"Value must not exceed {maximum}."
            })

        return queryset.filter(**{field: value})

    def get_queryset(self):
        accessible_systems = get_accessible_systems_for_request(
            self.request
        )

        queryset = self.model.objects.filter(
            system__in=accessible_systems
        ).select_related(
            "system",
            "submitted_by",
        )

        queryset = self.apply_integer_filter(
            queryset,
            "system_id",
            "system_id",
            1,
        )

        queryset = self.apply_integer_filter(
            queryset,
            "year",
            "reporting_year",
            2000,
            2100,
        )

        queryset = self.apply_integer_filter(
            queryset,
            "quarter",
            "reporting_quarter",
            1,
            4,
        )

        return queryset.order_by(
            "-reporting_year",
            "-reporting_quarter",
        )


class SustainabilityListCreateView(
    SustainabilityQuerysetMixin,
    generics.ListCreateAPIView,
):
    def perform_create(self, serializer):
        serializer.save(submitted_by=self.request.user)


class SustainabilityDetailView(
    SustainabilityQuerysetMixin,
    generics.RetrieveUpdateDestroyAPIView,
):
    pass


# Resource usage endpoints

class ResourceUsageListCreateView(SustainabilityListCreateView):
    model = ResourceUsageRecord
    serializer_class = ResourceUsageRecordSerializer


class ResourceUsageDetailView(SustainabilityDetailView):
    model = ResourceUsageRecord
    serializer_class = ResourceUsageRecordSerializer


# Waste management endpoints

class WasteListCreateView(SustainabilityListCreateView):
    model = WasteRecord
    serializer_class = WasteRecordSerializer


class WasteDetailView(SustainabilityDetailView):
    model = WasteRecord
    serializer_class = WasteRecordSerializer


# Medicine inventory endpoints

class MedicineInventoryListCreateView(SustainabilityListCreateView):
    model = MedicineInventoryRecord
    serializer_class = MedicineInventoryRecordSerializer


class MedicineInventoryDetailView(SustainabilityDetailView):
    model = MedicineInventoryRecord
    serializer_class = MedicineInventoryRecordSerializer


# Medicine consumption endpoints

class MedicineConsumptionQuerysetMixin:
    permission_classes = [ReadOnlyPublicWriteAuthenticated]

    def get_queryset(self):
        accessible_systems = get_accessible_systems_for_request(
            self.request
        )

        queryset = MedicineConsumptionRecord.objects.filter(
            system__in=accessible_systems
        ).select_related(
            "system",
            "submitted_by",
        )

        filters = [
            ("system_id", "system_id", 1, None),
            ("year", "reporting_year", 2000, 2100),
            ("month", "reporting_month", 1, 12),
        ]

        for parameter, field, minimum, maximum in filters:
            raw_value = self.request.query_params.get(parameter)

            if raw_value in (None, ""):
                continue

            try:
                value = int(raw_value)
            except (TypeError, ValueError):
                raise ValidationError({
                    parameter: "Enter a valid whole number."
                })

            if value < minimum or (
                maximum is not None and value > maximum
            ):
                raise ValidationError({
                    parameter: "Value is outside the permitted range."
                })

            queryset = queryset.filter(**{field: value})

        return queryset.order_by(
            "-reporting_year",
            "-reporting_month",
            "medicine_name",
        )


class MedicineConsumptionListCreateView(
    MedicineConsumptionQuerysetMixin,
    generics.ListCreateAPIView,
):
    serializer_class = MedicineConsumptionRecordSerializer

    def perform_create(self, serializer):
        serializer.save(submitted_by=self.request.user)


class MedicineConsumptionDetailView(
    MedicineConsumptionQuerysetMixin,
    generics.RetrieveUpdateDestroyAPIView,
):
    serializer_class = MedicineConsumptionRecordSerializer


# Medicine stockout forecasting

class MedicineStockoutForecastView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        accessible_systems = get_accessible_systems_for_request(
            request
        )

        # Optional health-system filter.
        system_id = request.query_params.get("system_id")

        if system_id:
            try:
                system_id = int(system_id)
            except (TypeError, ValueError):
                raise ValidationError({
                    "system_id": "Enter a valid whole number."
                })

            accessible_systems = accessible_systems.filter(
                system_id=system_id
            )

        # Optional forecast-month filter: YYYY-MM.
        month_value = request.query_params.get("month")
        forecast_month = None

        if month_value:
            try:
                if len(month_value) != 7 or month_value[4] != "-":
                    raise ValueError

                forecast_month = date.fromisoformat(
                    f"{month_value}-01"
                )
            except ValueError:
                raise ValidationError({
                    "month": "Use YYYY-MM format, for example 2026-12."
                })

        results = forecast_medicine_stockouts(
            accessible_systems=accessible_systems,
            forecast_month=forecast_month,
        )

        return Response({
            "forecast_month": (
                results[0]["forecast_month"]
                if results
                else (
                    forecast_month.strftime("%Y-%m")
                    if forecast_month
                    else None
                )
            ),
            "total_medicines": len(results),
            "forecast_available": sum(
                item["forecast_status"] == "forecast_available"
                for item in results
            ),
            "insufficient_history": sum(
                item["forecast_status"] == "insufficient_history"
                for item in results
            ),
            "high_risk": sum(
                item["risk_level"] == "high"
                for item in results
            ),
            "medium_risk": sum(
                item["risk_level"] == "medium"
                for item in results
            ),
            "low_risk": sum(
                item["risk_level"] == "low"
                for item in results
            ),
            "results": results,
        })
