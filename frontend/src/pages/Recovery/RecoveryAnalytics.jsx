import { useOutletContext } from "react-router-dom";
import PageHeader from "../../components/common/PageHeader";
import RecoveryChart from "../../components/dashboard/RecoveryChart";
import { formatNumber } from "../../utils/data";
import StatCard from "../../components/common/StatCard";
import { Activity, Clock3, Stethoscope } from "lucide-react";

export default function RecoveryAnalytics() {
  const { recovery } = useOutletContext();
  const rows = recovery?.pandemic_recovery || [];
  const post = rows.find((row) => row.date__pandemic_phase === "Post-Pandemic") || {};
  return (
    <>
      <PageHeader title="Pandemic recovery analytics" subtitle="Compare healthcare performance across the pandemic phases in the dataset." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Post-pandemic ICU occupancy" value={formatNumber(post.avg_icu_occupancy)} suffix="%" description="Average in post-pandemic phase" icon={Activity} />
        <StatCard title="Post-pandemic ED performance" value={formatNumber(post.avg_ed_performance)} suffix="%" description="Emergency four-hour performance" icon={Clock3} />
        <StatCard title="Post-pandemic waiting time" value={formatNumber(post.avg_elective_wait)} suffix=" weeks" description="Average elective wait" icon={Stethoscope} />
      </div>
      <RecoveryChart data={rows} />
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-500">
        Phase comparisons are descriptive. They do not establish that the pandemic alone caused observed changes.
      </div>
    </>
  );
}
