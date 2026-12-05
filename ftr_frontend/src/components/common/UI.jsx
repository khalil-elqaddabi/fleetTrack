import { Link } from "react-router-dom";
import { AlertCircleIcon, CheckCircleIcon, ChevronLeftIcon, InfoIcon } from "./Icons";

const statusToneMap = {
  available: "border-emerald-200 bg-emerald-50 text-emerald-800",
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  terminé: "border-emerald-200 bg-emerald-50 text-emerald-800",
  installed: "border-blue-200 bg-blue-50 text-blue-800",
  in_progress: "border-blue-200 bg-blue-50 text-blue-800",
  "en cours": "border-blue-200 bg-blue-50 text-blue-800",
  admin: "border-blue-200 bg-blue-50 text-blue-800",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  maintenance: "border-amber-200 bg-amber-50 text-amber-800",
  "à faire": "border-amber-200 bg-amber-50 text-amber-800",
  worn: "border-red-200 bg-red-50 text-red-800",
  suspended: "border-red-200 bg-red-50 text-red-800",
  bloquante: "border-red-200 bg-red-50 text-red-800",
  archived: "border-slate-200 bg-slate-100 text-slate-600",
  inactive: "border-slate-200 bg-slate-100 text-slate-600",
  informative: "border-slate-200 bg-slate-100 text-slate-700",
  chauffeur: "border-slate-200 bg-slate-100 text-slate-700",
};

export function StatusBadge({ value, children, className = "" }) {
  const key = String(value ?? children ?? "").toLowerCase();
  const tone = statusToneMap[key] || "border-slate-200 bg-slate-100 text-slate-700";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tone} ${className}`}
    >
      {children ?? value}
    </span>
  );
}

export function BackLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
    >
      <ChevronLeftIcon className="h-4 w-4" />
      <span>{children}</span>
    </Link>
  );
}

export function PageHeader({ title, subtitle, backTo, backLabel, actions }) {
  return (
    <div className="space-y-3">
      {backTo && <BackLink to={backTo}>{backLabel}</BackLink>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

const bannerVariants = {
  error: {
    container: "border-red-200 bg-red-50 text-red-800",
    Icon: AlertCircleIcon,
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircleIcon,
  },
  info: {
    container: "border-blue-200 bg-blue-50 text-blue-900",
    Icon: InfoIcon,
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-900",
    Icon: AlertCircleIcon,
  },
};

export function AlertBanner({ variant = "info", role, children, className = "" }) {
  const { container, Icon } = bannerVariants[variant] || bannerVariants.info;
  return (
    <div
      role={role}
      className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function LoadingState({ label = "Chargement…", className = "" }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={`text-sm font-medium text-slate-500 ${className}`}
    >
      {label}
    </p>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-6 py-8 text-center">
      <p className="text-sm font-medium text-slate-800">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
