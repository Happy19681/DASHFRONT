import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "@/features/auth/useAuth";

const inputClass = "mt-1.5 h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-500/15";

function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const returnTo = location.state?.from?.pathname ?? "/";

  if (isLoading) {
    return (
      <main className="grid min-h-svh place-items-center bg-background px-6 text-sm text-muted-foreground">
        Checking your sign-in…
      </main>
    );
  }

  if (isAuthenticated) return <Navigate replace to={returnTo} />;

  async function submitLogin(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(returnTo, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-10 text-foreground">
      <section aria-labelledby="login-title" className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 grid size-12 place-items-center rounded-xl bg-gray-900 text-white">
          <KeyRound aria-hidden="true" size={21} />
        </div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">Dashboard</p>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900" id="login-title">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-gray-600">Use your administrator email and password to open the dashboard.</p>

        {error && <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

        <form className="mt-6 space-y-4" onSubmit={submitLogin}>
          <label className="block text-sm font-medium text-gray-700">
            Email address
            <input
              autoComplete="username"
              className={inputClass}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Password
            <input
              autoComplete="current-password"
              className={inputClass}
              maxLength={128}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-wait disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            <ShieldCheck aria-hidden="true" size={17} />
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-center text-xs leading-5 text-gray-500">Public registration is off. The site owner configures the administrator account.</p>
      </section>
    </main>
  );
}

export default LoginPage;
