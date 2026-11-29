import { useOutletContext } from "react-router-dom";
import { Activity, Building2, Stethoscope, Users } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import WorkforceIndicators from "../../components/dashboard/WorkforceIndicators";
import { formatNumber } from "../../utils/data";

export default function WorkforceIntelligence() {
  const { overview } = useOutletContext();
  const w = overview?.workforce || {};
  return (
    <>
      <PageHeader title="Workforce intelligence" subtitle="Understand healthcare staffing availability and workforce pressure." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Doctors per 1,000" value={formatNumber(w.avg_doctors)} description="Average doctor density" icon={Stethoscope} />
        <StatCard title="Nurses per 1,000" value={formatNumber(w.avg_nurses)} description="Average nurse density" icon={Users} />
        <StatCard title="Vacancy rate" value={formatNumber(w.avg_vacancy)} suffix="%" description="Average reported vacancy" icon={Building2} />
        <StatCard title="Burnout index" value={formatNumber(w.avg_burnout)} description="Reported burnout index" icon={Activity} />
      </div>
      <div className="max-w-3xl"><WorkforceIndicators workforce={w} /></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-500">
        Workforce indicators are aggregated dataset measures. They should not be interpreted as real-time staffing rosters or individual staff assessments.
      </div>
    </>
  );
}
