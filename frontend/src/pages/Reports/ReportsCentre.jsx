
import { useState } from "react";
import { useOutletContext } from "react-router-dom";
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
  FileSpreadsheet,
  Leaf,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import {
  downloadReport,
  downloadSustainabilityExport,
} from "../../services/reportService";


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


const sustainabilityExports = [
  {
    id: "pdf",
    title: "Sustainability Overview",
    format: "PDF",
    description:
      "A consolidated report of resource consumption, waste management, medicine inventory and data quality.",
    contents: [
      "Electricity, diesel and water consumption",
      "Utility expenditure by currency",
      "Waste generation and recycling rates",
      "Medicine inventory alerts and data quality",
    ],
    icon: Leaf,
    color: "emerald",
  },
  {
    id: "resources",
    title: "Resource Consumption Data",
    format: "CSV",
    description:
      "Download facility-level energy, fuel and water consumption records.",
    contents: [
      "Electricity consumption",
      "Diesel consumption",
      "Water consumption",
      "Utility expenditure and sources",
    ],
    icon: ZapIcon,
    color: "blue",
  },
  {
    id: "waste",
    title: "Waste Management Data",
    format: "CSV",
    description:
      "Download waste generation, recycling and disposal records.",
    contents: [
      "Waste categories",
      "Generated waste quantities",
      "Recycled quantities",
      "Disposal quantities and methods",
    ],
    icon: FileSpreadsheet,
    color: "amber",
  },
  {
    id: "inventory",
    title: "Medicine Inventory Data",
    format: "CSV",
    description:
      "Download medicine stock and expiry information for further analysis.",
    contents: [
      "Opening and received stock",
      "Used and expired quantities",
      "Closing stock",
      "Reorder levels and stock variance",
    ],
    icon: PackageIcon,
    color: "indigo",
  },
];


const colorStyles = {
  blue: "bg-blue-50 text-blue-600",
  indigo: "bg-indigo-50 text-indigo-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-purple-50 text-purple-600",
};


function triggerDownload(blob, filename) {
  const fileUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = fileUrl;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(fileUrl);
  }, 1000);
}


function ExportCard({
  report,
  loading,
  onDownload,
}) {
  const Icon = report.icon;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">

      <div className="flex items-start justify-between">

        <div className={`rounded-xl p-3 ${colorStyles[report.color]}`}>
          <Icon size={23} />
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {report.format}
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
          Export contents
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
        type="button"
        onClick={onDownload}
        disabled={loading}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >

        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Generating download...
          </>
        ) : (
          <>
            <Download size={18} />
            Download {report.format}
          </>
        )}

      </button>

    </div>
  );
}


// Small icons used by the export cards.
function ZapIcon(props) {
  return <Activity {...props} />;
}

function PackageIcon(props) {
  return <FileCheck {...props} />;
}


export default function ReportsCentre() {
  const { systems = [] } = useOutletContext();

  const [loadingReport, setLoadingReport] = useState(null);

  const [systemFilter, setSystemFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("");
  const [quarterFilter, setQuarterFilter] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  const selectedFilters = {
    system_id: systemFilter === "all" ? "" : systemFilter,
    year: yearFilter,
    quarter: quarterFilter,
  };


  async function handleDownloadReport(report) {
    setLoadingReport(report.id);
    setError("");
    setSuccess("");

    try {
      const blob = await downloadReport(report.id);

      triggerDownload(
        blob,
        `healthresilience_${report.id}_report.pdf`
      );

      setSuccess(
        `${report.title} downloaded successfully.`
      );
    } catch (err) {
      setError(
        err.message || "Unable to download this report."
      );
    } finally {
      setLoadingReport(null);
    }
  }


  async function handleSustainabilityDownload(report) {
    setLoadingReport(`sustainability-${report.id}`);
    setError("");
    setSuccess("");

    try {
      const result = await downloadSustainabilityExport(
        report.id,
        selectedFilters
      );

      triggerDownload(
        result.blob,
        result.filename
      );

      setSuccess(
        `${report.title} downloaded successfully.`
      );
    } catch (err) {
      setError(
        err.message || "Unable to export sustainability data."
      );
    } finally {
      setLoadingReport(null);
    }
  }


  return (
    <div className="space-y-7">

      <PageHeader
        title="Reports Centre"
        subtitle="Generate and download healthcare intelligence and sustainability reports."
      />


      {/* Feedback messages */}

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


      {/* Existing healthcare reports */}

      <section className="space-y-5">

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
                Generate downloadable PDF reports covering healthcare
                performance, capacity, workforce and AI insights.
              </p>

            </div>

          </div>

        </div>


        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {reports.map((report) => (

            <ExportCard
              key={report.id}
              report={{
                ...report,
                format: "PDF",
              }}
              loading={loadingReport === report.id}
              onDownload={() => handleDownloadReport(report)}
            />

          ))}

        </div>

      </section>


      {/* Sustainability exports */}

      <section className="space-y-5">

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">

          <div className="flex items-start gap-3">

            <div className="rounded-xl bg-white p-2 text-emerald-600">
              <Leaf size={23} />
            </div>

            <div>

              <h2 className="font-semibold text-slate-900">
                Sustainability and Waste Reports
              </h2>

              <p className="mt-1 text-sm leading-6 text-slate-600">
                Download reports and facility-level records for energy,
                water, healthcare waste and medicine inventory.
              </p>

            </div>

          </div>

        </div>


        {/* Export filters */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

          <div className="mb-4 flex items-center justify-between">

            <div>
              <h3 className="font-semibold text-slate-900">
                Export filters
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                These filters apply to all four sustainability exports.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSystemFilter("all");
                setYearFilter("");
                setQuarterFilter("");
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Clear filters
            </button>

          </div>


          <div className="grid gap-4 md:grid-cols-3">

            <div>

              <label
                htmlFor="export-system"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Health system
              </label>

              <select
                id="export-system"
                value={systemFilter}
                onChange={(event) =>
                  setSystemFilter(event.target.value)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >

                <option value="all">
                  All accessible systems
                </option>

                {systems.map((system) => (
                  <option
                    key={system.system_id}
                    value={String(system.system_id)}
                  >
                    {system.system_name} - {system.country_name}
                  </option>
                ))}

              </select>

            </div>


            <div>

              <label
                htmlFor="export-year"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Reporting year
              </label>

              <input
                id="export-year"
                type="number"
                min="2000"
                max="2100"
                value={yearFilter}
                onChange={(event) =>
                  setYearFilter(event.target.value)
                }
                placeholder="All years"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />

            </div>


            <div>

              <label
                htmlFor="export-quarter"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Reporting quarter
              </label>

              <select
                id="export-quarter"
                value={quarterFilter}
                onChange={(event) =>
                  setQuarterFilter(event.target.value)
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >

                <option value="">
                  All quarters
                </option>

                <option value="1">Quarter 1</option>
                <option value="2">Quarter 2</option>
                <option value="3">Quarter 3</option>
                <option value="4">Quarter 4</option>

              </select>

            </div>

          </div>

        </section>


        {/* Download cards */}

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {sustainabilityExports.map((report) => (

            <ExportCard
              key={report.id}
              report={report}
              loading={
                loadingReport === `sustainability-${report.id}`
              }
              onDownload={() =>
                handleSustainabilityDownload(report)
              }
            />

          ))}

        </div>

      </section>


      {/* Methodology notice */}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

        <p className="text-sm font-semibold text-amber-900">
          Data and methodology notice
        </p>

        <p className="mt-1 text-sm leading-6 text-amber-800">
          Existing healthcare performance reports use the supplied
          synthetic historical hackathon dataset. Sustainability reports
          use records submitted to the sustainability database. These
          measurements are not independently verified and should not be
          interpreted as official regulatory assessments.
        </p>

      </div>

    </div>
  );
}
