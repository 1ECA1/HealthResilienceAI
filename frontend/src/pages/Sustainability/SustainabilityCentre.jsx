import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Activity,
  AlertTriangle,
  Droplets,
  Leaf,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
  Zap,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";

import {
  getSustainabilityRecords,
  getMedicineStockoutForecast,
  saveSustainabilityRecord,
  deleteSustainabilityRecord,
  getMedicineConsumptionRecords,
  saveMedicineConsumptionRecord,
  deleteMedicineConsumptionRecord,
} from "../../services/sustainabilityService";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "resources", label: "Resources" },
  { id: "waste", label: "Waste Management" },
  { id: "inventory", label: "Medicine Inventory" },
];

const resourceFields = [
  ["electricity_kwh", "Electricity consumption (kWh)"],
  ["diesel_litres", "Diesel consumption (litres)"],
  ["water_m3", "Water consumption (m3)"],
  ["electricity_cost", "Electricity cost"],
  ["diesel_cost", "Diesel cost"],
  ["water_cost", "Water cost"],
];

const wasteCategories = [
  ["infectious", "Infectious waste"],
  ["sharps", "Sharps"],
  ["pharmaceutical", "Pharmaceutical waste"],
  ["chemical", "Chemical waste"],
  ["general", "General waste"],
  ["recyclable", "Recyclable waste"],
];

const disposalMethods = [
  ["", "Select disposal method"],
  ["incineration", "Incineration"],
  ["autoclave", "Autoclaving"],
  ["landfill", "Landfill"],
  ["chemical_treatment", "Chemical treatment"],
  ["other", "Other"],
];

const medicineUnits = [
  ["unit", "Unit"],
  ["tablet", "Tablet"],
  ["capsule", "Capsule"],
  ["vial", "Vial"],
  ["ampoule", "Ampoule"],
  ["bottle", "Bottle"],
  ["pack", "Pack"],
  ["box", "Box"],
  ["litre", "Litre"],
  ["kg", "Kilogram"],
  ["other", "Other"],
];

const currentYear = new Date().getFullYear();
const currentQuarter = Math.ceil((new Date().getMonth() + 1) / 3);

function emptyRecord(type, systemId) {
  const common = {
    system: String(systemId || ""),
    reporting_year: String(currentYear),
    reporting_quarter: String(currentQuarter),
    data_quality: "measured",
    source_reference: "",
    notes: "",
  };

  if (type === "resources") {
    return {
      ...common,
      electricity_kwh: "",
      diesel_litres: "",
      water_m3: "",
      electricity_cost: "",
      diesel_cost: "",
      water_cost: "",
      currency_code: "",
    };
  }

  if (type === "waste") {
    return {
      ...common,
      waste_category: "infectious",
      generated_kg: "",
      recycled_kg: "0",
      disposed_kg: "0",
      disposal_method: "",
    };
  }

  return {
    ...common,
    medicine_name: "",
    product_code: "",
    batch_number: "",
    unit_of_measure: "unit",
    opening_quantity: "0",
    received_quantity: "0",
    used_quantity: "0",
    expired_quantity: "0",
    closing_quantity: "0",
    reorder_level: "",
    unit_cost: "",
    currency_code: "",
  };
}

function numberValue(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function optionalNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  return numberValue(value);
}

function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return "N/A";
  }

  return parsed.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function total(records, field) {
  return records.reduce((sum, record) => sum + numberValue(record[field]), 0);
}

function periodLabel(record) {
  return `${record.reporting_year} Q${record.reporting_quarter}`;
}

function buildResourceTrend(records, field, seriesKey) {
  const grouped = {};

  records.forEach((record) => {
    const value = record[field];

    if (value === null || value === undefined || value === "") {
      return;
    }

    const period = periodLabel(record);

    if (!grouped[period]) {
      grouped[period] = {
        period,
        [seriesKey]: 0,
      };
    }

    grouped[period][seriesKey] += numberValue(value);
  });

  return Object.values(grouped).sort((a, b) => {
    const [yearA, quarterA] = a.period.split(" Q").map(Number);
    const [yearB, quarterB] = b.period.split(" Q").map(Number);

    return yearA - yearB || quarterA - quarterB;
  });
}

function qualityLabel(value) {
  return value === "estimated" ? "Estimated" : "Measured";
}

function FormInput({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  step,
  placeholder,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        required={required}
        min={min}
        step={step}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  );
}

function FormSelect({
  label,
  name,
  value,
  onChange,
  options,
  required = false,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <select
        id={name}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        required={required}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

function FormTextarea({ label, name, value, onChange }) {
  return (
    <div className="md:col-span-2">
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <textarea
        id={name}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        rows={3}
        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </div>
  );
}

function QualityLabel({ value }) {
  const estimated = value === "estimated";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        estimated
          ? "bg-amber-50 text-amber-700"
          : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {qualityLabel(value)}
    </span>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
      <Leaf className="mx-auto mb-3 text-slate-400" size={30} />

      <p className="font-medium text-slate-700">No records available</p>

      <p className="mt-1 text-sm text-slate-500">{message}</p>
    </div>
  );
}

export default function SustainabilityCentre() {
  const { systems = [] } = useOutletContext();
  const { isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");

  const [systemFilter, setSystemFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("");
  const [quarterFilter, setQuarterFilter] = useState("");

  const [records, setRecords] = useState({
    resources: [],
    waste: [],
    inventory: [],
  });

  const [monthlyConsumption, setMonthlyConsumption] = useState([]);
  const [monthlyFormOpen, setMonthlyFormOpen] = useState(false);
  const [monthlyEditingId, setMonthlyEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [forecastData, setForecastData] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [forecastError, setForecastError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyRecord("resources", ""));

  const [monthlyForm, setMonthlyForm] = useState({
    system: "",
    medicine_name: "",
    product_code: "",
    unit_of_measure: "unit",
    reporting_year: new Date().getFullYear(),
    reporting_month: new Date().getMonth() + 1,
    quantity_used: "",
    stock_on_hand: "",
    on_order_quantity: "",
    lead_time_days: "",
    safety_stock_quantity: "",
    stockout_days: 0,
    data_quality: "measured",
    source_reference: "",
    notes: "",
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const filters = {
        system_id: systemFilter === "all" ? "" : systemFilter,
        year: yearFilter,
        quarter: quarterFilter,
      };

      const [data, monthlyData] = await Promise.all([
        getSustainabilityRecords(filters),
        getMedicineConsumptionRecords({
          system_id: systemFilter === "all" ? "" : systemFilter,
          year: yearFilter,
        }),
      ]);

      setRecords(data);
      setMonthlyConsumption(monthlyData);
    } catch (err) {
      setError(err.message || "Unable to load sustainability records.");
    } finally {
      setLoading(false);
    }
  }, [systemFilter, yearFilter, quarterFilter]);

  const loadForecasts = useCallback(async () => {
    setForecastLoading(true);
    setForecastError("");

    try {
      const data = await getMedicineStockoutForecast({
        system_id: systemFilter === "all" ? "" : systemFilter,
      });

      setForecastData(data);
    } catch (err) {
      setForecastError(
        err.message || "Unable to load medicine stockout predictions.",
      );
    } finally {
      setForecastLoading(false);
    }
  }, [systemFilter]);

  function refreshSustainability() {
    loadRecords();
    loadForecasts();
  }

  useEffect(() => {
    const task = Promise.resolve().then(() => loadRecords());

    return () => {
      // Prevent scheduling another load from this effect after cleanup.
      void task;
    };
  }, [loadRecords]);

  useEffect(() => {
    const task = Promise.resolve().then(() => loadForecasts());

    return () => {
      void task;
    };
  }, [loadForecasts]);

  const resourceRecords = records.resources;
  const wasteRecords = records.waste;
  const inventoryRecords = records.inventory;

  const electricityTotal = useMemo(
    () => total(resourceRecords, "electricity_kwh"),
    [resourceRecords],
  );

  const waterTotal = useMemo(
    () => total(resourceRecords, "water_m3"),
    [resourceRecords],
  );

  const wasteGenerated = useMemo(
    () => total(wasteRecords, "generated_kg"),
    [wasteRecords],
  );

  const wasteRecycled = useMemo(
    () => total(wasteRecords, "recycled_kg"),
    [wasteRecords],
  );

  const wasteDisposed = useMemo(
    () => total(wasteRecords, "disposed_kg"),
    [wasteRecords],
  );

  const lowStockRecords = useMemo(
    () =>
      inventoryRecords.filter(
        (item) =>
          item.reorder_level !== null &&
          item.reorder_level !== "" &&
          numberValue(item.closing_quantity) <= numberValue(item.reorder_level),
      ),
    [inventoryRecords],
  );

  const expiredRecords = useMemo(
    () =>
      inventoryRecords.filter((item) => numberValue(item.expired_quantity) > 0),
    [inventoryRecords],
  );

  const electricityChart = useMemo(
    () => buildResourceTrend(resourceRecords, "electricity_kwh", "electricity"),
    [resourceRecords],
  );

  const dieselChart = useMemo(
    () => buildResourceTrend(resourceRecords, "diesel_litres", "diesel"),
    [resourceRecords],
  );

  const waterChart = useMemo(
    () => buildResourceTrend(resourceRecords, "water_m3", "water"),
    [resourceRecords],
  );

  const wasteChart = useMemo(() => {
    const grouped = {};

    wasteRecords.forEach((record) => {
      const category = record.waste_category || "other";

      if (!grouped[category]) {
        grouped[category] = {
          category: category.replaceAll("_", " "),
          generated: 0,
          recycled: 0,
          disposed: 0,
        };
      }

      grouped[category].generated += numberValue(record.generated_kg);

      grouped[category].recycled += numberValue(record.recycled_kg);

      grouped[category].disposed += numberValue(record.disposed_kg);
    });

    return Object.values(grouped);
  }, [wasteRecords]);

  const wasteUnallocated = Math.max(
    0,
    wasteGenerated - wasteRecycled - wasteDisposed,
  );

  const recyclingRate =
    wasteGenerated > 0 ? (wasteRecycled / wasteGenerated) * 100 : null;

  const disposalRate =
    wasteGenerated > 0 ? (wasteDisposed / wasteGenerated) * 100 : null;

  const medicineAnalysis = useMemo(() => {
    return inventoryRecords.map((record) => {
      const opening = numberValue(record.opening_quantity);
      const received = numberValue(record.received_quantity);
      const used = numberValue(record.used_quantity);
      const expired = numberValue(record.expired_quantity);
      const closing = numberValue(record.closing_quantity);

      const available = opening + received;

      const expectedClosing = available - used - expired;

      const stockVariance = closing - expectedClosing;

      const expiredRate = available > 0 ? (expired / available) * 100 : null;

      return {
        ...record,
        available_quantity: available,
        expected_closing: expectedClosing,
        calculated_stock_variance: stockVariance,
        expired_rate_pct: expiredRate,
      };
    });
  }, [inventoryRecords]);

  const qualitySummary = useMemo(() => {
    const allRecords = [
      ...resourceRecords,
      ...wasteRecords,
      ...inventoryRecords,
    ];

    return {
      total: allRecords.length,
      measured: allRecords.filter(
        (record) => record.data_quality === "measured",
      ).length,
      estimated: allRecords.filter(
        (record) => record.data_quality === "estimated",
      ).length,
    };
  }, [resourceRecords, wasteRecords, inventoryRecords]);

  const utilityCostGroups = useMemo(() => {
    const grouped = {};

    resourceRecords.forEach((record) => {
      const fields = [
        record.electricity_cost,
        record.diesel_cost,
        record.water_cost,
      ];

      const hasCost = fields.some(
        (value) => value !== null && value !== undefined && value !== "",
      );

      if (!hasCost) {
        return;
      }

      const currency =
        record.currency_code?.trim().toUpperCase() || "Currency not specified";

      if (!grouped[currency]) {
        grouped[currency] = 0;
      }

      grouped[currency] += fields.reduce(
        (sum, value) => sum + numberValue(value),
        0,
      );
    });

    return Object.entries(grouped).map(([currency, amount]) => ({
      currency,
      amount,
    }));
  }, [resourceRecords]);

  function changeFilter(setter, value) {
    setter(value);
    setSuccess("");
  }

  function openNewForm(type) {
    const defaultSystem =
      systemFilter !== "all" ? systemFilter : systems[0]?.system_id || "";

    setEditingId(null);
    setForm(emptyRecord(type, defaultSystem));
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(type, record) {
    const editable = { ...record };

    delete editable.id;
    delete editable.system_name;
    delete editable.stock_variance;
    delete editable.submitted_by;
    delete editable.created_at;
    delete editable.updated_at;

    Object.keys(editable).forEach((key) => {
      if (editable[key] === null || editable[key] === undefined) {
        editable[key] = "";
      } else {
        editable[key] = String(editable[key]);
      }
    });

    setEditingId(record.id);
    setForm(editable);
    setFormOpen(true);
    setError("");
    setSuccess("");
  }

  function openNewMonthlyForm() {
  const defaultSystem =
    systemFilter !== "all" ? systemFilter : systems[0]?.system_id || "";

  setMonthlyEditingId(null);
  setMonthlyForm({
    system: String(defaultSystem),
    medicine_name: "",
    product_code: "",
    unit_of_measure: "unit",
    reporting_year: new Date().getFullYear(),
    reporting_month: new Date().getMonth() + 1,
    quantity_used: "",
    stock_on_hand: "",
    on_order_quantity: "",
    lead_time_days: "",
    safety_stock_quantity: "",
    stockout_days: 0,
    data_quality: "measured",
    source_reference: "",
    notes: "",
  });

  setMonthlyFormOpen(true);
  setError("");
  setSuccess("");
}

function openEditMonthlyForm(record) {
  setMonthlyEditingId(record.id);

  setMonthlyForm({
    system: String(record.system),
    medicine_name: record.medicine_name || "",
    product_code: record.product_code || "",
    unit_of_measure: record.unit_of_measure || "unit",
    reporting_year: String(record.reporting_year),
    reporting_month: String(record.reporting_month),
    quantity_used: String(record.quantity_used ?? ""),
    stock_on_hand: String(record.stock_on_hand ?? ""),
    on_order_quantity: String(record.on_order_quantity ?? ""),
    lead_time_days: String(record.lead_time_days ?? ""),
    safety_stock_quantity: String(record.safety_stock_quantity ?? ""),
    stockout_days: String(record.stockout_days ?? 0),
    data_quality: record.data_quality || "measured",
    source_reference: record.source_reference || "",
    notes: record.notes || "",
  });

  setMonthlyFormOpen(true);
  setError("");
  setSuccess("");
}

function closeMonthlyForm() {
  setMonthlyFormOpen(false);
  setMonthlyEditingId(null);
}

function handleMonthlyFormChange(event) {
  const { name, value } = event.target;

  setMonthlyForm((current) => ({
    ...current,
    [name]: value,
  }));
}
function buildMonthlyPayload() {
  return {
    system: Number(monthlyForm.system),
    medicine_name: monthlyForm.medicine_name.trim(),
    product_code: monthlyForm.product_code.trim(),
    unit_of_measure: monthlyForm.unit_of_measure,
    reporting_year: Number(monthlyForm.reporting_year),
    reporting_month: Number(monthlyForm.reporting_month),
    quantity_used: Number(monthlyForm.quantity_used),
    stock_on_hand: optionalNumber(monthlyForm.stock_on_hand),
    on_order_quantity: optionalNumber(monthlyForm.on_order_quantity),
    lead_time_days: optionalNumber(monthlyForm.lead_time_days),
    safety_stock_quantity: optionalNumber(
      monthlyForm.safety_stock_quantity,
    ),
    stockout_days: Number(monthlyForm.stockout_days || 0),
    data_quality: monthlyForm.data_quality,
    source_reference: monthlyForm.source_reference.trim(),
    notes: monthlyForm.notes.trim(),
  };
}

async function handleMonthlySave(event) {
  event.preventDefault();
  const isEditing = Boolean(monthlyEditingId);

  setSaving(true);
  setError("");
  setSuccess("");

  try {
    await saveMedicineConsumptionRecord(
      buildMonthlyPayload(),
      monthlyEditingId,
    );

    closeMonthlyForm();

    setSuccess(
  isEditing
    ? "Monthly medicine consumption updated successfully."
    : "Monthly medicine consumption saved successfully.",
);

    await loadRecords();
    await loadForecasts();
  } catch (err) {
    setError(
      err.message || "Unable to save monthly medicine consumption.",
    );
  } finally {
    setSaving(false);
  }
}

async function handleMonthlyDelete(recordId) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this monthly medicine consumption record?",
  );

  if (!confirmed) return;

  setError("");
  setSuccess("");

  try {
    await deleteMedicineConsumptionRecord(recordId);

    if (monthlyEditingId === recordId) {
      closeMonthlyForm();
    }

    setSuccess("Monthly medicine consumption deleted successfully.");

    await loadRecords();
    await loadForecasts();
  } catch (err) {
    setError(
      err.message || "Unable to delete monthly medicine consumption.",
    );
  }
}

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
  }

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function buildPayload(type) {
    const common = {
      system: Number(form.system),
      reporting_year: Number(form.reporting_year),
      reporting_quarter: Number(form.reporting_quarter),
      data_quality: form.data_quality,
      source_reference: form.source_reference.trim(),
      notes: form.notes.trim(),
    };

    if (type === "resources") {
      return {
        ...common,
        electricity_kwh: optionalNumber(form.electricity_kwh),
        diesel_litres: optionalNumber(form.diesel_litres),
        water_m3: optionalNumber(form.water_m3),
        electricity_cost: optionalNumber(form.electricity_cost),
        diesel_cost: optionalNumber(form.diesel_cost),
        water_cost: optionalNumber(form.water_cost),
        currency_code: form.currency_code.trim().toUpperCase(),
      };
    }

    if (type === "waste") {
      return {
        ...common,
        waste_category: form.waste_category,
        generated_kg: numberValue(form.generated_kg),
        recycled_kg: numberValue(form.recycled_kg),
        disposed_kg: numberValue(form.disposed_kg),
        disposal_method: form.disposal_method,
      };
    }

    return {
      ...common,
      medicine_name: form.medicine_name.trim(),
      product_code: form.product_code.trim(),
      batch_number: form.batch_number.trim(),
      unit_of_measure: form.unit_of_measure,
      opening_quantity: numberValue(form.opening_quantity),
      received_quantity: numberValue(form.received_quantity),
      used_quantity: numberValue(form.used_quantity),
      expired_quantity: numberValue(form.expired_quantity),
      closing_quantity: numberValue(form.closing_quantity),
      reorder_level: optionalNumber(form.reorder_level),
      unit_cost: optionalNumber(form.unit_cost),
      currency_code: form.currency_code.trim().toUpperCase(),
    };
  }

  async function handleSave(event) {
    event.preventDefault();

    const type = activeTab;

    if (type === "overview") {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = buildPayload(type);

      await saveSustainabilityRecord(type, payload, editingId);

      closeForm();

      setSuccess(
        editingId
          ? "Record updated successfully."
          : "Record saved successfully.",
      );

      await loadRecords();
    } catch (err) {
      setError(err.message || "Unable to save this sustainability record.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(type, recordId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this record? This action cannot be undone.",
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await deleteSustainabilityRecord(type, recordId);

      setSuccess("Record deleted successfully.");

      if (editingId === recordId) {
        closeForm();
      }

      await loadRecords();
    } catch (err) {
      setError(err.message || "Unable to delete this record.");
    }
  }

  function renderCommonFields() {
    return (
      <>
        <FormSelect
          label="Health system"
          name="system"
          value={form.system}
          onChange={handleFormChange}
          required
          options={[
            ["", "Select health system"],
            ...systems.map((system) => [
              String(system.system_id),
              `${system.system_name} - ${system.country_name}`,
            ]),
          ]}
        />

        <FormInput
          label="Reporting year"
          name="reporting_year"
          type="number"
          min="2000"
          step="1"
          value={form.reporting_year}
          onChange={handleFormChange}
          required
        />

        <FormSelect
          label="Reporting quarter"
          name="reporting_quarter"
          value={form.reporting_quarter}
          onChange={handleFormChange}
          required
          options={[
            ["1", "Quarter 1"],
            ["2", "Quarter 2"],
            ["3", "Quarter 3"],
            ["4", "Quarter 4"],
          ]}
        />

        <FormSelect
          label="Data quality"
          name="data_quality"
          value={form.data_quality}
          onChange={handleFormChange}
          options={[
            ["measured", "Measured"],
            ["estimated", "Estimated"],
          ]}
        />

        <FormInput
          label="Source reference"
          name="source_reference"
          value={form.source_reference}
          onChange={handleFormChange}
          placeholder="Invoice, meter ID, waste manifest, etc."
        />

        <FormTextarea
          label="Notes"
          name="notes"
          value={form.notes}
          onChange={handleFormChange}
        />
      </>
    );
  }

  function renderFormFields() {
    if (activeTab === "resources") {
      return (
        <>
          {resourceFields.map(([name, label]) => (
            <FormInput
              key={name}
              label={label}
              name={name}
              type="number"
              min="0"
              step="0.01"
              value={form[name]}
              onChange={handleFormChange}
            />
          ))}

          <FormInput
            label="Currency code (e.g. NGN)"
            name="currency_code"
            value={form.currency_code}
            onChange={handleFormChange}
            placeholder="NGN"
          />
        </>
      );
    }

    if (activeTab === "waste") {
      return (
        <>
          <FormSelect
            label="Waste category"
            name="waste_category"
            value={form.waste_category}
            onChange={handleFormChange}
            required
            options={wasteCategories}
          />

          <FormInput
            label="Generated waste (kg)"
            name="generated_kg"
            type="number"
            min="0"
            step="0.01"
            value={form.generated_kg}
            onChange={handleFormChange}
            required
          />

          <FormInput
            label="Recycled waste (kg)"
            name="recycled_kg"
            type="number"
            min="0"
            step="0.01"
            value={form.recycled_kg}
            onChange={handleFormChange}
          />

          <FormInput
            label="Disposed waste (kg)"
            name="disposed_kg"
            type="number"
            min="0"
            step="0.01"
            value={form.disposed_kg}
            onChange={handleFormChange}
          />

          <FormSelect
            label="Disposal method"
            name="disposal_method"
            value={form.disposal_method}
            onChange={handleFormChange}
            options={disposalMethods}
          />
        </>
      );
    }

    return (
      <>
        <FormInput
          label="Medicine name"
          name="medicine_name"
          value={form.medicine_name}
          onChange={handleFormChange}
          required
        />

        <FormInput
          label="Product code"
          name="product_code"
          value={form.product_code}
          onChange={handleFormChange}
        />

        <FormInput
          label="Batch number"
          name="batch_number"
          value={form.batch_number}
          onChange={handleFormChange}
        />

        <FormSelect
          label="Unit of measure"
          name="unit_of_measure"
          value={form.unit_of_measure}
          onChange={handleFormChange}
          options={medicineUnits}
        />

        {[
          ["opening_quantity", "Opening quantity"],
          ["received_quantity", "Received quantity"],
          ["used_quantity", "Used quantity"],
          ["expired_quantity", "Expired quantity"],
          ["closing_quantity", "Closing quantity"],
          ["reorder_level", "Reorder level"],
          ["unit_cost", "Unit cost"],
        ].map(([name, label]) => (
          <FormInput
            key={name}
            label={label}
            name={name}
            type="number"
            min="0"
            step="0.01"
            value={form[name]}
            onChange={handleFormChange}
          />
        ))}

        <FormInput
          label="Currency code (e.g. NGN)"
          name="currency_code"
          value={form.currency_code}
          onChange={handleFormChange}
          placeholder="NGN"
        />
      </>
    );
  }

  function renderRecordTable(type) {
    const rows = records[type];

    if (rows.length === 0) {
      return (
        <EmptyState message="No records match the selected filters. Add a record to begin tracking this area." />
      );
    }

    return (
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Health system</th>
              <th className="px-4 py-3">Period</th>

              {type === "resources" && (
                <>
                  <th className="px-4 py-3">Electricity (kWh)</th>
                  <th className="px-4 py-3">Diesel (L)</th>
                  <th className="px-4 py-3">Water (m3)</th>
                </>
              )}

              {type === "waste" && (
                <>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Generated (kg)</th>
                  <th className="px-4 py-3">Recycled (kg)</th>
                  <th className="px-4 py-3">Disposed (kg)</th>
                </>
              )}

              {type === "inventory" && (
                <>
                  <th className="px-4 py-3">Medicine</th>
                  <th className="px-4 py-3">Closing stock</th>
                  <th className="px-4 py-3">Expired</th>
                  <th className="px-4 py-3">Stock status</th>
                </>
              )}

              <th className="px-4 py-3">Data quality</th>
              {isAuthenticated && <th className="px-4 py-3">Actions</th>}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {rows.map((record) => {
              const lowStock =
                type === "inventory" &&
                record.reorder_level !== null &&
                record.reorder_level !== "" &&
                numberValue(record.closing_quantity) <=
                  numberValue(record.reorder_level);

              return (
                <tr key={record.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                    {record.system_name || `System ${record.system}`}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {periodLabel(record)}
                  </td>

                  {type === "resources" && (
                    <>
                      <td className="px-4 py-3">
                        {formatNumber(record.electricity_kwh)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.diesel_litres)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.water_m3)}
                      </td>
                    </>
                  )}

                  {type === "waste" && (
                    <>
                      <td className="whitespace-nowrap px-4 py-3 capitalize">
                        {(record.waste_category || "").replaceAll("_", " ")}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.generated_kg)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.recycled_kg)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.disposed_kg)}
                      </td>
                    </>
                  )}

                  {type === "inventory" && (
                    <>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                        {record.medicine_name}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.closing_quantity)}{" "}
                        {record.unit_of_measure}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(record.expired_quantity)}
                      </td>
                      <td className="px-4 py-3">
                        {record.reorder_level === null ? (
                          <span className="text-slate-400">Not set</span>
                        ) : lowStock ? (
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                            Low stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            Above reorder level
                          </span>
                        )}
                      </td>
                    </>
                  )}

                  <td className="px-4 py-3">
                    <QualityLabel value={record.data_quality} />
                  </td>

                  {isAuthenticated && (
  <td className="whitespace-nowrap px-4 py-3">
    <div className="flex items-center gap-2">
      <button
        type="button"
        title="Edit record"
        onClick={() => openEditForm(type, record)}
        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
      >
        <Pencil size={16} />
      </button>

      <button
        type="button"
        title="Delete record"
        onClick={() => handleDelete(type, record.id)}
        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
      >
        <Trash2 size={16} />
      </button>
    </div>
  </td>
)}
                  
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  const selectedTabLabel =
    tabs.find((tab) => tab.id === activeTab)?.label || "Overview";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="RESOURCE EFFICIENCY AND ENVIRONMENTAL PERFORMANCE"
        title="Sustainability & Waste Intelligence"
        subtitle="Record, monitor and analyse energy, water, healthcare waste and medicine inventory across authorised health systems."
      >
        <button
          type="button"
          onClick={refreshSustainability}
          disabled={loading || forecastLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </PageHeader>

      {/* Filters */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">
            Reporting filters
          </h2>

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

        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Health system
            </label>

            <select
              value={systemFilter}
              onChange={(event) =>
                changeFilter(setSystemFilter, event.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All accessible systems</option>

              {systems.map((system) => (
                <option key={system.system_id} value={String(system.system_id)}>
                  {system.system_name} - {system.country_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Reporting year
            </label>

            <input
              type="number"
              min="2000"
              max="2100"
              value={yearFilter}
              onChange={(event) =>
                changeFilter(setYearFilter, event.target.value)
              }
              placeholder="All years"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              Quarter
            </label>

            <select
              value={quarterFilter}
              onChange={(event) =>
                changeFilter(setQuarterFilter, event.target.value)
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="">All quarters</option>
              <option value="1">Quarter 1</option>
              <option value="2">Quarter 2</option>
              <option value="3">Quarter 3</option>
              <option value="4">Quarter 4</option>
            </select>
          </div>
        </div>
      </section>

      {/* Feedback */}

      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {/* Section Tabs */}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setFormOpen(false);
              setError("");
            }}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Summary Cards */}

      {activeTab === "overview" && (
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Electricity consumption"
              value={formatNumber(electricityTotal)}
              suffix="kWh"
              description={`${resourceRecords.length} resource records`}
              icon={Zap}
            />

            <StatCard
              title="Water consumption"
              value={formatNumber(waterTotal)}
              suffix="m3"
              description="Recorded water usage"
              icon={Droplets}
            />

            <StatCard
              title="Waste generated"
              value={formatNumber(wasteGenerated)}
              suffix="kg"
              description={`${wasteRecords.length} waste records`}
              icon={Leaf}
            />

            <StatCard
              title="Low-stock alerts"
              value={lowStockRecords.length}
              description={`${expiredRecords.length} records with expired stock`}
              icon={AlertTriangle}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Electricity consumption trend
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Recorded electricity consumption by reporting quarter.
              </p>

              {electricityChart.length === 0 ? (
                <div className="py-12">
                  <EmptyState message="Enter resource usage records to see electricity trends." />
                </div>
              ) : (
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={electricityChart}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Bar
                        dataKey="electricity"
                        name="Electricity (kWh)"
                        fill="#2563eb"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Waste by category
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Total recorded waste generated for each category.
              </p>

              {wasteChart.length === 0 ? (
                <div className="py-12">
                  <EmptyState message="Enter waste records to see category analysis." />
                </div>
              ) : (
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={wasteChart}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="category"
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={65}
                      />
                      <YAxis />
                      <Tooltip />
                      <Bar
                        dataKey="generated"
                        name="Generated (kg)"
                        fill="#0d9488"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            {/* Diesel consumption trend */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Diesel consumption trend
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Recorded diesel usage by reporting quarter.
              </p>

              {dieselChart.length === 0 ? (
                <div className="py-10">
                  <EmptyState message="No diesel consumption measurements available." />
                </div>
              ) : (
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dieselChart}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Bar
                        dataKey="diesel"
                        name="Diesel (litres)"
                        fill="#d97706"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Water consumption trend */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Water consumption trend
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Recorded water usage by reporting quarter.
              </p>

              {waterChart.length === 0 ? (
                <div className="py-10">
                  <EmptyState message="No water consumption measurements available." />
                </div>
              ) : (
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={waterChart}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Bar
                        dataKey="water"
                        name="Water (m3)"
                        fill="#0891b2"
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* Waste performance indicators */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">Recycling rate</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {recyclingRate === null
                  ? "N/A"
                  : `${formatNumber(recyclingRate)}%`}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Recycled waste / generated waste
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">Disposal rate</p>
              <p className="mt-2 text-2xl font-bold text-blue-700">
                {disposalRate === null
                  ? "N/A"
                  : `${formatNumber(disposalRate)}%`}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Disposed waste / generated waste
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Not classified as recycled or disposed
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-700">
                {formatNumber(wasteUnallocated)} kg
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Recorded generation less recycled and disposed quantities
              </p>
            </div>
          </div>

          {/* Data quality and utility costs */}

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Data quality overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Classification of the sustainability records currently
                displayed.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Total records</p>
                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {qualitySummary.total}
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">Measured</p>
                  <p className="mt-2 text-xl font-bold text-emerald-800">
                    {qualitySummary.measured}
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-xs text-amber-700">Estimated</p>
                  <p className="mt-2 text-xl font-bold text-amber-800">
                    {qualitySummary.estimated}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-900">
                Utility expenditure
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Recorded electricity, diesel and water costs, grouped by
                currency.
              </p>

              {utilityCostGroups.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  No utility cost measurements available.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {utilityCostGroups.map((item) => (
                    <div
                      key={item.currency}
                      className="flex items-center justify-between rounded-lg bg-slate-50 p-3"
                    >
                      <span className="text-sm font-medium text-slate-700">
                        {item.currency}
                      </span>

                      <span className="font-bold text-slate-900">
                        {formatNumber(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Inventory alerts */}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Package className="text-amber-600" size={20} />
              <h2 className="font-semibold text-slate-900">
                Medicine inventory alerts
              </h2>
            </div>

            {lowStockRecords.length === 0 && expiredRecords.length === 0 ? (
              <p className="text-sm text-slate-500">
                No low-stock or expired inventory records are currently
                identified from the selected data.
              </p>
            ) : (
              <div className="space-y-3">
                {lowStockRecords.slice(0, 5).map((item) => (
                  <div
                    key={`low-${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {item.medicine_name}
                      </p>
                      <p className="text-xs text-slate-600">
                        Closing stock: {formatNumber(item.closing_quantity)}{" "}
                        {item.unit_of_measure}
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-amber-700">
                      Reorder level: {formatNumber(item.reorder_level)}
                    </span>
                  </div>
                ))}

                {expiredRecords.slice(0, 5).map((item) => (
                  <div
                    key={`expired-${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {item.medicine_name}
                      </p>
                      <p className="text-xs text-slate-600">
                        Expired quantity: {formatNumber(item.expired_quantity)}{" "}
                        {item.unit_of_measure}
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-red-700">
                      Expired stock recorded
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Medicine expiry and stock discrepancy analysis */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="font-semibold text-slate-900">
                  Medicine inventory analysis
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Expired stock and calculated stock discrepancies for each
                  medicine record.
                </p>
              </div>

              {medicineAnalysis.length === 0 ? (
                <EmptyState message="No medicine inventory records are available." />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Medicine</th>
                        <th className="px-4 py-3">Reporting period</th>
                        <th className="px-4 py-3">Available</th>
                        <th className="px-4 py-3">Expired</th>
                        <th className="px-4 py-3">Expiry rate</th>
                        <th className="px-4 py-3">Stock variance</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {medicineAnalysis.map((item) => (
                        <tr key={item.id}>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                            {item.medicine_name}
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {periodLabel(item)}
                          </td>

                          <td className="px-4 py-3">
                            {formatNumber(item.available_quantity)}{" "}
                            {item.unit_of_measure}
                          </td>

                          <td className="px-4 py-3">
                            {formatNumber(item.expired_quantity)}{" "}
                            {item.unit_of_measure}
                          </td>

                          <td className="px-4 py-3">
                            {item.expired_rate_pct === null
                              ? "N/A"
                              : `${formatNumber(item.expired_rate_pct)}%`}
                          </td>

                          <td
                            className={`px-4 py-3 font-semibold ${
                              Math.abs(item.calculated_stock_variance) > 0.01
                                ? "text-amber-700"
                                : "text-emerald-700"
                            }`}
                          >
                            {formatNumber(item.calculated_stock_variance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-3 text-xs text-slate-500">
                Expiry rate is calculated per medicine record using opening
                stock plus received stock. Stock variance is recorded closing
                quantity minus expected closing quantity. Different medicine
                units are not added together.
              </p>
            </section>
          </section>
        </section>
      )}

      {/* Data Entry Sections */}

      {activeTab !== "overview" && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedTabLabel}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Create, review, update and delete recorded facility data.
              </p>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => openNewForm(activeTab)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Add record
              </button>
            )}
          </div>

          {/* Data Entry Form */}

          {isAuthenticated && formOpen && (
            <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    {editingId ? "Update record" : "New record"}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Enter the actual reporting information for this facility.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Close form"
                >
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {renderCommonFields()}
                  {renderFormFields()}
                </div>

                {activeTab === "inventory" && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-4 text-xs leading-5 text-blue-800">
                    Stock variance is calculated from opening stock, received
                    quantity, used quantity, expired quantity and recorded
                    closing stock. It is not entered manually.
                  </div>
                )}

                {activeTab === "waste" && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-4 text-xs leading-5 text-blue-800">
                    Recycled and disposed quantities together must not exceed
                    the total waste generated.
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving || systems.length === 0}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}

                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update record"
                        : "Save record"}
                  </button>

                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={saving}
                    className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Records Table */}

          {loading ? (
  <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
    <RefreshCw size={18} className="mr-2 animate-spin" />
    Loading records...
  </div>
) : (
  renderRecordTable(activeTab)
)}

{/* Monthly Medicine Consumption */}

{activeTab === "inventory" && (
  <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Monthly Medicine Consumption
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Record medicine usage, available stock and stockout information
          for each month.
        </p>
      </div>

      {isAuthenticated && (
        <button
          type="button"
          onClick={openNewMonthlyForm}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus size={17} />
          Add monthly record
        </button>
      )}
    </div>

    {/* Monthly Form */}

    {isAuthenticated && monthlyFormOpen && (
      <form
        onSubmit={handleMonthlySave}
        className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900">
              {monthlyEditingId
                ? "Update monthly consumption"
                : "New monthly consumption"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter the medicine consumption information for one reporting
              month.
            </p>
          </div>

          <button
            type="button"
            onClick={closeMonthlyForm}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close monthly form"
          >
            <X size={19} />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <FormSelect
            label="Health system"
            name="system"
            value={monthlyForm.system}
            onChange={handleMonthlyFormChange}
            required
            options={[
              ["", "Select health system"],
              ...systems.map((system) => [
                String(system.system_id),
                `${system.system_name} - ${system.country_name}`,
              ]),
            ]}
          />

          <FormInput
            label="Medicine name"
            name="medicine_name"
            value={monthlyForm.medicine_name}
            onChange={handleMonthlyFormChange}
            required
            placeholder="e.g. Paracetamol"
          />

          <FormInput
            label="Product code"
            name="product_code"
            value={monthlyForm.product_code}
            onChange={handleMonthlyFormChange}
            placeholder="Optional"
          />

          <FormSelect
            label="Unit of measure"
            name="unit_of_measure"
            value={monthlyForm.unit_of_measure}
            onChange={handleMonthlyFormChange}
            options={medicineUnits}
          />

          <FormInput
            label="Reporting year"
            name="reporting_year"
            type="number"
            value={monthlyForm.reporting_year}
            onChange={handleMonthlyFormChange}
            required
            min="2000"
          />

          <FormSelect
            label="Reporting month"
            name="reporting_month"
            value={monthlyForm.reporting_month}
            onChange={handleMonthlyFormChange}
            required
            options={[
              ["", "Select month"],
              ...Array.from({ length: 12 }, (_, index) => [
                String(index + 1),
                new Date(2000, index).toLocaleString("en", {
                  month: "long",
                }),
              ]),
            ]}
          />

          <FormInput
            label="Quantity used"
            name="quantity_used"
            type="number"
            value={monthlyForm.quantity_used}
            onChange={handleMonthlyFormChange}
            required
            min="0"
            step="0.01"
          />

          <FormInput
            label="Stock on hand"
            name="stock_on_hand"
            type="number"
            value={monthlyForm.stock_on_hand}
            onChange={handleMonthlyFormChange}
            min="0"
            step="0.01"
          />

          <FormInput
            label="On-order quantity"
            name="on_order_quantity"
            type="number"
            value={monthlyForm.on_order_quantity}
            onChange={handleMonthlyFormChange}
            min="0"
            step="0.01"
          />

          <FormInput
            label="Lead time (days)"
            name="lead_time_days"
            type="number"
            value={monthlyForm.lead_time_days}
            onChange={handleMonthlyFormChange}
            min="0"
          />

          <FormInput
            label="Safety stock quantity"
            name="safety_stock_quantity"
            type="number"
            value={monthlyForm.safety_stock_quantity}
            onChange={handleMonthlyFormChange}
            min="0"
            step="0.01"
          />

          <FormInput
            label="Stockout days"
            name="stockout_days"
            type="number"
            value={monthlyForm.stockout_days}
            onChange={handleMonthlyFormChange}
            min="0"
            max="31"
          />

          <FormSelect
            label="Data quality"
            name="data_quality"
            value={monthlyForm.data_quality}
            onChange={handleMonthlyFormChange}
            options={[
              ["measured", "Measured"],
              ["estimated", "Estimated"],
            ]}
          />

          <FormInput
            label="Source reference"
            name="source_reference"
            value={monthlyForm.source_reference}
            onChange={handleMonthlyFormChange}
            placeholder="Optional source"
          />

          <FormTextarea
            label="Notes"
            name="notes"
            value={monthlyForm.notes}
            onChange={handleMonthlyFormChange}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving || systems.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving
              ? "Saving..."
              : monthlyEditingId
                ? "Update monthly record"
                : "Save monthly record"}
          </button>

          <button
            type="button"
            onClick={closeMonthlyForm}
            disabled={saving}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      </form>
    )}

    {/* Monthly Records Table */}

    {monthlyConsumption.length === 0 ? (
      <EmptyState message="No monthly medicine consumption records match the selected filters." />
    ) : (
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Health system</th>
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3">Medicine</th>
              <th className="px-4 py-3">Quantity used</th>
              <th className="px-4 py-3">Stock on hand</th>
              <th className="px-4 py-3">On order</th>
              <th className="px-4 py-3">Stockout days</th>
              <th className="px-4 py-3">Data quality</th>
              {isAuthenticated && (
                <th className="px-4 py-3">Actions</th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {monthlyConsumption.map((record) => (
              <tr key={record.id} className="hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                  {record.system_name || `System ${record.system}`}
                </td>

                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {new Date(
                    2000,
                    Number(record.reporting_month) - 1,
                  ).toLocaleString("en", {
                    month: "short",
                  })}{" "}
                  {record.reporting_year}
                </td>

                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">
                  {record.medicine_name}
                </td>

                <td className="whitespace-nowrap px-4 py-3">
                  {formatNumber(record.quantity_used)}{" "}
                  {record.unit_of_measure}
                </td>

                <td className="px-4 py-3">
                  {formatNumber(record.stock_on_hand)}
                </td>

                <td className="px-4 py-3">
                  {formatNumber(record.on_order_quantity)}
                </td>

                <td className="px-4 py-3">
                  {record.stockout_days ?? 0}
                </td>

                <td className="px-4 py-3">
                  <QualityLabel value={record.data_quality} />
                </td>

                {isAuthenticated && (
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        title="Edit monthly record"
                        onClick={() => openEditMonthlyForm(record)}
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        title="Delete monthly record"
                        onClick={() => handleMonthlyDelete(record.id)}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}
        </section>
      )}

      {activeTab === "overview" && loading && (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-8 text-sm text-slate-500">
          <RefreshCw size={18} className="mr-2 animate-spin" />
          Updating sustainability data...
        </div>
      )}

      {/* Data quality note */}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
        <div className="mb-1 flex items-center gap-2 font-semibold text-slate-800">
          <Activity size={15} />
          Data quality and interpretation
        </div>
        This dashboard reports only records stored in the sustainability
        database and matching the selected filters. Measured and estimated
        records are labelled separately. Totals are summaries of the selected
        records, not verified environmental performance ratings.
      </div>

      {/* Medicine Stockout Predictions */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Package className="text-blue-600" size={21} />
              <h2 className="font-semibold text-slate-900">
                Medicine Stockout Predictions
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Forecast medicine availability using recorded consumption and
              inventory.
            </p>
          </div>

          {forecastData?.forecast_month && (
            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              Forecast: {forecastData.forecast_month}
            </span>
          )}
        </div>

        {forecastLoading ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-500">
            <RefreshCw size={18} className="mr-2 animate-spin" />
            Analysing medicine inventory...
          </div>
        ) : forecastError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {forecastError}
          </div>
        ) : !forecastData || forecastData.total_medicines === 0 ? (
          <EmptyState message="No medicine inventory records are available for stockout analysis." />
        ) : (
          <>
            {/* Forecast summary cards */}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
              {[
                {
                  label: "Medicines analysed",
                  value: forecastData.total_medicines,
                  style: "bg-slate-50 text-slate-900",
                },
                {
                  label: "Forecasts available",
                  value: forecastData.forecast_available,
                  style: "bg-emerald-50 text-emerald-800",
                },
                {
                  label: "Insufficient history",
                  value: forecastData.insufficient_history,
                  style: "bg-amber-50 text-amber-800",
                },
                {
                  label: "High risk",
                  value: forecastData.high_risk,
                  style: "bg-red-50 text-red-800",
                },
                {
                  label: "Medium risk",
                  value: forecastData.medium_risk,
                  style: "bg-orange-50 text-orange-800",
                },
                {
                  label: "Low risk",
                  value: forecastData.low_risk,
                  style: "bg-blue-50 text-blue-800",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-xl p-4 ${item.style}`}
                >
                  <p className="text-xs font-medium opacity-80">{item.label}</p>
                  <p className="mt-2 text-2xl font-bold">{item.value ?? 0}</p>
                </div>
              ))}
            </div>

            {/* Forecast results table */}

            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-max w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Medicine</th>
                    <th className="px-4 py-3">Health system</th>
                    <th className="px-4 py-3">Available stock</th>
                    <th className="px-4 py-3">Monthly usage</th>
                    <th className="px-4 py-3">Forecast usage</th>
                    <th className="px-4 py-3">History</th>
                    <th className="px-4 py-3">Data quality</th>
                    <th className="px-4 py-3">Reorder quantity</th>
                    <th className="px-4 py-3">Days until stockout</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Forecast status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {forecastData.results.map((item, index) => (
                    <tr key={`${item.system_id}-${item.product_code}-${index}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {item.medicine_name}
                        {item.product_code && (
                          <p className="text-xs font-normal text-slate-400">
                            {item.product_code}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {item.system_name}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {formatNumber(item.available_stock)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {item.average_monthly_consumption == null
                          ? "N/A"
                          : formatNumber(item.average_monthly_consumption)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-medium text-blue-700">
                        {item.forecast_consumption == null
                          ? "N/A"
                          : formatNumber(item.forecast_consumption)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {item.history_months_available ?? 0}/6 months
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.data_quality === "measured"
                              ? "bg-emerald-50 text-emerald-700"
                              : item.data_quality === "estimated"
                                ? "bg-amber-50 text-amber-700"
                                : item.data_quality === "mixed"
                                  ? "bg-purple-50 text-purple-700"
                                  : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {(item.data_quality || "unknown").replaceAll(
                            "_",
                            " ",
                          )}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {item.recommended_reorder_quantity == null
                          ? "N/A"
                          : formatNumber(item.recommended_reorder_quantity)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {item.estimated_days_until_stockout == null
                          ? "N/A"
                          : `${formatNumber(item.estimated_days_until_stockout)} days`}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            item.risk_level === "high"
                              ? "bg-red-50 text-red-700"
                              : item.risk_level === "medium"
                                ? "bg-orange-50 text-orange-700"
                                : item.risk_level === "low"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {(item.risk_level || "unknown").replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className="text-xs font-medium text-slate-600">
                          {(item.forecast_status || "unknown").replaceAll(
                            "_",
                            " ",
                          )}
                        </span>

                        {item.forecast_message && (
                          <p className="mt-1 max-w-xs text-xs text-amber-700">
                            {item.forecast_message}
                          </p>
                        )}

                        {item.reorder_message && (
                          <p className="mt-1 max-w-xs text-xs text-slate-500">
                            {item.reorder_message}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Interpretation notice */}

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <p>
                Forecasts are estimates based on recorded monthly consumption
                and available inventory. Data quality identifies whether the
                consumption history is measured, estimated, or mixed.
                Insufficient-history records are not assigned stockout dates or
                risk classifications. Reorder quantities are only calculated
                when lead time and safety stock information are available.
                Verify stock and supply conditions before making procurement
                decisions.
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
