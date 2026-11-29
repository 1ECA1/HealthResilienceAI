import { formatNumber } from "../../utils/data";
import SectionTitle from "../common/SectionTitle";

export default function WorkforceIndicators({ workforce = {} }) {
  const items = [
    { name: "Doctors per 1,000", value: workforce.avg_doctors, max: 10 },
    { name: "Nurses per 1,000", value: workforce.avg_nurses, max: 15 },
    { name: "Vacancy rate", value: workforce.avg_vacancy, suffix: "%", max: 20 },
    { name: "Burnout index", value: workforce.avg_burnout, max: 100 },
  ];
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <SectionTitle title="Workforce intelligence" subtitle="Average workforce indicators" />
      <div className="mt-6 space-y-6">
        {items.map((item) => (
          <div key={item.name}>
            <div className="mb-2 flex justify-between gap-3 text-sm">
              <span className="text-slate-500">{item.name}</span>
              <span className="font-bold text-slate-900">{formatNumber(item.value)}{item.suffix || ""}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, Math.max(0, (Number(item.value) || 0) / item.max * 100))}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
