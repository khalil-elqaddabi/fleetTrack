import { useState } from "react";
import AuthLayout from "../components/layout/AuthLayout";
import { AlertBanner } from "../components/common/UI";
import { uiClasses } from "../components/common/uiClasses";

function RegisterPage({ onRegister, loading, error, onShowLogin }) {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onRegister(formData);
  };

  return (
    <AuthLayout
      headline="Create your fleet account"
      subtitle="Register an account to access assigned trips, vehicle status, and operational records."
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Create account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Join FleetTrackPRO today
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="firstName" className={uiClasses.label}>
              First Name
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              placeholder="Enter your first name"
              value={formData.firstName}
              onChange={handleChange}
              required
              className={uiClasses.input}
            />
          </div>

          <div>
            <label htmlFor="lastName" className={uiClasses.label}>
              Last Name
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              placeholder="Enter your last name"
              value={formData.lastName}
              onChange={handleChange}
              required
              className={uiClasses.input}
            />
          </div>
        </div>

        <div>
          <label htmlFor="registerEmail" className={uiClasses.label}>
            Work Email
          </label>
          <input
            id="registerEmail"
            name="email"
            type="email"
            placeholder="name@company.com"
            value={formData.email}
            onChange={handleChange}
            required
            className={uiClasses.input}
          />
        </div>

        <div>
          <label htmlFor="registerPassword" className={uiClasses.label}>
            Password
          </label>
          <input
            id="registerPassword"
            name="password"
            type="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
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
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-5 text-center">
        <p className="text-sm text-slate-600">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onShowLogin}
            className="font-medium text-blue-700 hover:text-blue-800 hover:underline"
          >
            Sign In
          </button>
        </p>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
