
from rest_framework import serializers

from countries.models import Country
from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord


class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = "__all__"


class HealthSystemSerializer(serializers.ModelSerializer):
    country_name = serializers.CharField(
        source="country.country_name", read_only=True
    )

    class Meta:
        model = HealthSystem
        fields = "__all__"


class PerformanceSerializer(serializers.ModelSerializer):
    system_name = serializers.CharField(
        source="system.system_name", read_only=True
    )
    year_quarter = serializers.CharField(
        source="date.year_quarter", read_only=True
    )

    class Meta:
        model = PerformanceRecord
        fields = "__all__"


class WorkforceSerializer(serializers.ModelSerializer):
    system_name = serializers.CharField(
        source="system.system_name", read_only=True
    )
    year_quarter = serializers.CharField(
        source="date.year_quarter", read_only=True
    )

    class Meta:
        model = WorkforceRecord
        fields = "__all__"
