import { LoaderCircle } from "lucide-react";

export default function Loading({ message = "Loading healthcare intelligence..." }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-slate-500">
      <LoaderCircle size={32} className="animate-spin text-blue-600" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
