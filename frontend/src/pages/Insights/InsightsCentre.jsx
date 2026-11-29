
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Activity,
  Search,
  ShieldCheck,
  Lightbulb,
  RefreshCw,
  Info,
} from "lucide-react";
import { getInsightsOverview } from "../../services/analyticsService";

const priorityStyles = {
  high: "border-red-200 bg-red-50 text-red-700",
  monitor: "border-amber-200 bg-amber-50 text-amber-700",
};

const categoryIcons = {
  capacity: Activity,
  workforce: ShieldCheck,
  "service performance": Lightbulb,
};

function SummaryCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {value ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function InsightCard({ insight }) {
  const priority = String(insight.priority || "monitor").toLowerCase();
  const category = String(insight.category || "").toLowerCase();
  const Icon = categoryIcons[category] || Activity;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <Icon size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">
              {insight.title || insight.metric}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {insight.system_name} · {insight.country}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            priorityStyles[priority] || priorityStyles.monitor
          }`}
        >
          {priority === "high" ? "High priority" : "Monitor"}
        </span>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Observed metric
          </p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {insight.metric}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {insight.value} {insight.unit}
          </p>
        </div>

        <div className="rounded-xl bg-blue-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-blue-700">
            Recommended action
          </p>
          <p className="mt-2 text-sm leading-6 text-blue-950">
            {insight.recommendation}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs capitalize text-slate-400">
        Category: {insight.category}
      </p>
    </article>
  );
}

export default function InsightsCentre() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [priority, setPriority] = useState("all");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  const loadInsights = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await getInsightsOverview();
      setData(response);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Unable to load AI insights."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const insights = data?.insights || [];

  const filteredInsights = useMemo(() => {
    return insights.filter((item) => {
      const matchesPriority =
        priority === "all" ||
        String(item.priority).toLowerCase() === priority;

      const matchesCategory =
        category === "all" ||
        String(item.category).toLowerCase() === category;

      const searchText = search.trim().toLowerCase();
      const matchesSearch =
        !searchText ||
        [
          item.system_name,
          item.country,
          item.metric,
          item.title,
          item.recommendation,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(searchText));

      return matchesPriority && matchesCategory && matchesSearch;
    });
  }, [insights, priority, category, search]);

  const summary = data?.summary || {};

  if (loading && !data) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
        <RefreshCw className="animate-spin" size={20} />
        Loading AI insights...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-2 font-semibold text-red-800">
          <AlertTriangle size={20} />
          Unable to load insights
        </div>
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <button
          onClick={loadInsights}
          className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
            <Lightbulb size={18} />
            INTELLIGENCE & DECISION SUPPORT
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            AI Insights & Recommendations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Identify healthcare system performance concerns and review
            suggested actions based on the available historical dataset.
          </p>
        </div>

        <button
          onClick={loadInsights}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total findings"
          value={summary.total_findings}
          description="Across all systems analysed"
          icon={Activity}
          color="bg-blue-50 text-blue-700"
        />
        <SummaryCard
          title="High priority"
          value={summary.high_priority_findings}
          description="Findings requiring attention"
          icon={AlertTriangle}
          color="bg-red-50 text-red-700"
        />
        <SummaryCard
          title="Monitoring"
          value={summary.monitoring_findings}
          description="Findings to keep under review"
          icon={ShieldCheck}
          color="bg-amber-50 text-amber-700"
        />
        <SummaryCard
          title="Systems with high priority"
          value={summary.systems_with_high_priority}
          description="Healthcare systems identified"
          icon={Lightbulb}
          color="bg-violet-50 text-violet-700"
        />
      </div>

      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 shrink-0 text-blue-700" size={19} />
          <div>
            <p className="text-sm font-semibold text-blue-900">
              How these insights are generated
            </p>
            <p className="mt-1 text-sm leading-6 text-blue-800">
              {data?.methodology?.data_scope}{" "}
              {data?.methodology?.threshold_note}
            </p>
            <p className="mt-1 text-xs text-blue-700">
              These are rule-based analytical findings, not independently
              validated clinical recommendations.
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Explore findings</h2>
          <p className="mt-1 text-sm text-slate-500">
            Search and filter the available system-level findings.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search country, system or metric..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All priorities</option>
            <option value="high">High priority</option>
            <option value="monitor">Monitoring</option>
          </select>

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All categories</option>
            <option value="capacity">Capacity</option>
            <option value="workforce">Workforce</option>
            <option value="service performance">Service performance</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Showing {filteredInsights.length} of {insights.length} returned findings
          </span>
          <button
            onClick={() => {
              setSearch("");
              setPriority("all");
              setCategory("all");
            }}
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            Clear filters
          </button>
        </div>
      </section>

      <div className="space-y-4">
        {filteredInsights.length > 0 ? (
          filteredInsights.map((insight, index) => (
            <InsightCard
              key={`${insight.system_id}-${insight.metric}-${index}`}
              insight={insight}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Search className="mx-auto text-slate-400" size={28} />
            <p className="mt-3 font-semibold text-slate-700">
              No matching findings
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        )}
      </div>

      <p className="text-xs leading-5 text-slate-400">
        The backend currently returns the first 50 individual findings,
        ordered by priority. Summary totals represent all analysed systems.
        The underlying dataset is synthetic and covers historical periods.
      </p>
    </div>
  );
}
