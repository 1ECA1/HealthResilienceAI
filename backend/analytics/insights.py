
from django.db.models import Avg
from rest_framework.decorators import api_view
from rest_framework.response import Response
from health_systems.models import HealthSystem

from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord
from health_systems.models import HealthSystem

from accounts.access import get_accessible_health_systems


def get_accessible_systems_for_request(request):
    if request.user and request.user.is_authenticated:
        return get_accessible_health_systems(request.user)

    return HealthSystem.objects.all()




# These are illustrative planning bands for this hackathon MVP.
# They are not official clinical or regulatory standards.
RULES = [
    {
        "field": "avg_icu_occupancy",
        "category": "Capacity",
        "metric": "ICU occupancy",
        "unit": "%",
        "high": 85,
        "monitor": 75,
        "direction": "high",
        "high_title": "High ICU occupancy",
        "monitor_title": "Elevated ICU occupancy",
        "high_recommendation": (
            "Review ICU bed availability, staffing coverage, patient flow "
            "and escalation arrangements."
        ),
        "monitor_recommendation": (
            "Monitor occupancy trends and review available ICU capacity "
            "and staffing plans."
        ),
    },
    {
        "field": "avg_ed_performance",
        "category": "Service performance",
        "metric": "Emergency department 4-hour performance",
        "unit": "%",
        "high": 60,
        "monitor": 70,
        "direction": "low",
        "high_title": "Low emergency department performance",
        "monitor_title": "Emergency department performance needs monitoring",
        "high_recommendation": (
            "Investigate emergency department delays, patient-flow "
            "bottlenecks and discharge coordination."
        ),
        "monitor_recommendation": (
            "Monitor emergency department waiting-time performance "
            "and identify recurring service delays."
        ),
    },
    {
        "field": "avg_elective_wait",
        "category": "Service performance",
        "metric": "Elective waiting time",
        "unit": "weeks",
        "high": 16,
        "monitor": 12,
        "direction": "high",
        "high_title": "Long elective waiting times",
        "monitor_title": "Elective waiting times need monitoring",
        "high_recommendation": (
            "Review waiting-list management, scheduling capacity "
            "and opportunities to improve elective service throughput."
        ),
        "monitor_recommendation": (
            "Track waiting-list trends and review elective service capacity."
        ),
    },
    {
        "field": "avg_beds_per_1000",
        "category": "Capacity",
        "metric": "Hospital beds per 1,000 people",
        "unit": "beds per 1,000",
        "high": 2,
        "monitor": 3,
        "direction": "low",
        "high_title": "Low bed availability indicator",
        "monitor_title": "Bed availability needs monitoring",
        "high_recommendation": (
            "Review bed capacity, occupancy patterns and options "
            "for improving the use of existing beds."
        ),
        "monitor_recommendation": (
            "Monitor bed availability alongside demand and patient-flow trends."
        ),
    },
    {
        "field": "avg_vacancy_rate",
        "category": "Workforce",
        "metric": "Staff vacancy rate",
        "unit": "%",
        "high": 12,
        "monitor": 8,
        "direction": "high",
        "high_title": "High workforce vacancy rate",
        "monitor_title": "Workforce vacancies need monitoring",
        "high_recommendation": (
            "Review staffing gaps, recruitment priorities and workforce "
            "deployment across the health system."
        ),
        "monitor_recommendation": (
            "Monitor vacancy trends and review staffing requirements."
        ),
    },
    {
        "field": "avg_burnout_index",
        "category": "Workforce",
        "metric": "Workforce burnout index",
        "unit": "index",
        "high": 75,
        "monitor": 65,
        "direction": "high",
        "high_title": "Elevated workforce burnout indicator",
        "monitor_title": "Workforce burnout needs monitoring",
        "high_recommendation": (
            "Review workload distribution, staff support and workforce "
            "wellbeing measures."
        ),
        "monitor_recommendation": (
            "Monitor workforce wellbeing and assess workload distribution."
        ),
    },
    {
        "field": "avg_length_of_stay",
        "category": "Service performance",
        "metric": "Average length of stay",
        "unit": "days",
        "high": 9,
        "monitor": 8,
        "direction": "high",
        "high_title": "Long average hospital stay",
        "monitor_title": "Length of stay needs monitoring",
        "high_recommendation": (
            "Review discharge coordination, care pathways and possible "
            "patient-flow bottlenecks."
        ),
        "monitor_recommendation": (
            "Monitor length-of-stay patterns and review discharge processes."
        ),
    },
]



def is_flagged(value, rule):
    if value is None:
        return None

    if rule["direction"] == "high":
        if value >= rule["high"]:
            return "high"
        if value >= rule["monitor"]:
            return "monitor"
    else:
        if value < rule["high"]:
            return "high"
        if value < rule["monitor"]:
            return "monitor"

    return None


@api_view(["GET"])
def insights_overview(request):
    accessible_systems = get_accessible_systems_for_request(request)

    # Aggregate performance only for authorized systems.
    performance_results = list(
        PerformanceRecord.objects
        .filter(system__in=accessible_systems)
        .values(
            "system_id",
            "system__system_name",
            "country__country_name",
        )
        .annotate(
            avg_icu_occupancy=Avg("icu_occupancy_pct"),
            avg_ed_performance=Avg("ed_4hr_pct"),
            avg_elective_wait=Avg("elective_wait_weeks"),
            avg_beds_per_1000=Avg("beds_per_1000"),
            avg_length_of_stay=Avg("avg_length_of_stay_days"),
        )
    )

    # Aggregate workforce only for authorized systems.
    workforce_results = WorkforceRecord.objects.filter(
        system__in=accessible_systems
    ).values("system_id").annotate(
        avg_vacancy_rate=Avg("vacancy_rate_pct"),
        avg_burnout_index=Avg("burnout_index"),
        avg_doctors_per_1000=Avg("doctors_per_1000"),
        avg_nurses_per_1000=Avg("nurses_per_1000"),
    )

    workforce_by_system = {
        item["system_id"]: item
        for item in workforce_results
    }

    findings = []
    systems_with_high_priority = set()
    systems_with_monitoring = set()

    for system in performance_results:
        workforce = workforce_by_system.get(system["system_id"], {})

        metrics = {**system, **workforce}

        for rule in RULES:
            value = metrics.get(rule["field"])
            priority = is_flagged(value, rule)

            if priority is None:
                continue

            if priority == "high":
                systems_with_high_priority.add(system["system_id"])
                title = rule["high_title"]
                recommendation = rule["high_recommendation"]
            else:
                systems_with_monitoring.add(system["system_id"])
                title = rule["monitor_title"]
                recommendation = rule["monitor_recommendation"]

            findings.append({
                "system_id": system["system_id"],
                "system_name": system["system__system_name"],
                "country": system["country__country_name"],
                "category": rule["category"],
                "metric": rule["metric"],
                "value": round(float(value), 2),
                "unit": rule["unit"],
                "priority": priority,
                "title": title,
                "recommendation": recommendation,
            })

    priority_order = {"high": 0, "monitor": 1}

    findings.sort(
        key=lambda item: (
            priority_order[item["priority"]],
            item["system_name"],
            item["metric"],
        )
    )

    return Response({
        "summary": {
            "systems_analyzed": len(performance_results),
            "total_findings": len(findings),
            "high_priority_findings": sum(
                1 for item in findings if item["priority"] == "high"
            ),
            "monitoring_findings": sum(
                1 for item in findings if item["priority"] == "monitor"
            ),
            "systems_with_high_priority": len(systems_with_high_priority),
            "systems_requiring_monitoring": len(systems_with_monitoring),
        },
        "methodology": {
            "approach": "Rule-based analytical insights",
            "data_scope": (
                "Historical averages across available synthetic records "
                "for each authorized healthcare system."
            ),
            "threshold_note": (
                "Illustrative planning bands for the hackathon MVP. "
                "They are not official clinical or regulatory standards."
            ),
        },
        "insights": findings[:50],
    })
