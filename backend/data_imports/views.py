from rest_framework import status
from rest_framework.decorators import (
    api_view,
    parser_classes,
    permission_classes,
)
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from accounts.permissions import IsSuperAdmin
from .services import preview_dataset, import_dataset


@api_view(["POST"])
@permission_classes([IsSuperAdmin])
@parser_classes([MultiPartParser, FormParser])
def preview_upload(request):
    uploaded_file = request.FILES.get("file")
    dataset_type = request.data.get("dataset_type")

    if not uploaded_file:
        return Response(
            {"error": "Please select a CSV file."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not dataset_type:
        return Response(
            {"error": "Please select a dataset type."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not uploaded_file.name.lower().endswith(".csv"):
        return Response(
            {"error": "Only CSV files are supported."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = preview_dataset(uploaded_file, dataset_type)
        return Response(result, status=status.HTTP_200_OK)

    except ValueError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )


@api_view(["POST"])
@permission_classes([IsSuperAdmin])
@parser_classes([MultiPartParser, FormParser])
def confirm_import(request):
    uploaded_file = request.FILES.get("file")
    dataset_type = request.data.get("dataset_type")
    mode = request.data.get("mode")

    if not uploaded_file:
        return Response(
            {"error": "Please upload the CSV file again."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not dataset_type:
        return Response(
            {"error": "Please select a dataset type."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not mode:
        return Response(
            {"error": "Please select an import mode."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not uploaded_file.name.lower().endswith(".csv"):
        return Response(
            {"error": "Only CSV files are supported."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = import_dataset(
            uploaded_file,
            dataset_type,
            mode,
        )

        if not result["success"]:
            return Response(
                result,
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_200_OK)

    except ValueError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )
