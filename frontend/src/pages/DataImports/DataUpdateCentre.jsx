
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import {
  importDataset,
  previewDataset,
} from "../../services/dataImportService";

const DATASETS = [
  { value: "countries", label: "Countries", description: "Country information and classifications" },
  { value: "dates", label: "Dates", description: "Quarter, year and pandemic-period information" },
  { value: "health_systems", label: "Health Systems", description: "Hospitals and health-system information" },
  { value: "performance", label: "Health Performance", description: "Capacity and healthcare performance records" },
  { value: "workforce", label: "Workforce", description: "Doctors, nurses and workforce indicators" },
];

function getCount(data, keys) {
  for (const key of keys) {
    if (data?.[key] !== undefined && data?.[key] !== null) {
      return Number(data[key]) || 0;
    }
  }
  return 0;
}

function Stat({ label, value, icon: Icon, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className={`rounded-lg p-2 ${colors[color]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value.toLocaleString()}</p>
    </div>
  );
}

export default function DataUpdateCentre() {
  const [datasetType, setDatasetType] = useState("performance");
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState("add");
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingImport, setLoadingImport] = useState(false);
  const [error, setError] = useState("");

  const selectedDataset = DATASETS.find((item) => item.value === datasetType);

  const totalRows = getCount(preview, ["total_rows", "total_records", "total"]);
  const validRows = getCount(preview, ["valid_rows", "valid_records", "valid"]);
  const invalidRows = getCount(preview, ["invalid_rows", "invalid_records", "invalid"]);
  const existingRows = getCount(preview, ["existing_rows", "existing_records", "existing"]);
  const newRows = getCount(preview, ["new_rows", "new_records", "new"]);

  const previewRows =
    preview?.preview || preview?.preview_rows || preview?.sample_rows || [];

  const errors = preview?.errors || preview?.validation_errors || [];

  function resetResults() {
    setPreview(null);
    setResult(null);
    setError("");
  }

  function handleDatasetChange(value) {
    setDatasetType(value);
    setFile(null);
    resetResults();
  }

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    resetResults();
  }

  async function handlePreview() {
    if (!file) {
      setError("Please select a CSV file first.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Only CSV files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("The file is larger than the 10 MB upload limit.");
      return;
    }

    setLoadingPreview(true);
    setError("");
    setPreview(null);
    setResult(null);

    try {
      const data = await previewDataset(file, datasetType);
      setPreview(data);
    } catch (err) {
      setError(err.message || "Could not validate this dataset.");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleImport() {
    if (!file || !preview) {
      setError("Upload and preview a CSV file before importing.");
      return;
    }

    if (invalidRows > 0) {
      setError("Correct the validation errors before importing this dataset.");
      return;
    }

    const confirmed = window.confirm(
      mode === "upsert"
        ? "This will add new records and update existing records with matching IDs. Continue?"
        : "This will add new records and skip records whose IDs already exist. Continue?"
    );

    if (!confirmed) return;

    setLoadingImport(true);
    setError("");
    setResult(null);

    try {
      const data = await importDataset(file, datasetType, mode);
      setResult(data);
    } catch (err) {
      setError(err.message || "The dataset could not be imported.");
    } finally {
      setLoadingImport(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Update Centre"
        subtitle="Upload, validate and manage healthcare datasets used by the platform."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total records" value={totalRows} icon={Database} />
        <Stat label="Valid records" value={validRows} icon={CheckCircle2} color="green" />
        <Stat label="Invalid records" value={invalidRows} icon={XCircle} color="red" />
        <Stat label="Existing records" value={existingRows} icon={RefreshCw} color="amber" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Upload size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Upload a dataset</h2>
              <p className="text-sm text-slate-500">Select the dataset type and choose a CSV file.</p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Dataset type
              </label>
              <select
                value={datasetType}
                onChange={(event) => handleDatasetChange(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {DATASETS.map((dataset) => (
                  <option key={dataset.value} value={dataset.value}>
                    {dataset.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500">{selectedDataset?.description}</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                CSV file
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
                <FileSpreadsheet className="mb-3 text-blue-600" size={30} />
                <span className="text-sm font-semibold text-slate-800">
                  {file ? file.name : "Choose a CSV file"}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  CSV format only · Maximum file size 10 MB
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              {file && (
                <p className="mt-2 text-xs text-slate-500">
                  {(file.size / 1024).toFixed(1)} KB selected
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handlePreview}
                disabled={!file || loadingPreview || loadingImport}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingPreview ? <RefreshCw size={17} className="animate-spin" /> : <Upload size={17} />}
                {loadingPreview ? "Validating..." : "Preview dataset"}
              </button>
              <button
                onClick={() => {
                  setFile(null);
                  resetResults();
                }}
                className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <ShieldCheck size={21} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Import settings</h2>
              <p className="text-sm text-slate-500">Choose how existing records are handled.</p>
            </div>
          </div>

          <div className="space-y-3">
            <label className={`block cursor-pointer rounded-xl border p-4 ${mode === "add" ? "border-blue-500 bg-blue-50/50" : "border-slate-200"}`}>
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <input type="radio" name="importMode" value="add" checked={mode === "add"} onChange={() => setMode("add")} />
                Add new records
              </span>
              <span className="mt-2 block pl-6 text-xs leading-5 text-slate-500">
                Adds records with new IDs and skips records whose IDs already exist. Existing records are not changed.
              </span>
            </label>

            <label className={`block cursor-pointer rounded-xl border p-4 ${mode === "upsert" ? "border-blue-500 bg-blue-50/50" : "border-slate-200"}`}>
              <span className="flex items-center gap-2 font-semibold text-slate-800">
                <input type="radio" name="importMode" value="upsert" checked={mode === "upsert"} onChange={() => setMode("upsert")} />
                Add and update records
              </span>
              <span className="mt-2 block pl-6 text-xs leading-5 text-slate-500">
                Adds new IDs and updates existing records when their primary IDs match. Review your CSV carefully before choosing this.
              </span>
            </label>
          </div>

          <div className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-800">
            <p className="font-semibold">Important</p>
            <p className="mt-1">
              Always preview your file before importing. An import can affect the records used by the dashboard, analytics and AI predictions.
            </p>
          </div>

          <button
            onClick={handleImport}
            disabled={!preview || invalidRows > 0 || loadingImport || loadingPreview || Boolean(result)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingImport && <RefreshCw size={17} className="animate-spin" />}
            {loadingImport ? "Importing records..." : "Confirm and import"}
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Import is enabled only after a successful preview with no invalid rows.
          </p>
        </section>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {preview && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">Validation preview</h2>
              <p className="mt-1 text-sm text-slate-500">
                {preview.message || "Review the validation results before importing."}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${invalidRows === 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
              {invalidRows === 0 ? "Validation passed" : "Validation errors found"}
            </span>
          </div>

          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">New records</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{newRows.toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Already in database</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{existingRows.toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Rows checked</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{totalRows.toLocaleString()}</p>
            </div>
          </div>

          {previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {Object.keys(previewRows[0]).map((key) => (
                      <th key={key} className="whitespace-nowrap px-4 py-3 font-semibold">
                        {key.replaceAll("_", " ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      {Object.keys(previewRows[0]).map((key) => (
                        <td key={key} className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {String(row[key] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {errors.length > 0 && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <h3 className="mb-2 text-sm font-semibold text-red-800">
                Validation errors ({errors.length})
              </h3>
              <ul className="max-h-52 space-y-2 overflow-y-auto text-xs text-red-700">
                {errors.slice(0, 30).map((item, index) => (
                  <li key={index}>
                    {typeof item === "string" ? item : JSON.stringify(item)}
                  </li>
                ))}
              </ul>
              {errors.length > 30 && (
                <p className="mt-2 text-xs text-red-700">
                  Showing the first 30 errors.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {result && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="text-emerald-700" size={24} />
            <div>
              <h2 className="font-semibold text-emerald-900">Import completed</h2>
              <p className="text-sm text-emerald-800">
                {result.message || "The dataset import request completed successfully."}
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-white p-3">
              <p className="text-xs text-slate-500">Added</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {getCount(result, ["added", "added_count", "inserted"])}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <p className="text-xs text-slate-500">Updated</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {getCount(result, ["updated", "updated_count"])}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <p className="text-xs text-slate-500">Skipped</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {getCount(result, ["skipped", "skipped_count"])}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setFile(null);
              resetResults();
            }}
            className="mt-4 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            Upload another dataset
          </button>
        </section>
      )}
    </div>
  );
}
