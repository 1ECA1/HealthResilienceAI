import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import SectionTitle from "../common/SectionTitle";

export default function CapacityChart({ data = [], compact = false }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <SectionTitle
        title="Healthcare capacity"
        subtitle="Quarterly ICU occupancy across the available dataset"
      />
      <div className={`mt-5 ${compact ? "h-64" : "h-80"}`}>
        {data.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="icuGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date__year_quarter" tick={{ fontSize: 10 }} interval={compact ? 5 : 2} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area type="monotone" dataKey="icu_occupancy" name="ICU occupancy" stroke="#2563eb" fill="url(#icuGradient)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        ) : <div className="flex h-full items-center justify-center text-sm text-slate-500">No capacity trend data available.</div>}
      </div>
    </section>
  );
}
