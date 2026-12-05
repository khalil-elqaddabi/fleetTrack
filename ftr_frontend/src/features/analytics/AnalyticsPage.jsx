import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useOutletContext } from "react-router-dom";
import { selectTableDensity } from "../ui/uiSlice";
import {
  ecoQuery,
  financialQuery,
  tiresQuery,
  utilizationQuery,
} from "./queries";
import RetryAfterButton from "../../components/RetryAfterButton";
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const notes = [
  "scoreAssumptions",
  "scoreFormula",
  "measurementNote",
  "financialMetricsUnavailableReason",
  "emissionsNote",
  "metricNote",
];

const titleFor = (key) =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());

const units = {
  totalDistance: "km",
  totalFuelConsumed: "L",
  averageConsumptionLPer100Km: "L/100 km",
  co2TonnesEstimate: "tonnes CO₂ (estimated)",
  plannedMissionHours: "h",
  fleetCalendarHours: "h",
  scheduledUtilizationPercent: "%",
  installationMileage: "km",
  currentMileage: "km",
  wearThreshold: "km",
  measuredMileageSinceInstallation: "km",
  measuredWearPercent: "%",
  ecoScore: "points",
};

function rowsFor(result) {
  const data = result?.data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return [data];
  return [];
}

function AnalyticsCard({ title, query, density }) {
  const rows = rowsFor(query.data);
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row || {})))];
  const cellPad = density === "compact" ? "py-1.5" : "py-3";

  return (
    <section className={`${uiClasses.card} flex flex-col overflow-hidden`}>
      <div className={uiClasses.cardHeader}>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {query.data && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {query.data.count ?? rows.length} ligne(s)
            </span>
          )}
        </div>
        <RetryAfterButton
          error={query.error && { ...query.error, failedAt: query.errorUpdatedAt }}
          disabled={query.isFetching}
          onClick={() => query.refetch()}
          className={uiClasses.btnRowAction}
        >
          {query.isFetching ? "Actualisation…" : "Réessayer"}
        </RetryAfterButton>
      </div>

      <div className="flex-1 space-y-4 p-5">
        {query.isPending && !query.data && <LoadingState />}

        {query.isError && (
          <AlertBanner variant="error" role="alert">
            <p className="font-medium">{query.error.message}</p>
            {query.error.status === 429 && (
              <p className="mt-1 text-xs">
                Quota temporaire atteint. Réessayez après le délai indiqué par
                le serveur
                {query.error.retryAfter ? ` (${query.error.retryAfter})` : ""}.
              </p>
            )}
          </AlertBanner>
        )}

        {query.data && (
          <>
            {rows.length === 0 ? (
              <EmptyState title="Aucune donnée mesurée pour cette vue." />
            ) : (
              <div className={`${uiClasses.tableWrapper} rounded-md border border-slate-200`}>
                <table className={uiClasses.table}>
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th scope="col" key={column} className={uiClasses.th}>
                          {titleFor(column)}
                          {units[column] ? ` (${units[column]})` : ""}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr
                        key={
                          row._id ||
                          row.chauffeurId ||
                          row.serialNumber ||
                          row.month ||
                          index
                        }
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        {columns.map((column) => (
                          <td
                            key={column}
                            className={`${uiClasses.td} ${cellPad} tabular-nums`}
                          >
                            {row[column] === null || row[column] === undefined
                              ? "Non disponible"
                              : typeof row[column] === "object"
                                ? JSON.stringify(row[column])
                                : String(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(notes.some((key) => query.data?.[key]) ||
              query.data?.financialMetricsAvailable === false) && (
              <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
                {notes
                  .filter((key) => query.data?.[key])
                  .map((key) => (
                    <p key={key}>{query.data[key]}</p>
                  ))}
                {query.data?.financialMetricsAvailable === false && (
                  <p className="font-medium text-slate-800">
                    Coûts et rentabilité indisponibles :{" "}
                    {query.data.financialMetricsUnavailableReason ||
                      "non fournis par l’API."}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default function AnalyticsPage() {
  const { session } = useOutletContext();
  const density = useSelector(selectTableDensity);
  const [filters, setFilters] = useState({ startDate: "", endDate: "" });

  const eco = useQuery(ecoQuery(session.scope, session.accessToken));
  const tires = useQuery(tiresQuery(session.scope, session.accessToken));
  const financial = useQuery(
    financialQuery(session.scope, session.accessToken, filters),
  );
  const utilization = useQuery(
    utilizationQuery(session.scope, session.accessToken),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analyses de flotte"
        subtitle="Indicateurs mesurés sur les trajets, les pneumatiques et l’utilisation."
      />

      <form
        className={`${uiClasses.card} flex flex-wrap items-end gap-4 p-4`}
        onSubmit={(event) => event.preventDefault()}
      >
        {[
          ["startDate", "Du"],
          ["endDate", "Au"],
        ].map(([name, label]) => (
          <label key={name} className={uiClasses.label}>
            {label}
            <input
              type="date"
              value={filters[name]}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  [name]: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
        ))}
      </form>

      <div className="grid gap-5 xl:grid-cols-2">
        <AnalyticsCard
          title="Éco-conduite des chauffeurs"
          query={eco}
          density={density}
        />
        <AnalyticsCard
          title="Santé des pneus"
          query={tires}
          density={density}
        />
        <AnalyticsCard
          title="Finances et empreinte ESG"
          query={financial}
          density={density}
        />
        <AnalyticsCard
          title="Utilisation de la flotte"
          query={utilization}
          density={density}
        />
      </div>
    </div>
  );
}
