
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  LoaderCircle,
  Activity,
  Gauge,
  ShieldAlert,
  Lightbulb,
  CalendarDays,
  TrendingDown,
  TrendingUp,
  Info,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import SectionTitle from "../../components/common/SectionTitle";
import { getIcuPrediction } from "../../services/predictionService";
import { formatNumber } from "../../utils/data";

function getRiskLevel(value) {
  if (value >= 85) {
    return {
      label: "High occupancy",
      description: "The forecast is in the high illustrative planning band.",
      color: "red",
      bar: "bg-red-500",
      badge: "bg-red-50 text-red-700",
    };
  }

  if (value >= 70) {
    return {
      label: "Elevated occupancy",
      description: "The forecast is in the elevated illustrative planning band.",
      color: "amber",
      bar: "bg-amber-500",
      badge: "bg-amber-50 text-amber-700",
    };
  }

  return {
    label: "Lower occupancy",
    description: "The forecast is below the illustrative planning bands.",
    color: "emerald",
    bar: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700",
  };
}

function getPlanningPrompts(prediction) {
  const current = Number(prediction.current_icu_occupancy);
  const forecast = Number(prediction.predicted_icu_occupancy);
  const prompts = [];

  if (forecast >= 85) {
    prompts.push(
      "Review ICU bed availability, staffing coverage and escalation arrangements ahead of the forecast period."
    );
    prompts.push(
      "Consider reviewing patient-flow processes and transfer coordination to identify potential capacity constraints."
    );
  } else if (forecast >= 70) {
    prompts.push(
      "Monitor ICU occupancy trends and review staffing and bed availability before the forecast period."
    );
    prompts.push(
      "Review admission and discharge coordination to support efficient use of available capacity."
    );
  } else {
    prompts.push(
      "Continue routine monitoring of ICU occupancy and available bed capacity."
    );
    prompts.push(
      "Maintain workforce and patient-flow planning so the system can respond if demand changes."
    );
  }

  if (forecast > current) {
    prompts.push(
      "The forecast indicates increasing occupancy. Consider preparing contingency capacity plans."
    );
  } else if (forecast < current) {
    prompts.push(
      "The forecast indicates decreasing occupancy. Review whether planned resources can be allocated efficiently while maintaining readiness."
    );
  }

  return prompts;
}

function MetricCard({ label, value, description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function ResultItem({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 font-bold text-slate-900">{value || "—"}</p>
    </div>
  );
}

export default function PredictionCenter() {
  const { systems } = useOutletContext();

  const [selectedSystem, setSelectedSystem] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  async function runPrediction() {
    if (!selectedSystem) return;

    setLoading(true);
    setPrediction(null);

    try {
      const result = await getIcuPrediction(selectedSystem);
      setPrediction(result);
    } catch (error) {
      console.error("Prediction error:", error);

      setPrediction({
        error:
          error.response?.data?.detail ||
          error.response?.data?.message ||
          "Unable to generate prediction. Check the backend and trained model.",
      });
    } finally {
      setLoading(false);
    }
  }

  const risk = prediction && !prediction.error
    ? getRiskLevel(Number(prediction.predicted_icu_occupancy))
    : null;

  const prompts = prediction && !prediction.error
    ? getPlanningPrompts(prediction)
    : [];

  const change = prediction && !prediction.error
    ? Number(prediction.change_percentage_points)
    : 0;

  return (
    <>
      <PageHeader
        title="AI prediction centre"
        subtitle="Forecast ICU occupancy and support healthcare capacity planning using the trained machine learning model."
      />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Prediction controls */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <BrainCircuit size={25} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">ICU forecast</h3>
              <p className="text-xs text-slate-500">
                Random Forest Regressor
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-6 text-slate-500">
            Select a healthcare system to estimate its ICU occupancy for
            the next available quarter.
          </p>

          <label
            className="mt-6 block text-sm font-semibold text-slate-700"
            htmlFor="system-select"
          >
            Select health system
          </label>

          <select
            id="system-select"
            value={selectedSystem}
            onChange={(e) => {
              setSelectedSystem(e.target.value);
              setPrediction(null);
            }}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Choose a system</option>

            {systems.map((system) => (
              <option
                key={system.system_id}
                value={system.system_id}
              >
                {system.system_name || system.name || `System ${system.system_id}`}
                {system.country_name ? ` - ${system.country_name}` : ""}
              </option>
            ))}
          </select>

          <button
            onClick={runPrediction}
            disabled={!selectedSystem || loading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <BrainCircuit size={18} />
            )}
            {loading ? "Generating forecast..." : "Generate prediction"}
          </button>

          <div className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-800">
            Experimental forecast based on synthetic historical data.
            It is not a clinical decision or a validated operational threshold.
          </div>
        </section>

        {/* Results */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <SectionTitle
            title="Prediction results"
            subtitle="Forecast and capacity planning information"
          />

          {!prediction && !loading && (
            <div className="flex min-h-80 flex-col items-center justify-center text-center">
              <div className="rounded-full bg-blue-50 p-5 text-blue-600">
                <BrainCircuit size={40} />
              </div>

              <h3 className="mt-5 font-bold text-slate-800">
                Ready to predict
              </h3>

              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Select a healthcare system and generate an ICU occupancy forecast.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex min-h-80 items-center justify-center gap-3 text-slate-500">
              <LoaderCircle className="animate-spin text-blue-600" />
              Generating prediction...
            </div>
          )}

          {prediction?.error && (
            <div className="mt-8 rounded-xl bg-red-50 p-5 text-sm text-red-700">
              {prediction.error}
            </div>
          )}

          {prediction && !prediction.error && (
            <div className="mt-6 space-y-6">
              {/* System heading */}
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {prediction.system_name}
                </h3>
                <p className="text-sm text-slate-500">
                  {prediction.country} · {prediction.model}
                </p>
              </div>

              {/* Occupancy comparison */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-5">
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Activity size={17} />
                    Current ICU occupancy
                  </div>

                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {formatNumber(prediction.current_icu_occupancy)}%
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {prediction.current_period}
                  </p>
                </div>

                <div className="rounded-2xl bg-blue-50 p-5">
                  <div className="flex items-center gap-2 text-sm text-blue-700">
                    <BrainCircuit size={17} />
                    Predicted ICU occupancy
                  </div>

                  <p className="mt-3 text-3xl font-bold text-blue-800">
                    {formatNumber(prediction.predicted_icu_occupancy)}%
                  </p>

                  <p className="mt-2 text-xs text-blue-700">
                    {prediction.forecast_period}
                  </p>
                </div>
              </div>

              {/* Forecast movement */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Forecast movement
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Change from the current period
                    </p>
                  </div>

                  <div
                    className={`flex items-center gap-2 rounded-xl px-4 py-2 font-bold ${
                      change > 0
                        ? "bg-red-50 text-red-700"
                        : change < 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {change > 0 ? (
                      <ArrowUpRight size={20} />
                    ) : change < 0 ? (
                      <ArrowDownRight size={20} />
                    ) : (
                      <Activity size={20} />
                    )}

                    {change > 0 ? "+" : ""}
                    {formatNumber(change)} pp
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  {[
                    {
                      label: "Current occupancy",
                      value: Number(prediction.current_icu_occupancy),
                      color: "bg-slate-500",
                    },
                    {
                      label: "Forecast occupancy",
                      value: Number(prediction.predicted_icu_occupancy),
                      color: "bg-blue-600",
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-xs">
                        <span className="text-slate-500">{item.label}</span>
                        <span className="font-semibold text-slate-800">
                          {formatNumber(item.value)}%
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, item.value))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Occupancy assessment */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center gap-2">
                  <Gauge size={20} className="text-blue-600" />
                  <h3 className="font-bold text-slate-900">
                    Forecast occupancy assessment
                  </h3>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className={`rounded-full px-3 py-2 text-sm font-bold ${risk.badge}`}>
                    {risk.label}
                  </span>

                  <span className="text-sm font-bold text-slate-800">
                    {formatNumber(prediction.predicted_icu_occupancy)}%
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {risk.description}
                </p>

                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  These bands are illustrative planning categories used
                  by this interface. They are not clinically validated
                  thresholds and should not be used alone for operational decisions.
                </div>
              </div>

              {/* Planning prompts */}
              <div className="rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center gap-2">
                  <Lightbulb size={20} className="text-amber-500" />
                  <h3 className="font-bold text-slate-900">
                    Operational planning prompts
                  </h3>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Suggested considerations based on the forecast direction
                  and occupancy band.
                </p>

                <div className="mt-4 space-y-3">
                  {prompts.map((prompt, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="mt-0.5 rounded-lg bg-blue-50 p-2 text-blue-700">
                        <ShieldAlert size={16} />
                      </div>

                      <p className="text-sm leading-6 text-slate-600">
                        {prompt}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  These are rule-based planning prompts, not independently
                  generated AI recommendations.
                </p>
              </div>

              {/* Model information */}
              <div>
                <h3 className="mb-3 font-bold text-slate-900">
                  Model information
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <ResultItem
                    label="Machine learning model"
                    value={prediction.model}
                  />

                  <ResultItem
                    label="Mean Absolute Error (MAE)"
                    value={`${formatNumber(prediction.model_mae)} percentage points`}
                  />

                  <ResultItem
                    label="Workforce data year"
                    value={prediction.workforce_survey_year}
                  />

                  <ResultItem
                    label="Forecast period"
                    value={prediction.forecast_period}
                  />
                </div>
              </div>

              {/* Disclaimer */}
              <div className="flex gap-3 rounded-xl bg-slate-50 p-4">
                <Info size={19} className="mt-0.5 shrink-0 text-slate-500" />

                <p className="text-xs leading-5 text-slate-500">
                  {prediction.disclaimer}
                  {" "}The forecast uses historical synthetic data and
                  should be interpreted as an experimental planning aid,
                  not a live prediction or clinical recommendation.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
