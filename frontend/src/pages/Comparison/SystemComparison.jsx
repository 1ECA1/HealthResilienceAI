
import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeftRight,
  Search,
  GitCompareArrows,
  LoaderCircle,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import HealthSystemTable from "../../components/dashboard/HealthSystemTable";
import { getSystemComparison } from "../../services/analyticsService";

const metricDefinitions = [
  {
    key: "avg_icu_occupancy",
    label: "ICU occupancy",
    unit: "%",
    description: "Average intensive care unit occupancy",
    lowerIsBetter: true,
  },
  {
    key: "avg_ed_performance",
    label: "Emergency performance",
    unit: "%",
    description: "Patients seen within four hours",
    lowerIsBetter: false,
  },
  {
    key: "avg_elective_wait",
    label: "Elective waiting time",
    unit: " weeks",
    description: "Average elective waiting time",
    lowerIsBetter: true,
  },
  {
    key: "avg_length_of_stay",
    label: "Length of stay",
    unit: " days",
    description: "Average hospital stay",
    lowerIsBetter: true,
  },
  {
    key: "avg_beds_per_1000",
    label: "Hospital beds",
    unit: " / 1,000",
    description: "Available beds per 1,000 population",
    lowerIsBetter: false,
  },
  {
    key: "avg_doctors_per_1000",
    label: "Doctors",
    unit: " / 1,000",
    description: "Doctors per 1,000 population",
    lowerIsBetter: false,
  },
  {
    key: "avg_nurses_per_1000",
    label: "Nurses",
    unit: " / 1,000",
    description: "Nurses per 1,000 population",
    lowerIsBetter: false,
  },
  {
    key: "avg_vacancy_rate",
    label: "Workforce vacancy",
    unit: "%",
    description: "Average reported workforce vacancy",
    lowerIsBetter: true,
  },
  {
    key: "avg_burnout_index",
    label: "Burnout index",
    unit: "",
    description: "Reported workforce burnout index",
    lowerIsBetter: true,
  },
  {
    key: "avg_international_recruitment",
    label: "International recruitment",
    unit: "%",
    description: "International recruitment share",
    lowerIsBetter: false,
  },
];

const formatValue = (value, unit = "") => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "N/A";
  }

  return `${Number(value).toFixed(1)}${unit}`;
};

export default function SystemComparison() {
  const { systems = [] } = useOutletContext();

  const [selectedIds, setSelectedIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [comparison, setComparison] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasCompared, setHasCompared] = useState(false);

  useEffect(() => {
    if (systems.length >= 2 && selectedIds.length === 0) {
      setSelectedIds(
        systems.slice(0, 2).map((system) => String(system.system_id))
      );
    }
  }, [systems, selectedIds.length]);

  const filteredSystems = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    if (!term) return systems;

    return systems.filter((system) => {
      const name = system.system_name || "";
      const country = system.country_name || "";

      return `${name} ${country}`.toLowerCase().includes(term);
    });
  }, [systems, searchTerm]);

  const toggleSystem = (systemId) => {
    const id = String(systemId);

    setSelectedIds((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      if (current.length >= 5) {
        setError("You can select a maximum of five systems.");
        return current;
      }

      setError("");
      return [...current, id];
    });
  };

  const runComparison = async () => {
    if (selectedIds.length < 2) {
      setError("Please select at least two healthcare systems.");
      return;
    }

    setLoading(true);
    setError("");
    setHasCompared(false);

    try {
      const response = await getSystemComparison(selectedIds);

      const results = response.comparisons || [];

      if (results.length < 2) {
        throw new Error("The API did not return enough systems to compare.");
      }

      setComparison(results);
      setHasCompared(true);
    } catch (err) {
      setComparison([]);
      setError(
        err.response?.data?.error ||
          err.message ||
          "Unable to compare healthcare systems. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const chartData = comparison.map((item) => ({
    name: item.system__system_name,
    "ICU occupancy": Number(item.avg_icu_occupancy || 0),
    "Emergency performance": Number(item.avg_ed_performance || 0),
  }));

  const workforceChartData = comparison.map((item) => ({
    name: item.system__system_name,
    Doctors: Number(item.avg_doctors_per_1000 || 0),
    Nurses: Number(item.avg_nurses_per_1000 || 0),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="System comparison"
        subtitle="Compare healthcare capacity, service performance and workforce indicators across selected systems."
      />

      {/* System selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Select healthcare systems
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose between two and five systems to compare.
            </p>
          </div>

          <span className="w-fit rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
            {selectedIds.length} of 5 selected
          </span>
        </div>

        <div className="relative mt-5">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by system or country..."
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="mt-4 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
          {filteredSystems.map((system) => {
            const id = String(system.system_id);
            const checked = selectedIds.includes(id);

            return (
              <label
                key={id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  checked
                    ? "border-blue-300 bg-blue-50"
                    : "border-slate-100 hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSystem(id)}
                  className="mt-1 h-4 w-4 accent-blue-600"
                />

                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {system.system_name}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {system.country_name || "Country unavailable"}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {filteredSystems.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-500">
            No matching healthcare systems found.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            You can compare up to five systems at once.
          </p>

          <button
            onClick={runComparison}
            disabled={loading || selectedIds.length < 2}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <GitCompareArrows size={17} />
            )}
            {loading ? "Comparing..." : "Compare systems"}
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
      </section>

      {/* Comparison results */}
      {hasCompared && comparison.length > 0 && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">
                Comparison results
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Average indicators across the available historical dataset.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {comparison.map((system) => (
                <div
                  key={system.system_id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {system.country__country_name}
                  </p>
                  <h3 className="mt-1 font-bold text-slate-900">
                    {system.system__system_name}
                  </h3>

                  <div className="mt-4">
                    <p className="text-xs text-slate-500">
                      Average ICU occupancy
                    </p>
                    <p className="text-3xl font-bold text-blue-700">
                      {formatValue(system.avg_icu_occupancy, "%")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">
                Capacity and emergency performance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                ICU occupancy and emergency four-hour performance.
              </p>

              <div className="mt-5 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 45 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      height={75}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="ICU occupancy"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="Emergency performance"
                      fill="#10b981"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">
                Workforce availability
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Average doctors and nurses per 1,000 population.
              </p>

              <div className="mt-5 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={workforceChartData}
                    margin={{ top: 10, right: 10, left: 0, bottom: 45 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      height={75}
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="Doctors"
                      fill="#6366f1"
                      radius={[5, 5, 0, 0]}
                    />
                    <Bar
                      dataKey="Nurses"
                      fill="#0d9488"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5">
              <h2 className="font-bold text-slate-900">
                Detailed indicator comparison
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Compare all available performance and workforce measures.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Indicator</th>
                    {comparison.map((system) => (
                      <th key={system.system_id} className="px-5 py-4">
                        {system.system__system_name}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {metricDefinitions.map((metric) => {
                    const values = comparison.map((system) =>
                      Number(system[metric.key])
                    );

                    const validValues = values.filter(Number.isFinite);
                    const bestValue =
                      validValues.length > 0
                        ? metric.lowerIsBetter
                          ? Math.min(...validValues)
                          : Math.max(...validValues)
                        : null;

                    return (
                      <tr
                        key={metric.key}
                        className="border-t border-slate-100"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {metric.label}
                          </p>
                          <p className="text-xs text-slate-400">
                            {metric.description}
                          </p>
                        </td>

                        {comparison.map((system) => {
                          const value = system[metric.key];
                          const isBest =
                            value !== null &&
                            value !== undefined &&
                            bestValue !== null &&
                            Number(value) === bestValue;

                          return (
                            <td
                              key={system.system_id}
                              className="px-5 py-4"
                            >
                              <span
                                className={`font-semibold ${
                                  isBest
                                    ? "text-emerald-700"
                                    : "text-slate-700"
                                }`}
                              >
                                {formatValue(value, metric.unit)}
                              </span>
                              {isBest && (
                                <span className="ml-2 text-xs text-emerald-600">
                                  Best
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            These comparisons use aggregated synthetic historical data. They
            are intended for exploratory analysis, not live operational
            decisions or proof of overall healthcare-system quality. The
            direction of a better indicator depends on its context.
          </div>
        </>
      )}

      {!hasCompared && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <ArrowLeftRight
            size={32}
            className="mx-auto text-slate-400"
          />
          <h2 className="mt-3 font-semibold text-slate-800">
            Ready to compare healthcare systems?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            Select at least two systems above and click Compare systems to
            explore their capacity, service performance and workforce
            indicators.
          </p>
        </div>
      )}

      {/* Existing explorer retained */}
      <div className="pt-2">
        <HealthSystemTable
          systems={systems}
          limit={systems.length || 8}
        />
      </div>
    </div>
  );
}
