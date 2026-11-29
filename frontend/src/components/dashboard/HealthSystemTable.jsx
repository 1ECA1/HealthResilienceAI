import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import SectionTitle from "../common/SectionTitle";

export default function HealthSystemTable({ systems = [], limit = 8 }) {
  const [searchTerm, setSearchTerm] = useState("");
  const filtered = useMemo(() => systems.filter((system) => {
    const name = system.system_name || system.name || "";
    const country = system.country_name || system.country || "";
    return `${name} ${country}`.toLowerCase().includes(searchTerm.toLowerCase());
  }), [systems, searchTerm]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <SectionTitle title="Health systems explorer" subtitle={`${systems.length} systems available in the dataset`} />
        <div className="relative">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search systems..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 sm:w-64" />
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[550px] text-left text-sm">
          <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th className="pb-3 font-semibold">Health system</th><th className="pb-3 font-semibold">Country</th><th className="pb-3 font-semibold">Area type</th><th className="pb-3 font-semibold">Hospitals</th>
          </tr></thead>
          <tbody>{filtered.slice(0, limit).map((system, index) => (
            <tr key={system.system_id || index} className="border-b border-slate-50 last:border-0">
              <td className="py-4 font-semibold text-slate-800">{system.system_name || system.name || "Unnamed system"}</td>
              <td className="py-4 text-slate-500">{system.country_name || system.country || "—"}</td>
              <td className="py-4 text-slate-500">{system.area_type || "—"}</td>
              <td className="py-4 text-slate-700">{system.hospitals_count ?? "—"}</td>
            </tr>
          ))}</tbody>
        </table>
        {filtered.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No matching health systems found.</p>}
      </div>
    </section>
  );
}
