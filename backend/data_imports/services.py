
import csv
import io
import math
from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction

from countries.models import Country
from dates.models import DateDimension
from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord


MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_ROWS = 50000

DATASETS = {
    "countries": {
        "model": Country,
        "fields": {
            "country_id": "int",
            "iso3": "str",
            "country_name": "str",
            "who_region": "str",
            "income_group": "str",
            "is_oecd_member": "bool",
            "is_eu_member": "bool",
            "healthcare_model": "str",
            "population_millions": "decimal",
        },
        "nullable": set(),
    },
    "dates": {
        "model": DateDimension,
        "fields": {
            "date_id": "int",
            "quarter_start_date": "date",
            "quarter_end_date": "date",
            "year": "int",
            "quarter": "int",
            "year_quarter": "str",
            "uk_fiscal_year": "str",
            "pandemic_phase": "str",
            "is_acute_pandemic": "bool",
        },
        "nullable": set(),
    },
    "health_systems": {
        "model": HealthSystem,
        "fields": {
            "system_id": "int",
            "country_id": "int",
            "system_code": "str",
            "system_name": "str",
            "area_type": "str",
            "population_thousands": "decimal",
            "hospitals_count": "int",
        },
        "nullable": set(),
    },
    "performance": {
        "model": PerformanceRecord,
        "fields": {
            "perf_id": "int",
            "system_id": "int",
            "country_id": "int",
            "date_id": "int",
            "beds_per_1000": "float",
            "icu_occupancy_pct": "float",
            "ed_4hr_pct": "float",
            "elective_wait_weeks": "float",
            "excess_mortality_per_100k": "float",
            "mortality_per_1000": "float",
            "readmission_30d_pct": "float",
            "avg_length_of_stay_days": "float",
            "cardiovascular_prevalence_pct": "float",
            "diabetes_prevalence_pct": "float",
            "cancer_incidence_per_100k": "float",
            "respiratory_illness_pct": "float",
            "health_spend_per_capita_usd": "float",
        },
        "nullable": {
            "beds_per_1000",
            "icu_occupancy_pct",
            "ed_4hr_pct",
            "elective_wait_weeks",
            "excess_mortality_per_100k",
            "mortality_per_1000",
            "readmission_30d_pct",
            "avg_length_of_stay_days",
            "cardiovascular_prevalence_pct",
            "diabetes_prevalence_pct",
            "cancer_incidence_per_100k",
            "respiratory_illness_pct",
            "health_spend_per_capita_usd",
        },
    },
    "workforce": {
        "model": WorkforceRecord,
        "fields": {
            "workforce_id": "int",
            "system_id": "int",
            "country_id": "int",
            "date_id": "int",
            "survey_year": "int",
            "doctors_per_1000": "float",
            "nurses_per_1000": "float",
            "vacancy_rate_pct": "float",
            "burnout_index": "float",
            "international_recruit_pct": "float",
        },
        "nullable": {
            "doctors_per_1000",
            "nurses_per_1000",
            "vacancy_rate_pct",
            "burnout_index",
            "international_recruit_pct",
        },
    },
}


def parse_value(value, field_type, nullable=False):
    value = (value or "").strip()

    if not value:
        if nullable:
            return None
        raise ValueError("This field is required.")

    if field_type == "str":
        return value

    if field_type == "int":
        return int(value)

    if field_type == "float":
        number = float(value)
        if not math.isfinite(number):
            raise ValueError("Value must be a finite number.")
        return number

    if field_type == "decimal":
        number = Decimal(value)
        if not number.is_finite():
            raise ValueError("Value must be a finite number.")
        return number

    if field_type == "date":
        return date.fromisoformat(value)

    if field_type == "bool":
        normalized = value.lower()

        if normalized in ("true", "1", "yes"):
            return True

        if normalized in ("false", "0", "no"):
            return False

        raise ValueError("Use true/false, yes/no, or 1/0.")

    raise ValueError("Unsupported field type.")


def validate_relationships(dataset_type, rows):
    errors = []

    if dataset_type == "health_systems":
        country_ids = {row["country_id"] for row in rows}

        existing_countries = set(
            Country.objects.filter(
                country_id__in=country_ids
            ).values_list("country_id", flat=True)
        )

        for row in rows:
            if row["country_id"] not in existing_countries:
                errors.append({
                    "row": row["_row_number"],
                    "message": (
                        f"Country ID {row['country_id']} does not exist."
                    ),
                })

    elif dataset_type in ("performance", "workforce"):
        system_ids = {row["system_id"] for row in rows}
        date_ids = {row["date_id"] for row in rows}

        systems = {
            item["system_id"]: item["country_id"]
            for item in HealthSystem.objects.filter(
                system_id__in=system_ids
            ).values("system_id", "country_id")
        }

        existing_dates = set(
            DateDimension.objects.filter(
                date_id__in=date_ids
            ).values_list("date_id", flat=True)
        )

        for row in rows:
            system_id = row["system_id"]
            date_id = row["date_id"]
            country_id = row["country_id"]

            if system_id not in systems:
                errors.append({
                    "row": row["_row_number"],
                    "message": f"Health system ID {system_id} does not exist.",
                })
            elif systems[system_id] != country_id:
                errors.append({
                    "row": row["_row_number"],
                    "message": (
                        f"Country ID {country_id} does not match "
                        f"the country of system ID {system_id}."
                    ),
                })

            if date_id not in existing_dates:
                errors.append({
                    "row": row["_row_number"],
                    "message": f"Date ID {date_id} does not exist.",
                })

    return errors


def analyze_dataset(uploaded_file, dataset_type):
    if dataset_type not in DATASETS:
        raise ValueError("Unknown dataset type.")

    file_content = uploaded_file.read()

    if len(file_content) > MAX_FILE_SIZE:
        raise ValueError("File exceeds the 10 MB upload limit.")

    try:
        decoded_content = file_content.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise ValueError("CSV must use UTF-8 encoding.")

    reader = csv.DictReader(io.StringIO(decoded_content))

    if not reader.fieldnames:
        raise ValueError("The uploaded CSV is empty or has no header.")

    config = DATASETS[dataset_type]
    expected_fields = set(config["fields"])
    supplied_fields = set(reader.fieldnames)

    missing_fields = expected_fields - supplied_fields

    if missing_fields:
        raise ValueError(
            "Missing required CSV columns: "
            + ", ".join(sorted(missing_fields))
        )

    parsed_rows = []
    errors = []
    seen_ids = set()
    total_rows = 0
    primary_key = config["model"]._meta.pk.name

    for row_number, raw_row in enumerate(reader, start=2):
        if row_number > MAX_ROWS + 1:
            raise ValueError(
                f"CSV exceeds the maximum of {MAX_ROWS} records."
            )

        if not any((value or "").strip() for value in raw_row.values()):
            continue

        total_rows += 1
        parsed = {"_row_number": row_number}
        row_errors = []

        for field_name, field_type in config["fields"].items():
            try:
                parsed[field_name] = parse_value(
                    raw_row.get(field_name),
                    field_type,
                    nullable=field_name in config["nullable"],
                )
            except (ValueError, InvalidOperation, TypeError) as exc:
                row_errors.append(f"{field_name}: {exc}")

        if row_errors:
            errors.append({
                "row": row_number,
                "message": "; ".join(row_errors),
            })
            continue

        record_id = parsed[primary_key]

        if record_id in seen_ids:
            errors.append({
                "row": row_number,
                "message": (
                    f"Duplicate {primary_key} {record_id} "
                    "inside the uploaded CSV."
                ),
            })
            continue

        seen_ids.add(record_id)

        if dataset_type == "dates":
            if parsed["quarter"] not in (1, 2, 3, 4):
                errors.append({
                    "row": row_number,
                    "message": "Quarter must be between 1 and 4.",
                })
                continue

            if parsed["quarter_end_date"] < parsed["quarter_start_date"]:
                errors.append({
                    "row": row_number,
                    "message": "Quarter end date cannot precede start date.",
                })
                continue

        percentage_fields = {
            "icu_occupancy_pct",
            "ed_4hr_pct",
            "readmission_30d_pct",
            "vacancy_rate_pct",
            "international_recruit_pct",
        }

        invalid_percentage = False

        for field in percentage_fields:
            if field in parsed and parsed[field] is not None:
                if not 0 <= parsed[field] <= 100:
                    errors.append({
                        "row": row_number,
                        "message": f"{field} must be between 0 and 100.",
                    })
                    invalid_percentage = True

        if invalid_percentage:
            continue

        parsed_rows.append(parsed)

    if total_rows == 0:
        raise ValueError("The CSV contains headers but no data records.")

    relationship_errors = validate_relationships(
        dataset_type,
        parsed_rows,
    )
    errors.extend(relationship_errors)

    invalid_row_numbers = {item["row"] for item in errors}

    valid_rows = [
        row for row in parsed_rows
        if row["_row_number"] not in invalid_row_numbers
    ]

    model = config["model"]
    primary_key_values = [row[primary_key] for row in valid_rows]

    existing_ids = set(
        model.objects.filter(
            pk__in=primary_key_values
        ).values_list("pk", flat=True)
    )

    objects = []

    for row in valid_rows:
        values = {
            key: value
            for key, value in row.items()
            if key != "_row_number"
        }
        objects.append(model(**values))

    return {
        "dataset": dataset_type,
        "model": model,
        "objects": objects,
        "total_rows": total_rows,
        "valid_rows": len(objects),
        "invalid_rows": len(invalid_row_numbers),
        "existing_records": len(existing_ids),
        "new_records": len(objects) - len(existing_ids),
        "existing_ids": existing_ids,
        "errors": errors[:100],
        "preview": [
            {
                key: str(value) if value is not None else None
                for key, value in row.items()
                if key != "_row_number"
            }
            for row in valid_rows[:5]
        ],
    }


def preview_dataset(uploaded_file, dataset_type):
    result = analyze_dataset(uploaded_file, dataset_type)

    return {
        "dataset": result["dataset"],
        "total_rows": result["total_rows"],
        "valid_rows": result["valid_rows"],
        "invalid_rows": result["invalid_rows"],
        "new_records": result["new_records"],
        "existing_records": result["existing_records"],
        "preview": result["preview"],
        "errors": result["errors"],
        "message": (
            "Preview completed. No database records have been changed."
        ),
    }


@transaction.atomic
def import_dataset(uploaded_file, dataset_type, mode):
    if mode not in ("add", "upsert"):
        raise ValueError("Mode must be 'add' or 'upsert'.")

    result = analyze_dataset(uploaded_file, dataset_type)

    if result["invalid_rows"] > 0:
        return {
            "success": False,
            "message": "Import stopped because the CSV contains invalid rows.",
            "validation": {
                "total_rows": result["total_rows"],
                "valid_rows": result["valid_rows"],
                "invalid_rows": result["invalid_rows"],
                "errors": result["errors"],
            },
        }

    model = result["model"]
    objects = result["objects"]
    existing_ids = result["existing_ids"]

    if mode == "add":
        new_objects = [
            obj for obj in objects
            if obj.pk not in existing_ids
        ]

        model.objects.bulk_create(
            new_objects,
            batch_size=1000,
        )

        added = len(new_objects)
        updated = 0
        skipped = len(existing_ids)

    else:
        model.objects.bulk_create(
            objects,
            batch_size=1000,
            update_conflicts=True,
            update_fields=[
                field.name
                for field in model._meta.concrete_fields
                if not field.primary_key
            ],
            unique_fields=[model._meta.pk.name],
        )

        added = len(objects) - len(existing_ids)
        updated = len(existing_ids)
        skipped = 0

    return {
        "success": True,
        "dataset": dataset_type,
        "mode": mode,
        "total_rows": result["total_rows"],
        "added": added,
        "updated": updated,
        "skipped": skipped,
        "message": "Dataset import completed successfully.",
    }
