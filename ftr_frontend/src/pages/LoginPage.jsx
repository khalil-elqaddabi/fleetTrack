import { useState } from "react";
import AuthLayout from "../components/layout/AuthLayout";
import { AlertBanner } from "../components/common/UI";
import { uiClasses } from "../components/common/uiClasses";

function LoginPage({ onLogin, loading, error, onShowRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    onLogin({ email, password });
  };

  return (
    <AuthLayout
      headline="Fleet operations workspace"
      subtitle="Sign in to access dispatch schedules, vehicle maintenance logs, and mission reports."
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Welcome back
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Sign in to continue to FleetTrackPRO
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={uiClasses.label}>
            Work Email
          </label>
          <input
            id="email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className={uiClasses.input}
          />
        </div>

        <div>
          <label htmlFor="password" className={uiClasses.label}>
            Password
          </label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            className={uiClasses.input}
          />
        </div>

        {error && (
          <AlertBanner variant="error" role="alert">
            {error}
          </AlertBanner>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`${uiClasses.btnPrimary} w-full py-2.5`}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-5 text-center">
        <p className="text-sm text-slate-600">
          Don't have an account?{" "}
          <button
            type="button"
            onClick={onShowRegister}
            className="font-medium text-blue-700 hover:text-blue-800 hover:underline"
          >
            Sign Up
          </button>
        </p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
