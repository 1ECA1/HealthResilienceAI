
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# --------------------------------------------------
# PATHS
# --------------------------------------------------

ML_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ML_DIR / "data"
MODEL_DIR = ML_DIR / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------
# 1. LOAD DATA
# --------------------------------------------------

print("Loading datasets...")

performance = pd.read_csv(DATA_DIR / "fact_health_performance.csv")
workforce = pd.read_csv(DATA_DIR / "workforce.csv")
dates = pd.read_csv(DATA_DIR / "date.csv")

dates["quarter_start_date"] = pd.to_datetime(
    dates["quarter_start_date"]
)

performance = performance.merge(
    dates[
        [
            "date_id",
            "year",
            "quarter_start_date",
            "year_quarter",
            "pandemic_phase",
        ]
    ],
    on="date_id",
    how="left",
)

print("Performance records:", len(performance))
print("Workforce records:", len(workforce))


# --------------------------------------------------
# 2. JOIN WORKFORCE WITHOUT FUTURE DATA LEAKAGE
# --------------------------------------------------

# Workforce is collected annually.
# For each performance quarter, use only the latest
# workforce survey available on or before that year.

performance = performance.sort_values(
    ["year", "system_id"]
).reset_index(drop=True)

workforce = workforce.sort_values(
    ["survey_year", "system_id"]
).reset_index(drop=True)

data = pd.merge_asof(
    performance,
    workforce[
        [
            "system_id",
            "survey_year",
            "doctors_per_1000",
            "nurses_per_1000",
            "vacancy_rate_pct",
            "burnout_index",
            "international_recruit_pct",
        ]
    ],
    left_on="year",
    right_on="survey_year",
    by="system_id",
    direction="backward",
)

# Remove records without an available workforce survey.
workforce_features = [
    "doctors_per_1000",
    "nurses_per_1000",
    "vacancy_rate_pct",
    "burnout_index",
    "international_recruit_pct",
]

data = data.dropna(subset=workforce_features)

print("Records after workforce alignment:", len(data))


# --------------------------------------------------
# 3. CREATE TIME-BASED FEATURES
# --------------------------------------------------

data = data.sort_values(
    ["system_id", "quarter_start_date"]
).reset_index(drop=True)

grouped = data.groupby("system_id", sort=False)

# Previous quarter's values
lag_columns = [
    "icu_occupancy_pct",
    "ed_4hr_pct",
    "elective_wait_weeks",
]

for column in lag_columns:
    data[f"{column}_previous"] = grouped[column].shift(1)

# Target: the following quarter's ICU occupancy
data["target_icu_occupancy"] = grouped[
    "icu_occupancy_pct"
].shift(-1)

data["target_date"] = grouped[
    "quarter_start_date"
].shift(-1)

# Require historical data and a valid next-quarter target.
data = data.dropna(
    subset=[
        "target_icu_occupancy",
        "target_date",
        "icu_occupancy_pct_previous",
        "ed_4hr_pct_previous",
        "elective_wait_weeks_previous",
    ]
).copy()


# --------------------------------------------------
# 4. SELECT MODEL FEATURES
# --------------------------------------------------

FEATURES = [
    "beds_per_1000",
    "icu_occupancy_pct",
    "ed_4hr_pct",
    "elective_wait_weeks",
    "avg_length_of_stay_days",
    "health_spend_per_capita_usd",

    "doctors_per_1000",
    "nurses_per_1000",
    "vacancy_rate_pct",
    "burnout_index",
    "international_recruit_pct",

    "icu_occupancy_pct_previous",
    "ed_4hr_pct_previous",
    "elective_wait_weeks_previous",
]

data = data.replace([np.inf, -np.inf], np.nan)

data = data.dropna(
    subset=FEATURES + ["target_icu_occupancy"]
).copy()

print("Final modelling records:", len(data))


# --------------------------------------------------
# 5. CHRONOLOGICAL TRAIN / TEST SPLIT
# --------------------------------------------------

data = data.sort_values("target_date").reset_index(drop=True)

unique_dates = sorted(data["target_date"].unique())

if len(unique_dates) < 4:
    raise ValueError(
        "Not enough quarterly dates for chronological evaluation."
    )

split_index = int(len(unique_dates) * 0.8)
split_index = min(max(split_index, 1), len(unique_dates) - 1)

cutoff_date = unique_dates[split_index]

train = data[data["target_date"] < cutoff_date].copy()
test = data[data["target_date"] >= cutoff_date].copy()

if train.empty or test.empty:
    raise ValueError("Training or testing dataset is empty.")

X_train = train[FEATURES]
y_train = train["target_icu_occupancy"]

X_test = test[FEATURES]
y_test = test["target_icu_occupancy"]

print("Training records:", len(train))
print("Testing records:", len(test))
print("Test period starts:", pd.Timestamp(cutoff_date).date())


# --------------------------------------------------
# 6. TRAIN RANDOM FOREST
# --------------------------------------------------

print("\nTraining Random Forest model...")

model = RandomForestRegressor(
    n_estimators=300,
    max_depth=12,
    min_samples_split=5,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1,
)

model.fit(X_train, y_train)

predictions = model.predict(X_test)


# --------------------------------------------------
# 7. PERSISTENCE BASELINE
# --------------------------------------------------

# Baseline assumes next quarter's occupancy remains
# equal to the current quarter's occupancy.

baseline_predictions = test["icu_occupancy_pct"].values


# --------------------------------------------------
# 8. EVALUATE BOTH MODELS
# --------------------------------------------------

def evaluate(actual, predicted):
    return {
        "MAE": round(
            float(mean_absolute_error(actual, predicted)), 4
        ),
        "RMSE": round(
            float(np.sqrt(mean_squared_error(actual, predicted))), 4
        ),
        "R2": round(
            float(r2_score(actual, predicted)), 4
        ),
    }


model_metrics = evaluate(y_test, predictions)
baseline_metrics = evaluate(y_test, baseline_predictions)

print("\nRANDOM FOREST RESULTS")
print(model_metrics)

print("\nPERSISTENCE BASELINE RESULTS")
print(baseline_metrics)


# --------------------------------------------------
# 9. FEATURE IMPORTANCE
# --------------------------------------------------

importance = pd.DataFrame({
    "feature": FEATURES,
    "importance": model.feature_importances_,
}).sort_values("importance", ascending=False)

print("\nTOP 10 IMPORTANT FEATURES")
print(importance.head(10).to_string(index=False))


# --------------------------------------------------
# 10. SAVE MODEL AND RESULTS
# --------------------------------------------------

model_path = MODEL_DIR / "icu_occupancy_model.joblib"

joblib.dump(
    {
        "model": model,
        "features": FEATURES,
        "target": "next_quarter_icu_occupancy",
        "model_name": "RandomForestRegressor",
    },
    model_path,
)

results = {
    "model": "RandomForestRegressor",
    "target": "next_quarter_icu_occupancy",
    "training_records": len(train),
    "testing_records": len(test),
    "test_start_date": str(pd.Timestamp(cutoff_date).date()),
    "random_forest": model_metrics,
    "persistence_baseline": baseline_metrics,
    "feature_importance": [
        {
            "feature": row["feature"],
            "importance": round(float(row["importance"]), 6),
        }
        for _, row in importance.iterrows()
    ],
}

results_path = MODEL_DIR / "training_results.json"

with open(results_path, "w", encoding="utf-8") as file:
    json.dump(results, file, indent=4)

print("\nMODEL SAVED:", model_path)
print("RESULTS SAVED:", results_path)
print("\nTRAINING COMPLETED SUCCESSFULLY!")
