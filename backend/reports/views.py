
from django.http import HttpResponse, JsonResponse

from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import AllowAny

from accounts.access import get_accessible_health_systems
from health_systems.models import HealthSystem

from .services import generate_report


@api_view(["GET"])
@permission_classes([AllowAny])
def download_report(request, report_type):
    allowed_reports = [
        "executive",
        "capacity",
        "workforce",
        "insights",
        "recovery",
    ]

    if report_type not in allowed_reports:
        return JsonResponse(
            {"error": "Invalid report type."},
            status=400,
        )

    if request.user and request.user.is_authenticated:
        accessible_systems = get_accessible_health_systems(
            request.user
        )
    else:
        accessible_systems = HealthSystem.objects.all()

    try:
        pdf_content = generate_report(
            report_type,
            accessible_systems,
        )

        filename = f"healthresilience_{report_type}_report.pdf"

        response = HttpResponse(
            pdf_content,
            content_type="application/pdf",
        )

        response["Content-Disposition"] = (
            f'attachment; filename="{filename}"'
        )

        return response

    except Exception:
        import logging

        logging.exception("Report generation failed.")

        return JsonResponse(
            {
                "error": (
                    "Unable to generate this report. "
                    "Please check the server logs."
                )
            },
            status=500,
        )
