
import csv
from pathlib import Path
from datetime import date
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from countries.models import Country
from dates.models import DateDimension
from health_systems.models import HealthSystem
from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord


class Command(BaseCommand):
    help = "Import all HealthResilience AI CSV datasets into PostgreSQL"

    def add_arguments(self, parser):
        parser.add_argument(
            "--data-dir",
            type=str,
            default=None,
            help="Optional directory containing the five CSV files."
        )

    def handle(self, *args, **options):
        data_dir = (
            Path(options["data_dir"])
            if options["data_dir"]
            else Path(settings.BASE_DIR) / "ml" / "data"
        )

        required_files = [
            "country.csv",
            "date.csv",
            "health_system.csv",
            "fact_health_performance.csv",
            "workforce.csv",
        ]

        for filename in required_files:
            if not (data_dir / filename).is_file():
                raise CommandError(
                    f"Required dataset not found: {data_dir / filename}"
                )

        self.stdout.write(
            self.style.NOTICE(f"Reading datasets from: {data_dir}")
        )

        try:
            with transaction.atomic():
                self.import_countries(data_dir)
                self.import_dates(data_dir)
                self.import_health_systems(data_dir)
                self.import_performance(data_dir)
                self.import_workforce(data_dir)

        except Exception as exc:
            raise CommandError(
                f"Import failed. Database changes were rolled back.\n{exc}"
            ) from exc

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS("All five datasets imported successfully!")
        )
        self.print_summary()

    def read_csv(self, data_dir, filename):
        path = data_dir / filename

        with path.open(
            mode="r",
            encoding="utf-8-sig",
            newline=""
        ) as file:
            reader = csv.DictReader(file)

            if not reader.fieldnames:
                raise ValueError(f"{filename} has no CSV headers.")

            return list(reader)

    def required_int(self, row, field):
        value = row[field].strip()

        if not value:
            raise ValueError(f"Missing required integer: {field}")

        return int(value)

    def optional_float(self, row, field):
        value = row.get(field, "")

        if value is None or not value.strip():
            return None

        return float(value)

    def required_decimal(self, row, field):
        value = row[field].strip()

        if not value:
            raise ValueError(f"Missing required decimal: {field}")

        return Decimal(value)

    def parse_bool(self, value):
        normalized = str(value).strip().lower()

        if normalized in ("true", "1", "yes", "y", "t"):
            return True

        if normalized in ("false", "0", "no", "n", "f"):
            return False

        raise ValueError(f"Invalid boolean value: {value}")

    def import_countries(self, data_dir):
        rows = self.read_csv(data_dir, "country.csv")
        objects = []

        for row in rows:
            objects.append(
                Country(
                    country_id=self.required_int(row, "country_id"),
                    iso3=row["iso3"].strip(),
                    country_name=row["country_name"].strip(),
                    who_region=row["who_region"].strip(),
                    income_group=row["income_group"].strip(),
                    is_oecd_member=self.parse_bool(
                        row["is_oecd_member"]
                    ),
                    is_eu_member=self.parse_bool(
                        row["is_eu_member"]
                    ),
                    healthcare_model=row["healthcare_model"].strip(),
                    population_millions=self.required_decimal(
                        row, "population_millions"
                    ),
                )
            )

        self.insert_records(Country, objects, "Countries")

    def import_dates(self, data_dir):
        rows = self.read_csv(data_dir, "date.csv")
        objects = []

        for row in rows:
            objects.append(
                DateDimension(
                    date_id=self.required_int(row, "date_id"),
                    quarter_start_date=date.fromisoformat(
                        row["quarter_start_date"].strip()
                    ),
                    quarter_end_date=date.fromisoformat(
                        row["quarter_end_date"].strip()
                    ),
                    year=self.required_int(row, "year"),
                    quarter=self.required_int(row, "quarter"),
                    year_quarter=row["year_quarter"].strip(),
                    uk_fiscal_year=row["uk_fiscal_year"].strip(),
                    pandemic_phase=row["pandemic_phase"].strip(),
                    is_acute_pandemic=self.parse_bool(
                        row["is_acute_pandemic"]
                    ),
                )
            )

        self.insert_records(DateDimension, objects, "Dates")

    def import_health_systems(self, data_dir):
        rows = self.read_csv(data_dir, "health_system.csv")

        countries = {
            obj.country_id: obj
            for obj in Country.objects.all()
        }

        objects = []

        for row in rows:
            country_id = self.required_int(row, "country_id")

            if country_id not in countries:
                raise ValueError(
                    f"Health system references missing country_id "
                    f"{country_id}"
                )

            objects.append(
                HealthSystem(
                    system_id=self.required_int(row, "system_id"),
                    country=countries[country_id],
                    system_code=row["system_code"].strip(),
                    system_name=row["system_name"].strip(),
                    area_type=row["area_type"].strip(),
                    population_thousands=self.required_decimal(
                        row, "population_thousands"
                    ),
                    hospitals_count=self.required_int(
                        row, "hospitals_count"
                    ),
                )
            )

        self.insert_records(
            HealthSystem, objects, "Health systems"
        )

    def import_performance(self, data_dir):
        rows = self.read_csv(
            data_dir, "fact_health_performance.csv"
        )

        systems = {
            obj.system_id: obj
            for obj in HealthSystem.objects.select_related("country")
        }

        dates = {
            obj.date_id: obj
            for obj in DateDimension.objects.all()
        }

        objects = []

        fields = [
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
        ]

        for row in rows:
            system_id = self.required_int(row, "system_id")
            country_id = self.required_int(row, "country_id")
            date_id = self.required_int(row, "date_id")

            if system_id not in systems:
                raise ValueError(
                    f"Performance record references missing "
                    f"system_id {system_id}"
                )

            if date_id not in dates:
                raise ValueError(
                    f"Performance record references missing "
                    f"date_id {date_id}"
                )

            system = systems[system_id]

            if system.country_id != country_id:
                raise ValueError(
                    f"Country mismatch for performance record "
                    f"{row['perf_id']}"
                )

            values = {
                field: self.optional_float(row, field)
                for field in fields
            }

            objects.append(
                PerformanceRecord(
                    perf_id=self.required_int(row, "perf_id"),
                    system=system,
                    country=system.country,
                    date=dates[date_id],
                    **values,
                )
            )

        self.insert_records(
            PerformanceRecord, objects, "Performance records"
        )

    def import_workforce(self, data_dir):
        rows = self.read_csv(data_dir, "workforce.csv")

        systems = {
            obj.system_id: obj
            for obj in HealthSystem.objects.select_related("country")
        }

        dates = {
            obj.date_id: obj
            for obj in DateDimension.objects.all()
        }

        objects = []

        fields = [
            "doctors_per_1000",
            "nurses_per_1000",
            "vacancy_rate_pct",
            "burnout_index",
            "international_recruit_pct",
        ]

        for row in rows:
            system_id = self.required_int(row, "system_id")
            country_id = self.required_int(row, "country_id")
            date_id = self.required_int(row, "date_id")

            if system_id not in systems:
                raise ValueError(
                    f"Workforce record references missing "
                    f"system_id {system_id}"
                )

            if date_id not in dates:
                raise ValueError(
                    f"Workforce record references missing "
                    f"date_id {date_id}"
                )

            system = systems[system_id]

            if system.country_id != country_id:
                raise ValueError(
                    f"Country mismatch for workforce record "
                    f"{row['workforce_id']}"
                )

            values = {
                field: self.optional_float(row, field)
                for field in fields
            }

            objects.append(
                WorkforceRecord(
                    workforce_id=self.required_int(
                        row, "workforce_id"
                    ),
                    system=system,
                    country=system.country,
                    date=dates[date_id],
                    survey_year=self.required_int(
                        row, "survey_year"
                    ),
                    **values,
                )
            )

        self.insert_records(
            WorkforceRecord, objects, "Workforce records"
        )

    def insert_records(self, model, objects, label):
        before = model.objects.count()

        model.objects.bulk_create(
            objects,
            batch_size=1000,
            ignore_conflicts=True,
        )

        after = model.objects.count()
        added = after - before
        skipped = len(objects) - added

        self.stdout.write(
            self.style.SUCCESS(
                f"{label}: {added} inserted, {skipped} already existed."
            )
        )

    def print_summary(self):
        summary = [
            ("Countries", Country),
            ("Dates", DateDimension),
            ("Health systems", HealthSystem),
            ("Performance records", PerformanceRecord),
            ("Workforce records", WorkforceRecord),
        ]

        self.stdout.write(self.style.NOTICE("DATABASE RECORD COUNTS"))

        for label, model in summary:
            self.stdout.write(
                f"{label}: {model.objects.count():,}"
            )
