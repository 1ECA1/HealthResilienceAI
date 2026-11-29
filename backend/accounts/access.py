
from health_systems.models import HealthSystem


def get_accessible_health_systems(user):
    """
    Return the health systems a user is authorized to access.

    Super Admin:
        Access to all health systems.

    Other authenticated users:
        Access only to systems assigned to their active organization.
    """

    if not user or not user.is_authenticated or not user.is_active:
        return HealthSystem.objects.none()

    # Super Admin has global access.
    if user.is_superuser:
        return HealthSystem.objects.all()

    # Other users must have a profile.
    try:
        profile = user.profile
    except Exception:
        return HealthSystem.objects.none()

    organization = profile.organization

    # Users without an active organization have no data access.
    if not organization or not organization.is_active:
        return HealthSystem.objects.none()

    # Return only systems explicitly assigned to their organization.
    return HealthSystem.objects.filter(
        organization_accesses__organization=organization,
        organization_accesses__organization__is_active=True,
    ).distinct()
