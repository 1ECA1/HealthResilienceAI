import { useOutletContext } from "react-router-dom";
import { BedDouble, Activity, Clock3, Stethoscope } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import CapacityChart from "../../components/dashboard/CapacityChart";
import { formatNumber } from "../../utils/data";

export default function CapacityAnalytics() {
  const { overview, capacity } = useOutletContext();
  const p = overview?.performance || {};
  return (
    <>
      <PageHeader title="Capacity analytics" subtitle="Explore hospital capacity, ICU pressure, emergency performance and waiting times." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Beds per 1,000" value={formatNumber(p.avg_beds)} description="Average bed availability" icon={BedDouble} />
        <StatCard title="ICU occupancy" value={formatNumber(p.avg_icu_occupancy)} suffix="%" description="Average recorded occupancy" icon={Activity} />
        <StatCard title="ED performance" value={formatNumber(p.avg_ed_performance)} suffix="%" description="Four-hour performance" icon={Clock3} />
        <StatCard title="Elective waiting" value={formatNumber(p.avg_elective_wait)} suffix=" weeks" description="Average waiting time" icon={Stethoscope} />
      </div>
      <CapacityChart data={capacity?.quarterly_trend || []} />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-500">
        These indicators describe the supplied synthetic dataset. They are system-level analytical measures, not live hospital bed availability.
      </div>
    </>
  );
}
