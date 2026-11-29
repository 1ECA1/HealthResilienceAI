
from io import BytesIO
from datetime import datetime
from xml.sax.saxutils import escape

from django.db.models import Avg, Count, Min, Max

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    LongTable,
)

from countries.models import Country
from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord
from analytics.insights import RULES, is_flagged


BRAND = "HEALTHRESILIENCE AI"

DISCLAIMER = (
    "This report uses synthetic historical hackathon data. "
    "Its findings are intended for demonstration and analytical planning "
    "only. They are not verified real-world statistics, clinical advice, "
    "or official regulatory assessments."
)


def safe(value):
    if value is None:
        return "N/A"
    return escape(str(value))


def average(queryset, field):
    result = queryset.aggregate(value=Avg(field))["value"]
    return round(float(result), 2) if result is not None else None


def build_styles():
    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="ReportTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=22,
        leading=27,
        textColor=colors.HexColor("#12315B"),
        alignment=TA_LEFT,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="ReportSubtitle",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#64748B"),
        spaceAfter=15,
    ))

    styles.add(ParagraphStyle(
        name="SectionHeading",
        parent=styles["Heading2"],
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1D4ED8"),
        spaceBefore=14,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="SmallNote",
        parent=styles["Normal"],
        fontSize=8,
        leading=12,
        textColor=colors.HexColor("#64748B"),
    ))

    styles.add(ParagraphStyle(
        name="TableText",
        parent=styles["Normal"],
        fontSize=8,
        leading=11,
    ))

    return styles


def make_table(data, widths=None):
    table = Table(data, colWidths=widths, repeatRows=1)

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#12315B")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("LEADING", (0, 0), (-1, -1), 11),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#CBD5E1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            colors.HexColor("#F1F5F9"),
        ]),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))

    return table


def report_header_footer(canvas, document):
    canvas.saveState()

    width, height = A4

    canvas.setStrokeColor(colors.HexColor("#DBEAFE"))
    canvas.line(18 * mm, height - 17 * mm, width - 18 * mm, height - 17 * mm)

    canvas.setFont("Helvetica-Bold", 8)
    canvas.setFillColor(colors.HexColor("#1D4ED8"))
    canvas.drawString(18 * mm, height - 13 * mm, BRAND)

    canvas.setStrokeColor(colors.HexColor("#DBEAFE"))
    canvas.line(18 * mm, 15 * mm, width - 18 * mm, 15 * mm)

    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748B"))
    canvas.drawString(18 * mm, 10 * mm, "Healthcare Capacity & Resource Intelligence")

    canvas.drawRightString(
        width - 18 * mm,
        10 * mm,
        f"Page {document.page}",
    )

    canvas.restoreState()



def get_period(accessible_systems):
    records = PerformanceRecord.objects.filter(
        system__in=accessible_systems
    )

    latest = (
        records
        .order_by("-date__quarter_end_date")
        .values_list("date__year_quarter", flat=True)
        .first()
    )

    earliest = (
        records
        .order_by("date__quarter_start_date")
        .values_list("date__year_quarter", flat=True)
        .first()
    )

    if not earliest or not latest:
        return "No reporting period available"

    return f"{earliest} to {latest}"



def get_overview_metrics(accessible_systems):
    performance = PerformanceRecord.objects.filter(
        system__in=accessible_systems
    )

    workforce = WorkforceRecord.objects.filter(
        system__in=accessible_systems
    )

    accessible_country_ids = accessible_systems.values_list(
        "country_id", flat=True
    ).distinct()

    return {
        "countries": Country.objects.filter(
            country_id__in=accessible_country_ids
        ).count(),
        "systems": accessible_systems.count(),
        "performance_records": performance.count(),
        "workforce_records": workforce.count(),
        "icu": average(performance, "icu_occupancy_pct"),
        "ed": average(performance, "ed_4hr_pct"),
        "waiting": average(performance, "elective_wait_weeks"),
        "beds": average(performance, "beds_per_1000"),
        "stay": average(performance, "avg_length_of_stay_days"),
        "doctors": average(workforce, "doctors_per_1000"),
        "nurses": average(workforce, "nurses_per_1000"),
        "vacancy": average(workforce, "vacancy_rate_pct"),
        "burnout": average(workforce, "burnout_index"),
    }



def get_insight_findings(accessible_systems):
    performance_results = list(
        PerformanceRecord.objects
        .filter(system__in=accessible_systems)
        .values(
            "system_id",
            "system__system_name",
            "country__country_name",
        )
        .annotate(
            avg_icu_occupancy=Avg("icu_occupancy_pct"),
            avg_ed_performance=Avg("ed_4hr_pct"),
            avg_elective_wait=Avg("elective_wait_weeks"),
            avg_beds_per_1000=Avg("beds_per_1000"),
            avg_length_of_stay=Avg("avg_length_of_stay_days"),
        )
    )

    workforce_results = (
        WorkforceRecord.objects
        .filter(system__in=accessible_systems)
        .values("system_id")
        .annotate(
            avg_vacancy_rate=Avg("vacancy_rate_pct"),
            avg_burnout_index=Avg("burnout_index"),
        )
    )

    workforce_by_system = {
        item["system_id"]: item
        for item in workforce_results
    }

    findings = []

    for system in performance_results:
        metrics = {
            **system,
            **workforce_by_system.get(system["system_id"], {}),
        }

        for rule in RULES:
            value = metrics.get(rule["field"])
            priority = is_flagged(value, rule)

            if not priority:
                continue

            findings.append({
                "system": system["system__system_name"],
                "country": system["country__country_name"],
                "category": rule["category"],
                "metric": rule["metric"],
                "value": round(float(value), 2),
                "unit": rule["unit"],
                "priority": priority,
                "recommendation": (
                    rule["high_recommendation"]
                    if priority == "high"
                    else rule["monitor_recommendation"]
                ),
            })

    findings.sort(
        key=lambda item: (
            0 if item["priority"] == "high" else 1,
            item["system"],
        )
    )

    return findings


def generate_report(report_type, accessible_systems):
    titles = {
        "executive": "Executive Performance Report",
        "capacity": "Healthcare Capacity Report",
        "workforce": "Workforce Intelligence Report",
        "insights": "AI Insights & Recommendations Report",
        "recovery": "Pandemic Recovery Analytics Report",
    }

    if report_type not in titles:
        raise ValueError("Unsupported report type.")

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=24 * mm,
        bottomMargin=22 * mm,
        title=titles[report_type],
        author=BRAND,
    )

    styles = build_styles()
    story = []

    metrics = get_overview_metrics(accessible_systems)

    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph(BRAND, styles["ReportSubtitle"]))
    story.append(Paragraph(titles[report_type], styles["ReportTitle"]))

    story.append(Paragraph(
        f"Reporting period: {safe(get_period(accessible_systems))}<br/>"
        f"Generated: {datetime.now().strftime('%d %B %Y, %H:%M')}<br/>"
        f"Healthcare systems analysed: {metrics['systems']}",
        styles["ReportSubtitle"],
    ))

    story.append(Spacer(1, 5 * mm))

    if report_type in ("executive", "capacity"):
        story.append(Paragraph("Capacity and Service Performance", styles["SectionHeading"]))

        data = [
            ["Indicator", "Average", "Unit"],
            ["ICU occupancy", metrics["icu"], "%"],
            ["Emergency department 4-hour performance", metrics["ed"], "%"],
            ["Elective waiting time", metrics["waiting"], "weeks"],
            ["Hospital beds", metrics["beds"], "per 1,000 people"],
            ["Average length of stay", metrics["stay"], "days"],
        ]

        story.append(make_table(data, [85 * mm, 35 * mm, 45 * mm]))

    if report_type in ("executive", "workforce"):
        story.append(Paragraph("Workforce Intelligence", styles["SectionHeading"]))

        data = [
            ["Indicator", "Average", "Unit"],
            ["Doctors", metrics["doctors"], "per 1,000 people"],
            ["Nurses", metrics["nurses"], "per 1,000 people"],
            ["Vacancy rate", metrics["vacancy"], "%"],
            ["Burnout index", metrics["burnout"], "index"],
        ]

        story.append(make_table(data, [85 * mm, 35 * mm, 45 * mm]))

    if report_type == "executive":
        story.append(Paragraph("Dataset Coverage", styles["SectionHeading"]))

        data = [
            ["Coverage indicator", "Count"],
            ["Countries", metrics["countries"]],
            ["Healthcare systems", metrics["systems"]],
            ["Performance records", metrics["performance_records"]],
            ["Workforce records", metrics["workforce_records"]],
        ]

        story.append(make_table(data, [110 * mm, 45 * mm]))

    if report_type == "insights":
        findings = get_insight_findings(accessible_systems)

        high_count = sum(
            1 for item in findings if item["priority"] == "high"
        )

        story.append(Paragraph("Insights Summary", styles["SectionHeading"]))

        story.append(Paragraph(
            f"Total findings: {len(findings)}<br/>"
            f"High-priority findings: {high_count}<br/>"
            f"Monitoring findings: {len(findings) - high_count}",
            styles["Normal"],
        ))

        story.append(Paragraph("System Findings and Recommendations", styles["SectionHeading"]))

        data = [[
            "System / Country",
            "Metric and value",
            "Priority",
            "Recommended action",
        ]]

        for item in findings:
            data.append([
                Paragraph(
                    f"{safe(item['system'])}<br/>{safe(item['country'])}",
                    styles["TableText"],
                ),
                Paragraph(
                    f"{safe(item['metric'])}<br/>"
                    f"{safe(item['value'])} {safe(item['unit'])}",
                    styles["TableText"],
                ),
                safe(item["priority"]).upper(),
                Paragraph(
                    safe(item["recommendation"]),
                    styles["TableText"],
                ),
            ])

        if len(data) == 1:
            data.append(["No findings", "", "", ""])

        story.append(LongTable(
            data,
            colWidths=[42 * mm, 43 * mm, 22 * mm, 68 * mm],
            repeatRows=1,
        ))

        story[-1].setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#12315B")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#CBD5E1")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
                colors.white,
                colors.HexColor("#F1F5F9"),
            ]),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))

    if report_type == "recovery":
        story.append(Paragraph("Performance by Pandemic Phase", styles["SectionHeading"]))

        phase_data = (
            PerformanceRecord.objects
            .filter(system__in=accessible_systems)
            .values("date__pandemic_phase")
            .annotate(
                avg_icu=Avg("icu_occupancy_pct"),
                avg_ed=Avg("ed_4hr_pct"),
                avg_wait=Avg("elective_wait_weeks"),
                records=Count("perf_id"),
            )
            .order_by("date__pandemic_phase")
        )

        data = [[
            "Pandemic phase",
            "ICU occupancy (%)",
            "ED performance (%)",
            "Waiting time (weeks)",
            "Records",
        ]]

        for item in phase_data:
            data.append([
                safe(item["date__pandemic_phase"]),
                round(item["avg_icu"], 2) if item["avg_icu"] is not None else "N/A",
                round(item["avg_ed"], 2) if item["avg_ed"] is not None else "N/A",
                round(item["avg_wait"], 2) if item["avg_wait"] is not None else "N/A",
                item["records"],
            ])

        story.append(make_table(
            data,
            [39 * mm, 33 * mm, 34 * mm, 35 * mm, 24 * mm],
        ))

    story.append(Spacer(1, 12 * mm))
    story.append(Paragraph("Methodology and Data Limitations", styles["SectionHeading"]))
    story.append(Paragraph(safe(DISCLAIMER), styles["SmallNote"]))

    document.build(
        story,
        onFirstPage=report_header_footer,
        onLaterPages=report_header_footer,
    )

    buffer.seek(0)
    return buffer.getvalue()
