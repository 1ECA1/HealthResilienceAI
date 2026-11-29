
from django.conf import settings
from django.db import models
from health_systems.models import HealthSystem


class Organization(models.Model):
    class OrganizationType(models.TextChoices):
        HOSPITAL = "hospital", "Hospital"
        GOVERNMENT = "government", "Government Agency"
        OTHER = "other", "Other"

    name = models.CharField(max_length=200, unique=True)
    organization_type = models.CharField(
        max_length=20,
        choices=OrganizationType.choices,
        default=OrganizationType.HOSPITAL,
    )
    country = models.CharField(max_length=100, blank=True)
    address = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class UserProfile(models.Model):
    class Role(models.TextChoices):
        SUPER_ADMIN = "super_admin", "Super Admin"
        HOSPITAL_ADMIN = "hospital_admin", "Hospital Administrator"
        HOSPITAL_MANAGER = "hospital_manager", "Hospital Manager"
        DATA_ANALYST = "data_analyst", "Data Analyst"
        GOVERNMENT_VIEWER = "government_viewer", "Government Viewer"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    role = models.CharField(
        max_length=30,
        choices=Role.choices,
        default=Role.HOSPITAL_MANAGER,
    )
    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="users",
    )
    phone = models.CharField(max_length=30, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_accounts",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - {self.get_role_display()}"


class OrganizationHealthSystemAccess(models.Model):
    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name="health_system_accesses",
    )
    health_system = models.ForeignKey(
        HealthSystem,
        on_delete=models.PROTECT,
        related_name="organization_accesses",
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="health_system_assignments",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["organization__name", "health_system__system_name"]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "health_system"],
                name="unique_organization_health_system",
            )
        ]

    def __str__(self):
        return (
            f"{self.organization.name} - "
            f"{self.health_system.system_name}"
        )
