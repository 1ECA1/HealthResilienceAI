
import csv
from io import BytesIO
from decimal import Decimal

from django.http import HttpResponse
from django.utils import timezone

from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    LongTable,
)

from accounts.access import get_accessible_health_systems

from .models import (
    ResourceUsageRecord,
    WasteRecord,
    MedicineInventoryRecord,
)



def get_accessible_systems_for_request(request):
    """
    Authenticated users see only their accessible systems.
    Anonymous visitors can explore all available systems.
    """
    if request.user and request.user.is_authenticated:
        return get_accessible_health_systems(request.user)

    from health_systems.models import HealthSystem
    return HealthSystem.objects.all()


def filtered_records(request, model):
    """
    Return only records belonging to health systems accessible
    to the authenticated user, with optional reporting filters.
    """

    accessible_systems = get_accessible_systems_for_request(request)

    queryset = model.objects.filter(
        system__in=accessible_systems
    ).select_related(
        "system",
        "submitted_by",
    )

    filters = [
        ("system_id", "system_id", 1, None),
        ("year", "reporting_year", 2000, 2100),
        ("quarter", "reporting_quarter", 1, 4),
    ]

    for parameter, field, minimum, maximum in filters:
        raw_value = request.query_params.get(parameter)

        if raw_value in (None, ""):
            continue

        try:
            value = int(raw_value)
        except (TypeError, ValueError):
            raise ValidationError({
                parameter: "Enter a valid whole number."
            })

        if value < minimum or (
            maximum is not None and value > maximum
        ):
            raise ValidationError({
                parameter: "Value is outside the permitted range."
            })

        queryset = queryset.filter(**{field: value})

    return queryset.order_by(
        "-reporting_year",
        "-reporting_quarter",
        "system__system_name",
    )


def csv_safe(value):
    """
    Protect text fields against spreadsheet formula injection.
    """

    if value is None:
        return ""

    text = str(value)

    if text.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + text

    return text


def csv_response(request, model, filename, headers, row_builder):
    queryset = filtered_records(request, model)

    response = HttpResponse(
        content_type="text/csv; charset=utf-8",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="{filename}"'
    )

    # UTF-8 BOM improves compatibility with spreadsheet software.
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(headers)

    for record in queryset.iterator():
        writer.writerow([
            csv_safe(value)
            for value in row_builder(record)
        ])

    return response


@api_view(["GET"])
@permission_classes([AllowAny])
def export_resources_csv(request):
    return csv_response(
        request=request,
        model=ResourceUsageRecord,
        filename="healthresilience_sustainability_resources.csv",
        headers=[
            "Record ID",
            "Health System ID",
            "Health System",
            "Reporting Year",
            "Reporting Quarter",
            "Data Quality",
            "Electricity kWh",
            "Diesel Litres",
            "Water m3",
            "Electricity Cost",
            "Diesel Cost",
            "Water Cost",
            "Currency",
            "Source Reference",
            "Notes",
            "Submitted By",
            "Created At",
        ],
        row_builder=lambda record: [
            record.pk,
            record.system_id,
            record.system.system_name,
            record.reporting_year,
            record.reporting_quarter,
            record.data_quality,
            record.electricity_kwh,
            record.diesel_litres,
            record.water_m3,
            record.electricity_cost,
            record.diesel_cost,
            record.water_cost,
            record.currency_code,
            record.source_reference,
            record.notes,
            record.submitted_by.get_username() if record.submitted_by else "",
            record.created_at.isoformat() if record.created_at else "",
        ],
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def export_waste_csv(request):
    return csv_response(
        request=request,
        model=WasteRecord,
        filename="healthresilience_sustainability_waste.csv",
        headers=[
            "Record ID",
            "Health System ID",
            "Health System",
            "Reporting Year",
            "Reporting Quarter",
            "Data Quality",
            "Waste Category",
            "Generated kg",
            "Recycled kg",
            "Disposed kg",
            "Disposal Method",
            "Source Reference",
            "Notes",
            "Submitted By",
            "Created At",
        ],
        row_builder=lambda record: [
            record.pk,
            record.system_id,
            record.system.system_name,
            record.reporting_year,
            record.reporting_quarter,
            record.data_quality,
            record.waste_category,
            record.generated_kg,
            record.recycled_kg,
            record.disposed_kg,
            record.disposal_method,
            record.source_reference,
            record.notes,
            record.submitted_by.get_username() if record.submitted_by else "",
            record.created_at.isoformat() if record.created_at else "",
        ],
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def export_inventory_csv(request):
    return csv_response(
        request=request,
        model=MedicineInventoryRecord,
        filename="healthresilience_sustainability_inventory.csv",
        headers=[
            "Record ID",
            "Health System ID",
            "Health System",
            "Reporting Year",
            "Reporting Quarter",
            "Data Quality",
            "Medicine Name",
            "Product Code",
            "Batch Number",
            "Unit Of Measure",
            "Opening Quantity",
            "Received Quantity",
            "Used Quantity",
            "Expired Quantity",
            "Closing Quantity",
            "Expected Closing Quantity",
            "Stock Variance",
            "Reorder Level",
            "Unit Cost",
            "Currency",
            "Source Reference",
            "Notes",
            "Submitted By",
            "Created At",
        ],
        row_builder=lambda record: [
            record.pk,
            record.system_id,
            record.system.system_name,
            record.reporting_year,
            record.reporting_quarter,
            record.data_quality,
            record.medicine_name,
            record.product_code,
            record.batch_number,
            record.unit_of_measure,
            record.opening_quantity,
            record.received_quantity,
            record.used_quantity,
            record.expired_quantity,
            record.closing_quantity,
            (
                record.opening_quantity
                + record.received_quantity
                - record.used_quantity
                - record.expired_quantity
            ),
            record.stock_variance,
            record.reorder_level,
            record.unit_cost,
            record.currency_code,
            record.source_reference,
            record.notes,
            record.submitted_by.get_username() if record.submitted_by else "",
            record.created_at.isoformat() if record.created_at else "",
        ],
    )


def decimal_total(records, field):
    return sum(
        (
            getattr(record, field) or Decimal("0")
            for record in records
        ),
        Decimal("0"),
    )


def report_paragraph(value, style):
    from xml.sax.saxutils import escape

    return Paragraph(escape(str(value)), style)


def report_table(data, widths):
    table = LongTable(
        data,
        colWidths=widths,
        repeatRows=1,
    )

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#12315B")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#CBD5E1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            colors.HexColor("#F1F5F9"),
        ]),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))

    return table


@api_view(["GET"])
@permission_classes([AllowAny])
def sustainability_pdf_report(request):
    resources = list(filtered_records(request, ResourceUsageRecord))
    waste = list(filtered_records(request, WasteRecord))
    inventory = list(filtered_records(request, MedicineInventoryRecord))

    system_id = request.query_params.get("system_id")

    resource_systems = {
        record.system_id for record in resources
    }
    waste_systems = {
        record.system_id for record in waste
    }
    inventory_systems = {
        record.system_id for record in inventory
    }

    system_count = len(
        resource_systems | waste_systems | inventory_systems
    )

    resource_fields = [
        "electricity_kwh",
        "diesel_litres",
        "water_m3",
    ]

    resource_totals = {
        field: decimal_total(resources, field)
        for field in resource_fields
    }

    generated = decimal_total(waste, "generated_kg")
    recycled = decimal_total(waste, "recycled_kg")
    disposed = decimal_total(waste, "disposed_kg")

    recycling_rate = (
        recycled / generated * 100
        if generated > 0 else None
    )

    disposal_rate = (
        disposed / generated * 100
        if generated > 0 else None
    )

    low_stock_count = sum(
        1
        for item in inventory
        if item.reorder_level is not None
        and item.closing_quantity <= item.reorder_level
    )

    expired_record_count = sum(
        1 for item in inventory if item.expired_quantity > 0
    )

    discrepancy_count = sum(
        1 for item in inventory if item.stock_variance != 0
    )

    all_records = resources + waste + inventory

    measured_count = sum(
        1 for record in all_records
        if record.data_quality == "measured"
    )

    estimated_count = sum(
        1 for record in all_records
        if record.data_quality == "estimated"
    )

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=22 * mm,
        bottomMargin=20 * mm,
        title="Sustainability and Waste Intelligence Report",
        author="HealthResilience AI",
    )

    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="SustainabilityTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=21,
        leading=26,
        textColor=colors.HexColor("#12315B"),
        alignment=0,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="SustainabilitySection",
        parent=styles["Heading2"],
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#1D4ED8"),
        spaceBefore=12,
        spaceAfter=7,
    ))

    styles.add(ParagraphStyle(
        name="SustainabilityNote",
        parent=styles["Normal"],
        fontSize=8,
        leading=12,
        textColor=colors.HexColor("#64748B"),
    ))

    story = []

    year = request.query_params.get("year") or "All years"
    quarter = request.query_params.get("quarter") or "All quarters"
    selected_system = system_id or "All accessible systems"

    story.append(Paragraph(
        "HEALTHRESILIENCE AI",
        styles["SustainabilityNote"],
    ))

    story.append(Paragraph(
        "Sustainability &amp; Waste Intelligence Report",
        styles["SustainabilityTitle"],
    ))

    story.append(Paragraph(
        f"Generated: {timezone.localtime().strftime('%d %B %Y, %H:%M')}<br/>"
        f"Health system filter: {selected_system}<br/>"
        f"Reporting year: {year}<br/>"
        f"Reporting quarter: {quarter}<br/>"
        f"Health systems represented in records: {system_count}",
        styles["SustainabilityNote"],
    ))

    story.append(Spacer(1, 7 * mm))

    # Resource consumption
    story.append(Paragraph(
        "1. Resource Consumption",
        styles["SustainabilitySection"],
    ))

    resource_data = [
        ["Indicator", "Total", "Unit"],
        ["Records", str(len(resources)), "records"],
        ["Electricity", str(resource_totals["electricity_kwh"]), "kWh"],
        ["Diesel", str(resource_totals["diesel_litres"]), "litres"],
        ["Water", str(resource_totals["water_m3"]), "m3"],
    ]

    story.append(report_table(
        resource_data,
        [75 * mm, 55 * mm, 45 * mm],
    ))

    # Utility costs by currency
    currency_totals = {}

    for record in resources:
        currency = record.currency_code or "Unspecified"

        currency_totals[currency] = (
            currency_totals.get(currency, Decimal("0"))
            + (record.electricity_cost or Decimal("0"))
            + (record.diesel_cost or Decimal("0"))
            + (record.water_cost or Decimal("0"))
        )

    story.append(Paragraph(
        "Utility Expenditure by Currency",
        styles["SustainabilitySection"],
    ))

    cost_data = [["Currency", "Recorded expenditure"]]

    for currency, amount in sorted(currency_totals.items()):
        cost_data.append([currency, str(amount)])

    if len(cost_data) == 1:
        cost_data.append(["No cost records", "N/A"])

    story.append(report_table(
        cost_data,
        [75 * mm, 100 * mm],
    ))

    # Waste performance
    story.append(Paragraph(
        "2. Waste Management",
        styles["SustainabilitySection"],
    ))

    waste_data = [
        ["Indicator", "Value", "Unit"],
        ["Waste records", str(len(waste)), "records"],
        ["Waste generated", str(generated), "kg"],
        ["Waste recycled", str(recycled), "kg"],
        ["Waste disposed", str(disposed), "kg"],
        [
            "Recycling rate",
            f"{recycling_rate:.2f}" if recycling_rate is not None else "N/A",
            "%",
        ],
        [
            "Disposal rate",
            f"{disposal_rate:.2f}" if disposal_rate is not None else "N/A",
            "%",
        ],
    ]

    story.append(report_table(
        waste_data,
        [75 * mm, 55 * mm, 45 * mm],
    ))

    # Medicine inventory
    story.append(Paragraph(
        "3. Medicine Inventory",
        styles["SustainabilitySection"],
    ))

    inventory_data = [
        ["Indicator", "Count"],
        ["Inventory records", str(len(inventory))],
        ["Low-stock records", str(low_stock_count)],
        ["Records with expired quantity", str(expired_record_count)],
        ["Records with stock variance", str(discrepancy_count)],
    ]

    story.append(report_table(
        inventory_data,
        [110 * mm, 45 * mm],
    ))

    story.append(Paragraph(
        "Inventory quantities are not added together because records may use "
        "different units of measure. Stock variance compares recorded closing "
        "quantity with opening quantity plus received quantity minus used and "
        "expired quantities.",
        styles["SustainabilityNote"],
    ))

    # Data quality
    story.append(Paragraph(
        "4. Data Quality",
        styles["SustainabilitySection"],
    ))

    quality_data = [
        ["Classification", "Records"],
        ["Measured", str(measured_count)],
        ["Estimated", str(estimated_count)],
        ["Total", str(len(all_records))],
    ]

    story.append(report_table(
        quality_data,
        [110 * mm, 45 * mm],
    ))

    story.append(Spacer(1, 8 * mm))

    story.append(Paragraph(
        "Methodology and limitations",
        styles["SustainabilitySection"],
    ))

    story.append(Paragraph(
        "This report summarises sustainability records entered into the "
        "HealthResilience AI platform and matching the selected filters. "
        "The platform does not independently verify submitted measurements. "
        "Estimated records are identified separately from measured records. "
        "Totals describe the selected records and should not be interpreted "
        "as verified environmental performance ratings or regulatory "
        "compliance assessments. CSV exports provide the underlying "
        "record-level data for further review.",
        styles["SustainabilityNote"],
    ))

    def page_footer(canvas, doc):
        canvas.saveState()

        page_width, _ = A4

        canvas.setStrokeColor(colors.HexColor("#DBEAFE"))
        canvas.line(18 * mm, 15 * mm, page_width - 18 * mm, 15 * mm)

        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#64748B"))

        canvas.drawString(
            18 * mm,
            10 * mm,
            "HealthResilience AI - Sustainability Intelligence",
        )

        canvas.drawRightString(
            page_width - 18 * mm,
            10 * mm,
            f"Page {doc.page}",
        )

        canvas.restoreState()

    document.build(
        story,
        onFirstPage=page_footer,
        onLaterPages=page_footer,
    )

    buffer.seek(0)

    response = HttpResponse(
        buffer.getvalue(),
        content_type="application/pdf",
    )

    response["Content-Disposition"] = (
        'attachment; filename="healthresilience_sustainability_report.pdf"'
    )

    return response

