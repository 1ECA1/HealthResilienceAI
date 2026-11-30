from django.urls import path

from . import views
from .insights import insights_overview
from .policy_simulation import policy_simulation

urlpatterns = [
    path("dashboard/overview/", views.dashboard_overview),
    path("countries/", views.countries_list),
    path("health-systems/", views.health_systems_list),
    path("analytics/capacity/", views.capacity_analytics),
    path("analytics/recovery/", views.recovery_analytics),
    path("analytics/comparison/", views.comparison_analytics),
    path("analytics/insights/", insights_overview),
    path("analytics/shock-recovery/", views.pandemic_shock_recovery),
    path("analytics/policy-simulation/", policy_simulation),
]