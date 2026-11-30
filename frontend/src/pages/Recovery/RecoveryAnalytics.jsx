import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Activity,
  Clock3,
  Stethoscope,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import PageHeader from "../../components/common/PageHeader";
import RecoveryChart from "../../components/dashboard/RecoveryChart";
import StatCard from "../../components/common/StatCard";
import { formatNumber } from "../../utils/data";
import { getPandemicShockRecovery } from "../../services/analyticsService";

const METRICS = [
  { key: "icu_occupancy", label: "ICU occupancy", suffix: "%" },
  { key: "ed_performance", label: "Emergency performance", suffix: "%" },
  { key: "elective_wait", label: "Elective waiting time", suffix: " weeks" },
  { key: "excess_mortality", label: "Excess mortality", suffix: "" },
  { key: "length_of_stay", label: "Average length of stay", suffix: " days" },
];

function displayValue(value) {
  return value === null || value === undefined
    ? "N/A"
    : Number(value).toFixed(2);
}

function statusStyle(status) {
  if (status === "At or better than baseline") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "Improving but below baseline") {
    return "bg-amber-50 text-amber-700";
  }

  if (status === "Still deteriorating or not recovered") {
    return "bg-red-50 text-red-700";
  }

  return "bg-slate-100 text-slate-600";
}

function StatusPill({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(status)}`}
    >
      {status}
    </span>
  );
}

export default function RecoveryAnalytics() {
  const { recovery } = useOutletContext();

  const [shockData, setShockData] = useState([]);
  const [loadingShock, setLoadingShock] = useState(true);
  const [shockError, setShockError] = useState("");

  const [selectedCountry, setSelectedCountry] = useState("All countries");
  const [selectedSystem, setSelectedSystem] = useState("");
  const [selectedMetric, setSelectedMetric] = useState("icu_occupancy");

  useEffect(() => {
    let active = true;

    async function loadShockRecovery() {
      try {
        setLoadingShock(true);
        setShockError("");

        const response = await getPandemicShockRecovery();

        if (active) {
          setShockData(response.recovery_results || []);
        }
      } catch (error) {
        if (active) {
          setShockError(
            error.message || "Unable to load pandemic shock and recovery data.",
          );
        }
      } finally {
        if (active) {
          setLoadingShock(false);
        }
      }
    }

    loadShockRecovery();

    return () => {
      active = false;
    };
  }, []);

  // Existing overall recovery analytics
  const rows = recovery?.pandemic_recovery || [];

  const post =
    rows.find((row) => row.date__pandemic_phase === "Post-Pandemic") || {};

  // Country filter
  const countries = useMemo(
    () =>
      [
        ...new Set(shockData.map((item) => item.country).filter(Boolean)),
      ].sort(),
    [shockData],
  );

  const countrySystems = useMemo(
    () =>
      selectedCountry === "All countries"
        ? shockData
        : shockData.filter((item) => item.country === selectedCountry),
    [shockData, selectedCountry],
  );

  // Keep the selected system valid when the country changes
  const activeSystem = useMemo(
    () =>
      countrySystems.find(
        (item) => String(item.system_id) === String(selectedSystem),
      ) ||
      countrySystems[0] ||
      null,
    [countrySystems, selectedSystem],
  );

  const selectedMetricInfo = METRICS.find(
    (metric) => metric.key === selectedMetric,
  );

  // Count metric-level recovery statuses across the filtered systems
  const statusCounts = useMemo(() => {
    const counts = {
      recovered: 0,
      improving: 0,
      notRecovered: 0,
      insufficient: 0,
    };

    countrySystems.forEach((system) => {
      METRICS.forEach((metric) => {
        const status = system.metrics?.[metric.key]?.status;

        if (status === "At or better than baseline") {
          counts.recovered += 1;
        } else if (status === "Improving but below baseline") {
          counts.improving += 1;
        } else if (status === "Still deteriorating or not recovered") {
          counts.notRecovered += 1;
        } else {
          counts.insufficient += 1;
        }
      });
    });

    return counts;
  }, [countrySystems]);

  // Prepare chart data for the selected health system and metric
  const selectedMetricData = useMemo(() => {
    const metric = activeSystem?.metrics?.[selectedMetric];

    if (!metric) return [];

    return [
      { phase: "Pre-Pandemic", value: metric.baseline },
      { phase: "Acute Pandemic", value: metric.acute_pandemic },
      { phase: "Recovery", value: metric.recovery },
      { phase: "Post-Pandemic", value: metric.post_pandemic },
    ];
  }, [activeSystem, selectedMetric]);

  return (
    <>
      <PageHeader
        title="Pandemic recovery analytics"
        subtitle="Assess healthcare performance across pandemic phases and measure each health system against its own pre-pandemic baseline."
      />

      {/* Existing overall recovery summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Post-pandemic ICU occupancy"
          value={formatNumber(post.avg_icu_occupancy)}
          suffix="%"
          description="Average in post-pandemic phase"
          icon={Activity}
        />

        <StatCard
          title="Post-pandemic ED performance"
          value={formatNumber(post.avg_ed_performance)}
          suffix="%"
          description="Emergency four-hour performance"
          icon={Clock3}
        />

        <StatCard
          title="Post-pandemic waiting time"
          value={formatNumber(post.avg_elective_wait)}
          suffix=" weeks"
          description="Average elective waiting time"
          icon={Stethoscope}
        />
      </div>

      <RecoveryChart data={rows} />

      {/* New system-level pandemic recovery analysis */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Pandemic shock and system recovery
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare each health system's pandemic performance with its own
            pre-pandemic baseline.
          </p>
        </div>

        {loadingShock ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-blue-600"
              size={26}
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading system recovery analysis...
            </p>
          </div>
        ) : shockError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p className="font-semibold">Unable to load recovery analysis</p>
            <p className="mt-1">{shockError}</p>
          </div>
        ) : (
          <>
            {/* Filters */}
            <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Filter by country
                </label>
                <select
                  value={selectedCountry}
                  onChange={(event) => {
                    setSelectedCountry(event.target.value);
                    setSelectedSystem("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                >
                  <option>All countries</option>
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Select health system
                </label>
                <select
                  value={activeSystem?.system_id || ""}
                  onChange={(event) => setSelectedSystem(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {countrySystems.map((system) => (
                    <option key={system.system_id} value={system.system_id}>
                      {system.system_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Recovery status cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Health systems"
                value={countrySystems.length}
                description="Systems in current selection"
                icon={Activity}
              />

              <StatCard
                title="At or better than baseline"
                value={statusCounts.recovered}
                description="Metric assessments recovered"
                icon={CheckCircle2}
              />

              <StatCard
                title="Improving but below baseline"
                value={statusCounts.improving}
                description="Metric assessments improving"
                icon={TrendingUp}
              />

              <StatCard
                title="Not recovered"
                value={statusCounts.notRecovered}
                description="Metric assessments still below baseline"
                icon={AlertTriangle}
              />
            </div>

            {activeSystem ? (
              <>
                {/* Selected system heading */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Selected health system
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {activeSystem.system_name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {activeSystem.country}
                  </p>
                </div>

                {/* Metric chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Performance across pandemic phases
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Historical phase averages for the selected system.
                      </p>
                    </div>

                    <select
                      value={selectedMetric}
                      onChange={(event) =>
                        setSelectedMetric(event.target.value)
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {METRICS.map((metric) => (
                        <option key={metric.key} value={metric.key}>
                          {metric.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-5 h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedMetricData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="phase" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip
                          formatter={(value) => [
                            value == null ? "N/A" : Number(value).toFixed(2),
                            selectedMetricInfo?.label,
                          ]}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          name={selectedMetricInfo?.label}
                          stroke="#2563eb"
                          strokeWidth={3}
                          connectNulls={false}
                          dot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Detailed metric table */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 p-5">
                    <h3 className="font-semibold text-slate-900">
                      Baseline and recovery assessment
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Each metric is evaluated using its appropriate improvement
                      direction.
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-[1150px] w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-4">Metric</th>
                          <th className="px-4 py-4">Baseline</th>
                          <th className="px-4 py-4">Acute shock</th>
                          <th className="px-4 py-4">Recovery</th>
                          <th className="px-4 py-4">Post-pandemic</th>
                          <th className="px-4 py-4">Change vs baseline</th>
                          <th className="px-4 py-4">Worst phase</th>
                          <th className="px-4 py-4">Shock magnitude</th>
                          <th className="px-4 py-4">Recovery achieved</th>
                          <th className="px-4 py-4">Assessment</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {METRICS.map((metric) => {
                          const result =
                            activeSystem.metrics?.[metric.key] || {};

                          return (
                            <tr key={metric.key}>
                              <td className="px-4 py-4 font-medium text-slate-800">
                                {metric.label}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {displayValue(result.baseline)}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {displayValue(result.acute_pandemic)}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {displayValue(result.recovery)}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {displayValue(result.post_pandemic)}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {result.post_change_from_baseline == null
                                  ? "N/A"
                                  : `${result.post_change_from_baseline > 0 ? "+" : ""}${displayValue(result.post_change_from_baseline)}${metric.suffix}`}
                              </td>
                              <td className="px-4 py-4 text-slate-600">
                                {result.shock_detected
                                  ? result.worst_pandemic_phase
                                  : "No adverse shock"}
                              </td>

                              <td className="px-4 py-4 text-slate-600">
                                {!result.shock_detected
                                  ? "—"
                                  : `${displayValue(result.shock_magnitude)}${metric.suffix}`}
                              </td>

                              <td className="px-4 py-4 font-semibold text-blue-700">
                                {!result.shock_detected ||
                                result.recovery_percentage == null
                                  ? "N/A"
                                  : `${displayValue(result.recovery_percentage)}%`}
                              </td>
                              <td className="px-4 py-4">
                                <StatusPill
                                  status={result.status || "Insufficient data"}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No health systems are available for this selection.
              </div>
            )}
          </>
        )}
      </section>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-500">
        Phase comparisons are descriptive and do not establish that the pandemic
        alone caused observed changes. The analysis uses synthetic hackathon
        data. A system's baseline comparison should be interpreted alongside the
        number of records available for each phase.
      </div>
    </>
  );
}
