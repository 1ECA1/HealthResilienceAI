
from django.db.models import Avg, Count
from rest_framework.decorators import api_view
from rest_framework.response import Response

from countries.models import Country
from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord

from accounts.access import get_accessible_health_systems

from .serializers import CountrySerializer, HealthSystemSerializer


def get_accessible_systems_for_request(request):
    """
    Anonymous visitors can explore all available health systems.

    Authenticated users remain restricted to the health systems
    they are authorized to access.
    """
    if request.user and request.user.is_authenticated:
        return get_accessible_health_systems(request.user)

    return HealthSystem.objects.all()


@api_view(["GET"])
def dashboard_overview(request):
    accessible_systems = get_accessible_systems_for_request(request)

    performance_records = PerformanceRecord.objects.filter(
        system__in=accessible_systems
    )

    workforce_records = WorkforceRecord.objects.filter(
        system__in=accessible_systems
    )

    accessible_country_ids = accessible_systems.values_list(
        "country_id",
        flat=True
    ).distinct()

    performance = performance_records.aggregate(
        avg_icu_occupancy=Avg("icu_occupancy_pct"),
        avg_ed_performance=Avg("ed_4hr_pct"),
        avg_elective_wait=Avg("elective_wait_weeks"),
        avg_length_of_stay=Avg("avg_length_of_stay_days"),
        avg_beds=Avg("beds_per_1000"),
    )

    workforce = workforce_records.aggregate(
        avg_doctors=Avg("doctors_per_1000"),
        avg_nurses=Avg("nurses_per_1000"),
        avg_vacancy=Avg("vacancy_rate_pct"),
        avg_burnout=Avg("burnout_index"),
    )

    return Response({
        "total_countries": Country.objects.filter(
            country_id__in=accessible_country_ids
        ).count(),
        "total_health_systems": accessible_systems.count(),
        "total_performance_records": performance_records.count(),
        "total_workforce_records": workforce_records.count(),
        "performance": performance,
        "workforce": workforce,
    })


@api_view(["GET"])
def countries_list(request):
    accessible_systems = get_accessible_systems_for_request(request)

    country_ids = accessible_systems.values_list(
        "country_id",
        flat=True
    ).distinct()

    countries = Country.objects.filter(
        country_id__in=country_ids
    )

    return Response({
        "count": countries.count(),
        "results": CountrySerializer(countries, many=True).data
    })


@api_view(["GET"])
def health_systems_list(request):
    systems = get_accessible_systems_for_request(request).select_related(
        "country"
    )

    country_id = request.query_params.get("country_id")
    search = request.query_params.get("search")

    if country_id:
        systems = systems.filter(country_id=country_id)

    if search:
        systems = systems.filter(system_name__icontains=search)

    return Response({
        "count": systems.count(),
        "results": HealthSystemSerializer(systems, many=True).data
    })


@api_view(["GET"])
def capacity_analytics(request):
    accessible_systems = get_accessible_systems_for_request(request)

    records = PerformanceRecord.objects.filter(
        system__in=accessible_systems
    ).select_related("date")

    system_id = request.query_params.get("system_id")

    if system_id:
        try:
            system_id = int(system_id)
        except (TypeError, ValueError):
            return Response(
                {"error": "system_id must be a valid integer."},
                status=400
            )

        if not accessible_systems.filter(system_id=system_id).exists():
            return Response(
                {"error": "Health system not found or access denied."},
                status=404
            )

        records = records.filter(system_id=system_id)

    summary = records.aggregate(
        avg_icu_occupancy=Avg("icu_occupancy_pct"),
        avg_beds_per_1000=Avg("beds_per_1000"),
        avg_ed_performance=Avg("ed_4hr_pct"),
        avg_waiting_weeks=Avg("elective_wait_weeks"),
        avg_length_of_stay=Avg("avg_length_of_stay_days"),
    )

    trend = list(
        records.values("date__year_quarter")
        .annotate(
            icu_occupancy=Avg("icu_occupancy_pct"),
            ed_performance=Avg("ed_4hr_pct"),
            elective_wait=Avg("elective_wait_weeks"),
        )
        .order_by("date__year_quarter")
    )

    return Response({
        "summary": summary,
        "quarterly_trend": trend,
    })


@api_view(["GET"])
def recovery_analytics(request):
    accessible_systems = get_accessible_systems_for_request(request)

    records = PerformanceRecord.objects.filter(
        system__in=accessible_systems
    ).select_related("date")

    recovery = list(
        records.values("date__pandemic_phase")
        .annotate(
            avg_icu_occupancy=Avg("icu_occupancy_pct"),
            avg_ed_performance=Avg("ed_4hr_pct"),
            avg_elective_wait=Avg("elective_wait_weeks"),
            avg_length_of_stay=Avg("avg_length_of_stay_days"),
        )
        .order_by("date__pandemic_phase")
    )

    return Response({
        "pandemic_recovery": recovery
    })


@api_view(["GET"])
def comparison_analytics(request):
    accessible_systems = get_accessible_systems_for_request(request)

    system_ids = request.query_params.get("system_ids")

    if system_ids:
        try:
            ids = list(dict.fromkeys(
                int(value.strip())
                for value in system_ids.split(",")
                if value.strip()
            ))
        except ValueError:
            return Response(
                {"error": "system_ids must contain comma-separated integers."},
                status=400
            )

        if len(ids) < 2:
            return Response(
                {"error": "Select at least two healthcare systems to compare."},
                status=400
            )

        if len(ids) > 5:
            return Response(
                {"error": "You can compare a maximum of five systems at a time."},
                status=400
            )

        accessible_ids = set(
            accessible_systems.filter(system_id__in=ids)
            .values_list("system_id", flat=True)
        )

        unauthorized_ids = [
            system_id for system_id in ids
            if system_id not in accessible_ids
        ]

        if unauthorized_ids:
            return Response(
                {
                    "error": (
                        "One or more healthcare systems are unavailable "
                        "or you do not have permission to access them."
                    )
                },
                status=404
            )

    else:
        # Default: top 10 systems within the accessible scope.
        ids = list(
            PerformanceRecord.objects.filter(
                system__in=accessible_systems
            )
            .values("system_id")
            .annotate(occupancy=Avg("icu_occupancy_pct"))
            .order_by("-occupancy")
            .values_list("system_id", flat=True)[:10]
        )

    performance_results = list(
        PerformanceRecord.objects.filter(
            system_id__in=ids,
            system__in=accessible_systems
        )
        .values(
            "system_id",
            "system__system_name",
            "country__country_name",
        )
        .annotate(
            avg_icu_occupancy=Avg("icu_occupancy_pct"),
            avg_ed_performance=Avg("ed_4hr_pct"),
            avg_elective_wait=Avg("elective_wait_weeks"),
            avg_length_of_stay=Avg("avg_length_of_stay_days"),
            avg_beds_per_1000=Avg("beds_per_1000"),
        )
    )

    workforce_results = (
        WorkforceRecord.objects.filter(
            system_id__in=ids,
            system__in=accessible_systems
        )
        .values("system_id")
        .annotate(
            avg_doctors_per_1000=Avg("doctors_per_1000"),
            avg_nurses_per_1000=Avg("nurses_per_1000"),
            avg_vacancy_rate=Avg("vacancy_rate_pct"),
            avg_burnout_index=Avg("burnout_index"),
            avg_international_recruitment=Avg("international_recruit_pct"),
        )
    )

    workforce_by_system = {
        item["system_id"]: item
        for item in workforce_results
    }

    for item in performance_results:
        workforce = workforce_by_system.get(item["system_id"], {})

        item.update({
            "avg_doctors_per_1000": workforce.get("avg_doctors_per_1000"),
            "avg_nurses_per_1000": workforce.get("avg_nurses_per_1000"),
            "avg_vacancy_rate": workforce.get("avg_vacancy_rate"),
            "avg_burnout_index": workforce.get("avg_burnout_index"),
            "avg_international_recruitment": workforce.get(
                "avg_international_recruitment"
            ),
        })

    if system_ids:
        order = {system_id: index for index, system_id in enumerate(ids)}
        performance_results.sort(
            key=lambda item: order.get(item["system_id"], len(ids))
        )
    else:
        performance_results.sort(
            key=lambda item: item["avg_icu_occupancy"] or 0,
            reverse=True
        )

    return Response({
        "count": len(performance_results),
        "comparisons": performance_results,
    })


@api_view(["GET"])
def pandemic_shock_recovery(request):
    accessible_systems = get_accessible_systems_for_request(request)

    phase_rows = (
        PerformanceRecord.objects.filter(system__in=accessible_systems)
        .values(
            "system_id",
            "system__system_name",
            "country__country_name",
            "date__pandemic_phase",
        )
        .annotate(
            record_count=Count("perf_id"),
            avg_icu=Avg("icu_occupancy_pct"),
            avg_ed=Avg("ed_4hr_pct"),
            avg_wait=Avg("elective_wait_weeks"),
            avg_excess_mortality=Avg("excess_mortality_per_100k"),
            avg_length_of_stay=Avg("avg_length_of_stay_days"),
        )
    )

    systems = {}

    for row in phase_rows:
        system_id = row["system_id"]

        if system_id not in systems:
            systems[system_id] = {
                "system_id": system_id,
                "system_name": row["system__system_name"],
                "country": row["country__country_name"],
                "phases": {},
            }

        systems[system_id]["phases"][row["date__pandemic_phase"]] = {
            "record_count": row["record_count"],
            "icu_occupancy": row["avg_icu"],
            "ed_performance": row["avg_ed"],
            "elective_wait": row["avg_wait"],
            "excess_mortality": row["avg_excess_mortality"],
            "length_of_stay": row["avg_length_of_stay"],
        }

    # 1 = higher is better; -1 = lower is better.
    metric_directions = {
        "icu_occupancy": -1,
        "ed_performance": 1,
        "elective_wait": -1,
        "excess_mortality": -1,
        "length_of_stay": -1,
    }

    results = []

    for system in systems.values():
        phases = system["phases"]

        baseline = phases.get("Pre-Pandemic", {})
        acute = phases.get("Acute Pandemic", {})
        recovery = phases.get("Recovery", {})
        post = phases.get("Post-Pandemic", {})

        metric_results = {}

        for metric, direction in metric_directions.items():
            baseline_value = baseline.get(metric)
            acute_value = acute.get(metric)
            recovery_value = recovery.get(metric)
            post_value = post.get(metric)

            status = "Insufficient data"

            acute_change = None
            post_change = None
            worst_value = None
            worst_phase = None
            shock_magnitude = None
            recovery_from_worst = None
            recovery_percentage = None

            pandemic_values = [
                ("Acute Pandemic", acute_value),
                ("Recovery", recovery_value),
            ]

            pandemic_values = [
                (phase, value)
                for phase, value in pandemic_values
                if value is not None
            ]

            if (
                baseline_value is not None
                and post_value is not None
                and pandemic_values
            ):
                acute_change = (
                    round(acute_value - baseline_value, 2)
                    if acute_value is not None else None
                )

                post_change = round(
                    post_value - baseline_value, 2
                )

                worst_phase, worst_value = min(
                    pandemic_values,
                    key=lambda item: item[1] * direction,
                )

                baseline_quality = baseline_value * direction
                worst_quality = worst_value * direction
                post_quality = post_value * direction

                shock_magnitude = round(
                    max(0, baseline_quality - worst_quality), 2
                )

                recovery_from_worst = round(
                    post_quality - worst_quality, 2
                )

                if shock_magnitude > 0:
                    recovery_percentage = round(
                        (
                            (post_quality - worst_quality)
                            / shock_magnitude
                        ) * 100,
                        2,
                    )

                if post_quality >= baseline_quality:
                    status = "At or better than baseline"

                elif (
                    worst_quality < baseline_quality
                    and post_quality > worst_quality
                ):
                    status = "Improving but below baseline"

                else:
                    status = "Still deteriorating or not recovered"

            metric_results[metric] = {
                "baseline": baseline_value,
                "acute_pandemic": acute_value,
                "recovery": recovery_value,
                "post_pandemic": post_value,
                "shock_detected": (
                    shock_magnitude is not None and shock_magnitude > 0
                ),
                "acute_change_from_baseline": acute_change,
                "post_change_from_baseline": post_change,
                "baseline_records": baseline.get("record_count", 0),
                "acute_records": acute.get("record_count", 0),
                "recovery_records": recovery.get("record_count", 0),
                "post_records": post.get("record_count", 0),
                "status": status,
                "worst_pandemic_phase": worst_phase,
                "worst_pandemic_value": worst_value,
                "shock_magnitude": shock_magnitude,
                "recovery_from_worst": recovery_from_worst,
                "recovery_percentage": recovery_percentage,
            }

        results.append({
            "system_id": system["system_id"],
            "system_name": system["system_name"],
            "country": system["country"],
            "metrics": metric_results,
        })

    results.sort(key=lambda item: item["system_name"])

    return Response({
        "total_systems": len(results),
        "pandemic_timeline": {
            "baseline": "Pre-Pandemic",
            "shock": "Acute Pandemic",
            "recovery": "Recovery",
            "final_assessment": "Post-Pandemic",
        },
        "recovery_results": results,
    })
