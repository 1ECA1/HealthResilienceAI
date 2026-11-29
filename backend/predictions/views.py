
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from accounts.access import get_accessible_health_systems
from .services import predict_icu_occupancy


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def predict_icu(request, system_id):
    accessible_systems = get_accessible_health_systems(request.user)

    # Check access before running the prediction model.
    if not accessible_systems.filter(system_id=system_id).exists():
        raise NotFound(
            "Health system not found or access denied."
        )

    result = predict_icu_occupancy(system_id)

    return Response(result)
