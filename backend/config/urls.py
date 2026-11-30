
from django.contrib import admin
from django.urls import path, include


urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/accounts/", include("accounts.urls")),
    path("api/", include("analytics.urls")),
    path("api/predictions/", include("predictions.urls")),
    path("api/reports/", include("reports.urls")),
    path("api/data-imports/", include("data_imports.urls")),

    path(
        "api/sustainability/",
        include("sustainability.urls"),
    ),
]
