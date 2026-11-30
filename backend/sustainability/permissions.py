from rest_framework.permissions import BasePermission, SAFE_METHODS


class ReadOnlyPublicWriteAuthenticated(BasePermission):
    """
    Anyone can read.
    Only authenticated users can create, update or delete.
    """

    def has_permission(self, request, view):
        return (
            request.method in SAFE_METHODS
            or bool(
                request.user
                and request.user.is_authenticated
            )
        )
