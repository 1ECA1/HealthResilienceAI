from django.contrib.auth import authenticate, get_user_model
from rest_framework import generics, status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Organization
from .permissions import IsSuperAdmin
from .serializers import (
    LoginSerializer,
    OrganizationSerializer,
    UserManagementSerializer,
)

from django.shortcuts import get_object_or_404

from health_systems.models import HealthSystem

from .models import Organization, OrganizationHealthSystemAccess

from .serializers import OrganizationHealthSystemAccessSerializer

User = get_user_model()


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            request,
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )

        if user is None:
            return Response(
                {"error": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {"error": "This account has been deactivated."},
                status=status.HTTP_403_FORBIDDEN,
            )

        token, created = Token.objects.get_or_create(user=user)

        profile = getattr(user, "profile", None)

        return Response({
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "role": (
                    profile.role if profile
                    else "super_admin" if user.is_superuser
                    else None
                ),
                "organization": (
                    profile.organization_id if profile else None
                ),
                "is_superuser": user.is_superuser,
            },
        })


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        request.user.auth_token.delete()

        return Response(
            {"message": "Logged out successfully."},
            status=status.HTTP_200_OK,
        )


class UserListCreateView(generics.ListCreateAPIView):
    serializer_class = UserManagementSerializer
    permission_classes = [IsSuperAdmin]

    def get_queryset(self):
        return User.objects.select_related(
            "profile",
            "profile__organization",
        ).order_by("-date_joined")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserManagementSerializer
    permission_classes = [IsSuperAdmin]

    queryset = User.objects.select_related(
        "profile",
        "profile__organization",
    )

    def update(self, request, *args, **kwargs):
        user = self.get_object()

        if user == request.user:
            return Response(
                {
                    "error": (
                        "You cannot modify your own account "
                        "through User Management."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        partial = kwargs.pop("partial", False)

        serializer = self.get_serializer(
            user,
            data=request.data,
            partial=partial,
        )

        serializer.is_valid(raise_exception=True)

        updated_user = serializer.save()

        if "is_active" in request.data:
            is_active = request.data["is_active"]

            if not isinstance(is_active, bool):
                return Response(
                    {"error": "is_active must be true or false."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            updated_user.is_active = is_active
            updated_user.save(update_fields=["is_active"])

        return Response(serializer.data)

class OrganizationListCreateView(generics.ListCreateAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [IsSuperAdmin]
    queryset = Organization.objects.all()


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def current_user(request):
    user = request.user
    profile = getattr(user, "profile", None)

    return Response({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "role": (
            profile.role if profile
            else "super_admin" if user.is_superuser
            else None
        ),
        "organization": (
            profile.organization_id if profile else None
        ),
        "is_superuser": user.is_superuser,
    })


class HealthSystemCatalogView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        health_systems = HealthSystem.objects.select_related(
            "country"
        ).all()

        data = [
            {
                "system_id": system.system_id,
                "system_name": system.system_name,
                "system_code": system.system_code,
                "area_type": system.area_type,
                "country_id": system.country_id,
                "country_name": system.country.country_name,
            }
            for system in health_systems
        ]

        return Response(data)


class OrganizationHealthSystemAccessView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request, organization_id):
        organization = get_object_or_404(
            Organization,
            pk=organization_id,
        )

        assignments = OrganizationHealthSystemAccess.objects.filter(
            organization=organization
        ).select_related(
            "organization",
            "health_system",
            "health_system__country",
            "assigned_by",
        )

        serializer = OrganizationHealthSystemAccessSerializer(
            assignments,
            many=True,
        )

        return Response(serializer.data)

    def post(self, request, organization_id):
        organization = get_object_or_404(
            Organization,
            pk=organization_id,
            is_active=True,
        )

        health_system_id = request.data.get("health_system")

        if health_system_id is None:
            return Response(
                {"error": "health_system is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        health_system = get_object_or_404(
            HealthSystem,
            pk=health_system_id,
        )

        existing = OrganizationHealthSystemAccess.objects.filter(
            organization=organization,
            health_system=health_system,
        ).exists()

        if existing:
            return Response(
                {"error": "This health system is already assigned."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        assignment = OrganizationHealthSystemAccess.objects.create(
            organization=organization,
            health_system=health_system,
            assigned_by=request.user,
        )

        serializer = OrganizationHealthSystemAccessSerializer(
            assignment
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


class OrganizationHealthSystemAccessDeleteView(APIView):
    permission_classes = [IsSuperAdmin]

    def delete(self, request, pk):
        assignment = get_object_or_404(
            OrganizationHealthSystemAccess,
            pk=pk,
        )

        assignment.delete()

        return Response(
            {"message": "Health system assignment removed successfully."},
            status=status.HTTP_200_OK,
        )