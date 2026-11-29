from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from .models import (
    Organization,
    UserProfile,
    OrganizationHealthSystemAccess,
)

from .models import Organization, UserProfile

User = get_user_model()


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "organization_type",
            "country",
            "address",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class UserManagementSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(
        choices=UserProfile.Role.choices,
        write_only=True,
        required=False,
    )

    organization = serializers.PrimaryKeyRelatedField(
        queryset=Organization.objects.filter(is_active=True),
        required=False,
        allow_null=True,
    )

    phone = serializers.CharField(required=False, allow_blank=True)

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False,
        required=False,
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "password",
            "is_active",
            "role",
            "organization",
            "phone",
        ]
        read_only_fields = ["id", "is_active"]

    def validate(self, attrs):
        instance = getattr(self, "instance", None)

        if instance:
            profile = getattr(instance, "profile", None)

            current_role = (
                profile.role if profile
                else UserProfile.Role.SUPER_ADMIN
                if instance.is_superuser
                else None
            )

            role = attrs.get("role", current_role)

            current_organization = (
                profile.organization if profile else None
            )

            organization = attrs.get(
                "organization",
                current_organization,
            )
        else:
            role = attrs.get("role")
            organization = attrs.get("organization")

            if not attrs.get("password"):
                raise serializers.ValidationError({
                    "password": "A password is required when creating an account."
                })

        if (
            role != UserProfile.Role.SUPER_ADMIN
            and not organization
        ):
            raise serializers.ValidationError({
                "organization": "An organization is required for this role."
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        role = validated_data.pop("role")
        organization = validated_data.pop("organization", None)
        phone = validated_data.pop("phone", "")
        password = validated_data.pop("password")

        is_super_admin = role == UserProfile.Role.SUPER_ADMIN

        user = User.objects.create_user(
            password=password,
            is_staff=is_super_admin,
            is_superuser=is_super_admin,
            **validated_data,
        )

        UserProfile.objects.create(
            user=user,
            role=role,
            organization=organization,
            phone=phone,
            created_by=self.context["request"].user,
        )

        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        role = validated_data.pop("role", None)
        organization = validated_data.pop("organization", None)
        phone = validated_data.pop("phone", None)
        password = validated_data.pop("password", None)

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if password:
            instance.set_password(password)

        if role is not None:
            is_super_admin = role == UserProfile.Role.SUPER_ADMIN
            instance.is_staff = is_super_admin
            instance.is_superuser = is_super_admin

        instance.save()

        profile, _ = UserProfile.objects.get_or_create(
            user=instance,
            defaults={
                "role": role or (
                    UserProfile.Role.SUPER_ADMIN
                    if instance.is_superuser
                    else UserProfile.Role.HOSPITAL_MANAGER
                ),
            },
        )

        if role is not None:
            profile.role = role

        if "organization" in self.initial_data:
            profile.organization = organization

        if phone is not None:
            profile.phone = phone

        profile.save()

        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)

        try:
            profile = instance.profile
            data["role"] = profile.role
            data["phone"] = profile.phone
            data["organization"] = profile.organization_id
            data["organization_name"] = (
                profile.organization.name
                if profile.organization else None
            )
        except UserProfile.DoesNotExist:
            data["role"] = (
                UserProfile.Role.SUPER_ADMIN
                if instance.is_superuser
                else None
            )
            data["phone"] = ""
            data["organization"] = None
            data["organization_name"] = None

        data.pop("password", None)
        return data


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )


class OrganizationHealthSystemAccessSerializer(serializers.ModelSerializer):
    health_system_name = serializers.CharField(
        source="health_system.system_name",
        read_only=True,
    )

    system_code = serializers.CharField(
        source="health_system.system_code",
        read_only=True,
    )

    country_name = serializers.CharField(
        source="health_system.country.country_name",
        read_only=True,
    )

    assigned_by_username = serializers.CharField(
        source="assigned_by.username",
        read_only=True,
        allow_null=True,
    )

    class Meta:
        model = OrganizationHealthSystemAccess
        fields = [
            "id",
            "organization",
            "health_system",
            "health_system_name",
            "system_code",
            "country_name",
            "assigned_by",
            "assigned_by_username",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "organization",
            "health_system_name",
            "system_code",
            "country_name",
            "assigned_by",
            "assigned_by_username",
            "created_at",
        ]