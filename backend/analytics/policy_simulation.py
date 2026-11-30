
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord

from accounts.access import get_accessible_health_systems


def get_percentage(data, field, maximum=100):
    value = data.get(field, 0)

    if isinstance(value, bool):
        raise ValueError(f"{field} must be a number.")

    try:
        value = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} must be a valid number.")

    if not 0 <= value <= maximum:
        raise ValueError(
            f"{field} must be between 0 and {maximum}."
        )

    return value


def adjusted_value(value, increase_pct):
    if value is None:
        return None

    return round(value * (1 + increase_pct / 100), 2)


@api_view(["POST"])
@permission_classes([AllowAny])
def policy_simulation(request):
    if request.user and request.user.is_authenticated:
        accessible_systems = get_accessible_health_systems(
            request.user
        )
    else:
        accessible_systems = HealthSystem.objects.all()

    try:
        system_id = int(request.data.get("system_id"))
    except (TypeError, ValueError):
        return Response(
            {"error": "A valid system_id is required."},
            status=400
        )

    system = accessible_systems.filter(
        system_id=system_id
    ).select_related("country").first()

    if not system:
        return Response(
            {"error": "Health system not found or access denied."},
            status=404
        )

    try:
        bed_increase = get_percentage(
            request.data, "bed_increase_pct"
        )
        doctor_increase = get_percentage(
            request.data, "doctor_increase_pct"
        )
        nurse_increase = get_percentage(
            request.data, "nurse_increase_pct"
        )
        icu_capacity_increase = get_percentage(
            request.data, "icu_capacity_increase_pct"
        )
        ed_improvement = get_percentage(
            request.data, "ed_improvement_pp"
        )
        waiting_reduction = get_percentage(
            request.data, "waiting_reduction_pct"
        )

    except ValueError as error:
        return Response({"error": str(error)}, status=400)

    performance = (
        PerformanceRecord.objects.filter(system=system)
        .select_related("date")
        .order_by("-date__quarter_start_date")
        .first()
    )

    workforce = (
        WorkforceRecord.objects.filter(system=system)
        .select_related("date")
        .order_by("-survey_year", "-date__quarter_start_date")
        .first()
    )

    if not performance:
        return Response(
            {"error": "No performance data is available for this system."},
            status=404
        )

    baseline = {
        "beds_per_1000": performance.beds_per_1000,
        "icu_occupancy_pct": performance.icu_occupancy_pct,
        "ed_4hr_pct": performance.ed_4hr_pct,
        "elective_wait_weeks": performance.elective_wait_weeks,
        "doctors_per_1000": (
            workforce.doctors_per_1000 if workforce else None
        ),
        "nurses_per_1000": (
            workforce.nurses_per_1000 if workforce else None
        ),
        "vacancy_rate_pct": (
            workforce.vacancy_rate_pct if workforce else None
        ),
        "burnout_index": (
            workforce.burnout_index if workforce else None
        ),
    }

    # Scenario calculations.
    # These are transparent assumptions, not causal predictions.

    scenario = {
        "beds_per_1000": adjusted_value(
            performance.beds_per_1000,
            bed_increase
        ),
        "icu_occupancy_pct": (
            round(
                performance.icu_occupancy_pct
                / (1 + icu_capacity_increase / 100),
                2
            )
            if performance.icu_occupancy_pct is not None
            else None
        ),
        "ed_4hr_pct": (
            round(
                min(100, performance.ed_4hr_pct + ed_improvement),
                2
            )
            if performance.ed_4hr_pct is not None
            else None
        ),
        "elective_wait_weeks": (
            round(
                performance.elective_wait_weeks
                * (1 - waiting_reduction / 100),
                2
            )
            if performance.elective_wait_weeks is not None
            else None
        ),
        "doctors_per_1000": (
            adjusted_value(workforce.doctors_per_1000, doctor_increase)
            if workforce else None
        ),
        "nurses_per_1000": (
            adjusted_value(workforce.nurses_per_1000, nurse_increase)
            if workforce else None
        ),
        "vacancy_rate_pct": (
            workforce.vacancy_rate_pct if workforce else None
        ),
        "burnout_index": (
            workforce.burnout_index if workforce else None
        ),
    }

    return Response({
        "system": {
            "system_id": system.system_id,
            "system_name": system.system_name,
            "country": system.country.country_name,
            "population_thousands": system.population_thousands,
            "hospitals_count": system.hospitals_count,
        },
        "baseline_period": {
            "performance_quarter": performance.date.year_quarter,
            "workforce_year": (
                workforce.survey_year if workforce else None
            ),
        },
        "baseline": baseline,
        "scenario": scenario,
        "policy_inputs": {
            "bed_increase_pct": bed_increase,
            "doctor_increase_pct": doctor_increase,
            "nurse_increase_pct": nurse_increase,
            "icu_capacity_increase_pct": icu_capacity_increase,
            "ed_improvement_pp": ed_improvement,
            "waiting_reduction_pct": waiting_reduction,
        },
        "methodology": {
            "type": "Deterministic scenario calculation",
            "disclaimer": (
                "Scenario estimates are based on user-defined assumptions. "
                "They are not guaranteed outcomes, causal estimates, "
                "or predictions from the machine learning model."
            ),
        },
    })
