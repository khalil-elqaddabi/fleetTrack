import { Link, useLocation } from "react-router-dom";
import { AlertCircleIcon, ShieldAlertIcon } from "../components/common/Icons";
import { AlertBanner } from "../components/common/UI";
import { uiClasses } from "../components/common/uiClasses";

export function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center sm:p-8">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-700">
          <ShieldAlertIcon className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">
          Accès refusé
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Votre rôle ne permet pas d’ouvrir cette page.
        </p>
        <Link className={`${uiClasses.btnPrimary} mt-6`} to="/">
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}

export function NotFoundPage({
  title = "Page introuvable",
  message = "Cette adresse ne correspond à aucune page.",
}) {
  const location = useLocation();
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center sm:p-8">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-slate-700">
          <AlertCircleIcon className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <Link className={`${uiClasses.btnPrimary} mt-6`} to="/">
          Retour à l’accueil
        </Link>
        <span className="sr-only">{location.pathname}</span>
      </div>
    </main>
  );
}

export function ErrorMessage({ error }) {
  if (!error) return null;
  const label =
    error.status === 403
      ? "Accès refusé."
      : error.status === 404
        ? "Introuvable."
        : error.message || "Une erreur est survenue.";
  return (
    <AlertBanner variant="error" role="alert">
      <p className="font-medium">{label}</p>
      {error.status === 429 && error.retryAfter && (
        <p className="mt-1 text-xs text-red-700">
          Quota atteint. Retry-After : {error.retryAfter}
        </p>
      )}
      {error.requestId && (
        <p className="mt-1 text-xs text-red-700">
          Référence de requête : {error.requestId}
        </p>
      )}
    </AlertBanner>
  );
}
