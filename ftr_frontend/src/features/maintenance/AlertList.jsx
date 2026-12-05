import { memo } from "react";
import { EmptyState, StatusBadge } from "../../components/common/UI";

function AlertList({
  alerts,
  onSelectAlert,
  selectedId,
  density = "comfortable",
}) {
  if (!alerts.length) {
    return <EmptyState title="Aucune alerte pour ces critères." />;
  }

  return (
    <ul className="space-y-2">
      {alerts.map((alert) => {
        const id = alert._id || alert.id;
        const selected = selectedId === id;
        const severityLabel =
          alert.severity || alert.criticality || alert.status || "Non classée";
        const resourceLabel =
          alert.camionId?.registrationNumber ||
          alert.remorqueId?.registrationNumber ||
          alert.resourceName ||
          alert.resourceId ||
          "Ressource non précisée";

        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelectAlert(id)}
              aria-pressed={selected}
              className={`w-full rounded-lg border text-left transition-colors ${
                density === "compact" ? "p-2" : "p-4"
              } ${
                selected
                  ? "border-blue-500 bg-blue-50/50"
                  : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-900">
                  {alert.title || alert.message || alert.type || "Alerte"}
                </span>
                <span className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge value={severityLabel} />
                  {alert.blocking !== undefined && (
                    <StatusBadge
                      value={alert.blocking ? "bloquante" : "informative"}
                    >
                      {alert.blocking ? "Bloquante" : "Informative"}
                    </StatusBadge>
                  )}
                </span>
              </div>
              <span className="mt-1 block font-mono text-xs text-slate-500">
                {resourceLabel}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default memo(AlertList);
