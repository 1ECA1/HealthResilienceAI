
from django.urls import path

from .views import (
    LoginView,
    LogoutView,
    UserListCreateView,
    UserDetailView,
    OrganizationListCreateView,
    current_user,
    HealthSystemCatalogView,
    OrganizationHealthSystemAccessView,
    OrganizationHealthSystemAccessDeleteView,
)

urlpatterns = [
    path("login/", LoginView.as_view(), name="account-login"),
    path("logout/", LogoutView.as_view(), name="account-logout"),
    path("me/", current_user, name="current-user"),

    path("users/", UserListCreateView.as_view(), name="user-list-create"),
    path("users/<int:pk>/", UserDetailView.as_view(), name="user-detail"),

    path(
        "organizations/",
        OrganizationListCreateView.as_view(),
        name="organization-list-create",
    ),

    path(
        "health-systems/",
        HealthSystemCatalogView.as_view(),
        name="health-system-catalog",
    ),

    path(
        "organizations/<int:organization_id>/health-systems/",
        OrganizationHealthSystemAccessView.as_view(),
        name="organization-health-system-access",
    ),

    path(
        "health-system-access/<int:pk>/",
        OrganizationHealthSystemAccessDeleteView.as_view(),
        name="health-system-access-delete",
    ),
]
