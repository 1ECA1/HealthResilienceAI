import { Link } from "react-router-dom";

export default function NotFound() {
  return <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center"><h1 className="text-3xl font-bold text-slate-900">Page not found</h1><p className="mt-2 text-slate-500">The page you requested does not exist.</p><Link to="/" className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white">Return to overview</Link></div>;
}
