import { useState } from "react";
import { Activity, Eye, EyeOff, LockKeyhole, User } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(
  import.meta.env.DEV ? "Alexone" : ""
);
  const [password, setPassword] = useState("");

  
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ username, password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to log in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">

        <div className="hidden flex-col justify-between bg-blue-700 p-12 text-white lg:flex">
          <div>
            <div className="mb-10 flex items-center gap-3">
              <div className="rounded-xl bg-white/15 p-3">
                <Activity size={30} />
              </div>
              <div>
                <h1 className="text-xl font-bold">HealthResilience AI</h1>
                <p className="text-sm text-blue-100">
                  Healthcare Intelligence Platform
                </p>
              </div>
            </div>

            <h2 className="text-4xl font-bold leading-tight">
              Better healthcare decisions through intelligent analytics.
            </h2>

            <p className="mt-6 leading-7 text-blue-100">
              Monitor healthcare capacity, understand workforce pressure,
              compare health systems and explore experimental AI predictions.
            </p>
          </div>

          <p className="text-xs text-blue-200">
            Synthetic dataset · Experimental AI analytics
          </p>
        </div>

        <div className="flex items-center justify-center p-7 sm:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <div className="mb-3 inline-flex rounded-xl bg-blue-100 p-3 text-blue-700">
                <Activity size={28} />
              </div>
              <h1 className="text-xl font-bold text-slate-900">
                HealthResilience AI
              </h1>
            </div>

            <h2 className="text-3xl font-bold text-slate-900">
              Welcome back
            </h2>

           <p className="mt-2 text-sm text-slate-500">
  Sign in using the review account provided below.
</p>

<div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
  <div className="mb-2 flex items-center gap-2 text-sm font-bold text-blue-800">
    <User size={17} />
    Hackathon Review Account
  </div>

  <div className="space-y-2 text-sm text-slate-700">
    <p>
      <span className="font-semibold">Username:</span> Alexone
    </p>
    <p>
      <span className="font-semibold">Password:</span> Alexonedata@#$
    </p>
  </div>
</div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Username
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500">
                  <User size={19} className="text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    autoComplete="username"
                    required
                    className="w-full py-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-blue-500">
                  <LockKeyhole size={19} className="text-slate-400" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full py-3.5 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="mt-8 text-center text-xs text-slate-400">
              Account access is managed by the platform administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}