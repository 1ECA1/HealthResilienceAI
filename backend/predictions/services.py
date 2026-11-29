
import joblib

from pathlib import Path
from django.conf import settings
from rest_framework.exceptions import NotFound, ValidationError

from performance.models import PerformanceRecord
from workforce.models import WorkforceRecord


MODEL_PATH = (
    Path(settings.BASE_DIR)
    / "ml"
    / "models"
    / "icu_occupancy_model.joblib"
)

_model_bundle = None


def load_model():
    global _model_bundle

    if _model_bundle is None:
        if not MODEL_PATH.exists():
            raise ValidationError("The ICU prediction model has not been trained.")

        _model_bundle = joblib.load(MODEL_PATH)

    return _model_bundle


def predict_icu_occupancy(system_id):
    bundle = load_model()
    model = bundle["model"]
    features = bundle["features"]

    records = list(
        PerformanceRecord.objects
        .filter(system_id=system_id)
        .select_related("date", "system", "country")
        .order_by("-date__quarter_start_date")[:2]
    )

    if not records:
        raise NotFound("Health system not found or has no performance records.")

    if len(records) < 2:
        raise ValidationError(
            "At least two quarters of performance data are required."
        )

    current = records[0]
    previous = records[1]

    workforce = (
        WorkforceRecord.objects
        .filter(
            system_id=system_id,
            survey_year__lte=current.date.year,
        )
        .order_by("-survey_year")
        .first()
    )

    if workforce is None:
        raise ValidationError(
            "No workforce survey is available for this health system."
        )

    row = {
        "beds_per_1000": current.beds_per_1000,
        "icu_occupancy_pct": current.icu_occupancy_pct,
        "ed_4hr_pct": current.ed_4hr_pct,
        "elective_wait_weeks": current.elective_wait_weeks,
        "avg_length_of_stay_days": current.avg_length_of_stay_days,
        "health_spend_per_capita_usd": current.health_spend_per_capita_usd,

        "doctors_per_1000": workforce.doctors_per_1000,
        "nurses_per_1000": workforce.nurses_per_1000,
        "vacancy_rate_pct": workforce.vacancy_rate_pct,
        "burnout_index": workforce.burnout_index,
        "international_recruit_pct": workforce.international_recruit_pct,

        "icu_occupancy_pct_previous": previous.icu_occupancy_pct,
        "ed_4hr_pct_previous": previous.ed_4hr_pct,
        "elective_wait_weeks_previous": previous.elective_wait_weeks,
    }

    missing = [
        field for field in features
        if row.get(field) is None
    ]

    if missing:
        raise ValidationError({
            "missing_features": missing,
            "message": "Insufficient data to generate this prediction."
        })

    prediction = float(
        model.predict([[row[field] for field in features]])[0]
    )

    # ICU occupancy is a percentage.
    prediction = max(0.0, min(100.0, prediction))

    # Determine the next quarter.
    current_year = current.date.year
    current_quarter = current.date.quarter

    next_quarter = current_quarter + 1
    next_year = current_year

    if next_quarter > 4:
        next_quarter = 1
        next_year += 1

    return {
        "system_id": current.system_id,
        "system_name": current.system.system_name,
        "country": current.country.country_name,
        "current_period": current.date.year_quarter,
        "forecast_period": f"{next_year} Q{next_quarter}",
        "current_icu_occupancy": round(
            current.icu_occupancy_pct, 2
        ),
        "predicted_icu_occupancy": round(prediction, 2),
        "change_percentage_points": round(
            prediction - current.icu_occupancy_pct, 2
        ),
        "workforce_survey_year": workforce.survey_year,
        "model": "Random Forest Regressor",
        "model_mae": 3.0477,
        "disclaimer": (
            "Experimental forecast based on synthetic historical data. "
            "Not a clinical decision or validated operational threshold."
        ),
    }
