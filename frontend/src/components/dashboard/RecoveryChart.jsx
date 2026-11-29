import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import SectionTitle from "../common/SectionTitle";

export default function RecoveryChart({ data = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <SectionTitle title="Pandemic recovery analytics" subtitle="Performance across the four pandemic phases" />
      <div className="mt-5 h-72">
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date__pandemic_phase" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="avg_icu_occupancy" name="ICU occupancy" fill="#2563eb" radius={[5, 5, 0, 0]} />
              <Bar dataKey="avg_ed_performance" name="ED performance" fill="#16a34a" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <div className="flex h-full items-center justify-center text-sm text-slate-500">No recovery data available.</div>}
      </div>
    </section>
  );
}
