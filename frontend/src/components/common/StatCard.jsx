export default function StatCard({ title, value, suffix = "", description, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}<span className="ml-1 text-sm font-medium text-slate-500">{suffix}</span>
          </h3>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>
        {Icon && <div className="rounded-xl bg-blue-50 p-3 text-blue-700"><Icon size={21} /></div>}
      </div>
    </div>
  );
}
