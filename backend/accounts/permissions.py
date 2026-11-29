from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    message = "Only a Super Admin can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.is_superuser
        )
