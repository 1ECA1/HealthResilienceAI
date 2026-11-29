
import { useState } from "react";
import {
  FileText,
  Download,
  FileCheck,
  BarChart3,
  Users,
  Lightbulb,
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import { downloadReport } from "../../services/reportService";

const reports = [
  {
    id: "executive",
    title: "Executive Report",
    description:
      "A high-level overview of healthcare capacity, workforce performance and dataset coverage.",
    contents: [
      "Healthcare system coverage",
      "Capacity and service performance",
      "Workforce indicators",
      "Executive summary",
    ],
    icon: FileCheck,
    color: "blue",
  },
  {
    id: "capacity",
    title: "Capacity Report",
    description:
      "A detailed summary of hospital capacity and patient service performance.",
    contents: [
      "ICU occupancy",
      "Emergency department performance",
      "Elective waiting times",
      "Hospital bed availability",
    ],
    icon: BarChart3,
    color: "indigo",
  },
  {
    id: "workforce",
    title: "Workforce Report",
    description:
      "An overview of healthcare workforce availability and pressure indicators.",
    contents: [
      "Doctors per 1,000 people",
      "Nurses per 1,000 people",
      "Staff vacancy rates",
      "Workforce burnout indicators",
    ],
    icon: Users,
    color: "emerald",
  },
  {
    id: "insights",
    title: "AI Insights Report",
    description:
      "Identifies healthcare systems requiring attention and provides recommended actions.",
    contents: [
      "High-priority findings",
      "Monitoring findings",
      "System-level indicators",
      "Recommended actions",
    ],
    icon: Lightbulb,
    color: "amber",
  },
  {
    id: "recovery",
    title: "Pandemic Recovery Report",
    description:
      "Compares healthcare performance across the different pandemic phases.",
    contents: [
      "Pre-pandemic performance",
      "Acute pandemic performance",
      "Recovery performance",
      "Post-pandemic performance",
    ],
    icon: Activity,
    color: "purple",
  },
];

const colorStyles = {
  blue: "bg-blue-50 text-blue-600",
  indigo: "bg-indigo-50 text-indigo-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-purple-50 text-purple-600",
};

export default function ReportsCentre() {
  const [loadingReport, setLoadingReport] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleDownload(report) {
    setLoadingReport(report.id);
    setError("");
    setSuccess("");

    try {
      const blob = await downloadReport(report.id);

      const fileUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = fileUrl;
      link.download = `healthresilience_${report.id}_report.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);

      setSuccess(`${report.title} downloaded successfully.`);
    } catch (err) {
      setError(err.message || "Unable to download this report.");
    } finally {
      setLoadingReport(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports Centre"
        subtitle="Generate and download PDF reports from your healthcare intelligence data."
      />

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-2 text-blue-600">
            <FileText size={23} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900">
              Healthcare Intelligence Reports
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Generate downloadable PDF reports using the platform's
              healthcare performance, capacity, workforce and AI insights
              analytics.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((report) => {
          const Icon = report.icon;
          const isLoading = loadingReport === report.id;

          return (
            <div
              key={report.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className={`rounded-xl p-3 ${colorStyles[report.color]}`}>
                  <Icon size={23} />
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  PDF
                </span>
              </div>

              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                {report.title}
              </h3>

              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                {report.description}
              </p>

              <div className="mt-5 flex-1">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Report contents
                </p>

                <ul className="space-y-2">
                  {report.contents.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2 text-sm text-slate-600"
                    >
                      <CheckCircle2
                        size={15}
                        className="shrink-0 text-emerald-500"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleDownload(report)}
                disabled={loadingReport !== null}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download size={18} />
                    Download Report
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">
          Data and methodology notice
        </p>
        <p className="mt-1 text-sm leading-6 text-amber-800">
          Reports are generated from the supplied synthetic historical
          hackathon dataset. AI findings use illustrative monitoring
          thresholds and should not be interpreted as validated clinical
          guidance or real-world national statistics.
        </p>
      </div>
    </div>
  );
}
