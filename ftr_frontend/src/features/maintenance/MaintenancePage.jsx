import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { getRemorques, getTrucks } from "../../services/fleetService";
import { privateKeys } from "../../app/queryKeys";
import { selectTableDensity } from "../ui/uiSlice";
import { isActiveSessionScope } from "../../app/sessionScope";
import AlertList from "./AlertList";
import RetryAfterButton from "../../components/RetryAfterButton";
import {
  maintenanceQuery,
  maintenanceRulesQuery,
  maintenanceCheckQuery,
} from "./queries";
import {
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
  createMaintenanceRule,
  updateMaintenanceRule,
  deleteMaintenanceRule,
} from "./api";
import { InfoIcon, RefreshIcon, SearchIcon } from "../../components/common/Icons";
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const getId = (item) => item._id || item.id;
const unresolvedStatuses = new Set(["pending", "in_progress"]);
const resourceForRecord = (record) => {
  const camionId =
    record?.camionId?._id || record?.camionId?.id || record?.camionId;
  const remorqueId =
    record?.remorqueId?._id || record?.remorqueId?.id || record?.remorqueId;
  if (camionId) return { type: "CAMION", id: String(camionId) };
  if (remorqueId) return { type: "REMORQUE", id: String(remorqueId) };
  return null;
};

const defaultRecord = {
  resourceType: "CAMION",
  resourceId: "",
  type: "",
  status: "pending",
  mileageAtMaintenance: "",
  description: "",
  maintenanceDate: "",
  nextMaintenanceDate: "",
};

const defaultRule = {
  resourceType: "CAMION",
  maintenanceType: "",
  intervalKm: "",
  isActive: true,
};

export default function MaintenancePage() {
  const { session, onLogout } = useOutletContext();
  const queryClient = useQueryClient();
  const density = useSelector(selectTableDensity);
  const [params, setParams] = useSearchParams();
  const severity = params.get("severity") || "";
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [recordDraft, setRecordDraft] = useState(defaultRecord);
  const [ruleDraft, setRuleDraft] = useState(defaultRule);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [notice, setNotice] = useState("");
  const scopeKeys = privateKeys(session.scope);

  const recordsQuery = useQuery(
    maintenanceQuery(session.scope, session.accessToken),
  );
  const rulesQuery = useQuery(
    maintenanceRulesQuery(session.scope, session.accessToken),
  );
  const trucksQuery = useQuery({
    queryKey: scopeKeys.fleet.trucks,
    queryFn: ({ signal }) => getTrucks(session.accessToken, { signal }),
  });
  const trailersQuery = useQuery({
    queryKey: scopeKeys.fleet.trailers,
    queryFn: ({ signal }) => getRemorques(session.accessToken, { signal }),
  });
  const [checkedResource, setCheckedResource] = useState(null);
  const checkQuery = useQuery(
    maintenanceCheckQuery(
      session.scope,
      checkedResource?.type,
      checkedResource?.id,
      session.accessToken,
    ),
  );

  const records = useMemo(
    () => recordsQuery.data?.maintenances || [],
    [recordsQuery.data],
  );
  const rules = rulesQuery.data?.rules || [];
  const trucks = trucksQuery.data?.camions || [];
  const trailers = trailersQuery.data?.remorques || [];

  const mutation = useMutation({
    mutationFn: async ({ kind, operation, id, body }) => {
      if (kind === "record") {
        if (operation === "create")
          return createMaintenance(body, session.accessToken);
        if (operation === "update")
          return updateMaintenance(id, body, session.accessToken);
        return deleteMaintenance(id, session.accessToken);
      }
      if (operation === "create")
        return createMaintenanceRule(body, session.accessToken);
      if (operation === "update")
        return updateMaintenanceRule(id, body, session.accessToken);
      return deleteMaintenanceRule(id, session.accessToken);
    },
    onSuccess: async (_result, variables) => {
      if (!isActiveSessionScope(session.scope)) return;
      setNotice(
        variables.kind === "record"
          ? "La maintenance est confirmée par le serveur."
          : "La règle est confirmée par le serveur.",
      );
      await queryClient.invalidateQueries({
        queryKey:
          variables.kind === "record"
            ? scopeKeys.maintenance.records
            : scopeKeys.maintenance.rules,
      });
      if (variables.kind === "rule") {
        await queryClient.invalidateQueries({
          queryKey: scopeKeys.maintenance.all,
        });
      }
      if (variables.kind === "record" && variables.id) {
        await queryClient.invalidateQueries({
          queryKey: scopeKeys.maintenance.detail(variables.id),
        });
      }
      if (variables.kind === "record") {
        const previous = variables.recordSnapshot;
        const next =
          variables.operation === "delete"
            ? null
            : { ...previous, ...variables.body };
        const changesUnresolvedState =
          variables.operation === "create"
            ? unresolvedStatuses.has(next?.status)
            : variables.operation === "delete"
              ? unresolvedStatuses.has(previous?.status)
              : unresolvedStatuses.has(previous?.status) !==
                  unresolvedStatuses.has(next?.status) ||
                (unresolvedStatuses.has(previous?.status) &&
                  `${resourceForRecord(previous)?.type}:${resourceForRecord(previous)?.id}` !==
                    `${resourceForRecord(next)?.type}:${resourceForRecord(next)?.id}`);
        if (changesUnresolvedState) {
          const resources = [
            resourceForRecord(previous),
            resourceForRecord(next),
          ].filter(Boolean);
          const uniqueResources = [
            ...new Map(
              resources.map((resource) => [
                `${resource.type}:${resource.id}`,
                resource,
              ]),
            ).values(),
          ];
          await Promise.all(
            uniqueResources.map((resource) =>
              queryClient.invalidateQueries({
                queryKey: scopeKeys.maintenance.check(
                  resource.type,
                  resource.id,
                ),
                exact: true,
              }),
            ),
          );
        }
      }
    },
    onError: (error) => {
      if (!isActiveSessionScope(session.scope)) return;
      setNotice("");
      if (error.status === 401) onLogout();
    },
  });

  const visibleRecords = useMemo(
    () =>
      records.filter((record) => {
        const rowStatus = String(record.status || "").toLowerCase();
        const apiSeverity = String(
          record.severity || record.criticality || "",
        ).toLowerCase();
        const matchesSeverity =
          !severity || apiSeverity === severity.toLowerCase();
        const resource =
          record.camionId?.registrationNumber ||
          record.remorqueId?.registrationNumber ||
          "";
        return (
          matchesSeverity &&
          `${record.type || ""} ${record.description || ""} ${resource} ${rowStatus}`
            .toLocaleLowerCase()
            .includes(search.toLocaleLowerCase())
        );
      }),
    [records, severity, search],
  );

  const selectAlert = useCallback((id) => setSelectedId(id), []);
  const selectedRecord = records.find((record) => getId(record) === selectedId);
  const maintenanceRows = useMemo(
    () =>
      visibleRecords.map((record) => ({
        ...record,
        title: record.type,
        blocking: ["pending", "in_progress"].includes(record.status),
      })),
    [visibleRecords],
  );
  const levels = [
    ...new Set(
      records
        .map((record) => record.severity || record.criticality)
        .filter(Boolean),
    ),
  ];

  const submitRecord = (event) => {
    event.preventDefault();
    setNotice("");
    const body = {
      [recordDraft.resourceType === "CAMION" ? "camionId" : "remorqueId"]:
        recordDraft.resourceId,
      type: recordDraft.type,
      status: recordDraft.status,
      mileageAtMaintenance: Number(recordDraft.mileageAtMaintenance),
      description: recordDraft.description,
      maintenanceDate: new Date(recordDraft.maintenanceDate).toISOString(),
    };
    if (recordDraft.nextMaintenanceDate) {
      body.nextMaintenanceDate = new Date(
        recordDraft.nextMaintenanceDate,
      ).toISOString();
    }
    mutation.mutate(
      { kind: "record", operation: "create", body, recordSnapshot: body },
      { onSuccess: () => setRecordDraft(defaultRecord) },
    );
  };

  const submitRule = (event) => {
    event.preventDefault();
    setNotice("");
    const body = {
      resourceType: ruleDraft.resourceType,
      maintenanceType: ruleDraft.maintenanceType,
      intervalKm: Number(ruleDraft.intervalKm),
      isActive: Boolean(ruleDraft.isActive),
    };
    mutation.mutate(
      {
        kind: "rule",
        operation: editingRuleId ? "update" : "create",
        id: editingRuleId,
        body,
      },
      {
        onSuccess: () => {
          setRuleDraft(defaultRule);
          setEditingRuleId(null);
        },
      },
    );
  };

  const resourceError = trucksQuery.error || trailersQuery.error;
  useEffect(() => {
    const unauthorized = [
      recordsQuery.error,
      rulesQuery.error,
      resourceError,
      checkQuery.error,
      mutation.error,
    ].some((queryError) => queryError?.status === 401);
    if (isActiveSessionScope(session.scope) && unauthorized) onLogout();
  }, [
    recordsQuery.error,
    rulesQuery.error,
    resourceError,
    checkQuery.error,
    mutation.error,
    onLogout,
    session.scope,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance et règles d’entretien"
        subtitle="Suivi des interventions, seuils kilométriques et blocages d’affectation."
        actions={
          <button
            type="button"
            className={uiClasses.btnSecondary}
            onClick={() => setHelpOpen((open) => !open)}
          >
            <InfoIcon className="h-4 w-4" />
            <span>Aide sur les états</span>
          </button>
        }
      />

      {helpOpen && (
        <AlertBanner variant="info">
          L’API fournit les états pending, in_progress et completed. Les deux
          premiers bloquent l’affectation selon le contrôle backend; les règles
          de kilométrage retournent séparément les entretiens requis.
        </AlertBanner>
      )}

      {notice && (
        <AlertBanner variant="success" role="status">
          {notice}
        </AlertBanner>
      )}

      {mutation.error && (
        <AlertBanner variant="error" role="alert">
          {mutation.error.message}
          {mutation.error.status === 429 &&
            mutation.error.retryAfter &&
            ` Retry-After: ${mutation.error.retryAfter}`}
        </AlertBanner>
      )}

      <section className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Créer un entretien
          </h2>
        </div>
        <form
          onSubmit={submitRecord}
          className="grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-4"
        >
          <label className={uiClasses.label}>
            Ressource
            <select
              required
              value={recordDraft.resourceType}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  resourceType: event.target.value,
                  resourceId: "",
                }))
              }
              className={uiClasses.select}
            >
              <option value="CAMION">Camion</option>
              <option value="REMORQUE">Remorque</option>
            </select>
          </label>
          <label className={uiClasses.label}>
            Véhicule
            <select
              required
              value={recordDraft.resourceId}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  resourceId: event.target.value,
                }))
              }
              className={uiClasses.select}
            >
              <option value="">Choisir…</option>
              {(recordDraft.resourceType === "CAMION" ? trucks : trailers).map(
                (item) => (
                  <option key={getId(item)} value={getId(item)}>
                    {item.registrationNumber}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className={uiClasses.label}>
            Type
            <input
              required
              value={recordDraft.type}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  type: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
          <label className={uiClasses.label}>
            État
            <select
              value={recordDraft.status}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
              className={uiClasses.select}
            >
              <option value="pending">En attente</option>
              <option value="in_progress">En cours</option>
              <option value="completed">Terminée</option>
            </select>
          </label>
          <label className={uiClasses.label}>
            Kilométrage à l’entretien (km)
            <input
              required
              type="number"
              min="0"
              value={recordDraft.mileageAtMaintenance}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  mileageAtMaintenance: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
          <label className={uiClasses.label}>
            Date d’entretien
            <input
              required
              type="date"
              value={recordDraft.maintenanceDate}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  maintenanceDate: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
          <label className={uiClasses.label}>
            Prochaine date (facultative)
            <input
              type="date"
              value={recordDraft.nextMaintenanceDate}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  nextMaintenanceDate: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
          <label className={uiClasses.label}>
            Description
            <input
              value={recordDraft.description}
              onChange={(event) =>
                setRecordDraft((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className={uiClasses.input}
            />
          </label>
          <div className="md:col-span-2 lg:col-span-4">
            <button
              disabled={mutation.isPending}
              className={uiClasses.btnPrimary}
            >
              Enregistrer l’entretien
            </button>
          </div>
        </form>
      </section>

      <section className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Règles kilométriques
          </h2>
        </div>
        <div className="space-y-5 p-5">
          <form
            onSubmit={submitRule}
            className="grid gap-4 rounded-md border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-4"
          >
            <label className={uiClasses.label}>
              Ressource
              <select
                value={ruleDraft.resourceType}
                onChange={(event) =>
                  setRuleDraft((current) => ({
                    ...current,
                    resourceType: event.target.value,
                  }))
                }
                className={uiClasses.select}
              >
                <option value="CAMION">Camion</option>
                <option value="REMORQUE">Remorque</option>
              </select>
            </label>
            <label className={uiClasses.label}>
              Type d’entretien
              <input
                required
                value={ruleDraft.maintenanceType}
                onChange={(event) =>
                  setRuleDraft((current) => ({
                    ...current,
                    maintenanceType: event.target.value,
                  }))
                }
                className={uiClasses.input}
              />
            </label>
            <label className={uiClasses.label}>
              Intervalle (km)
              <input
                required
                type="number"
                min="0"
                value={ruleDraft.intervalKm}
                onChange={(event) =>
                  setRuleDraft((current) => ({
                    ...current,
                    intervalKm: event.target.value,
                  }))
                }
                className={uiClasses.input}
              />
            </label>
            <div className="flex flex-col justify-between gap-3">
              <label className="inline-flex items-center gap-2 pt-1 text-sm font-medium text-slate-700 md:pt-7">
                <input
                  type="checkbox"
                  checked={Boolean(ruleDraft.isActive)}
                  onChange={(event) =>
                    setRuleDraft((current) => ({
                      ...current,
                      isActive: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Règle active</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={mutation.isPending}
                  className={uiClasses.btnPrimary}
                >
                  {editingRuleId ? "Modifier la règle" : "Créer la règle"}
                </button>
                {editingRuleId && (
                  <button
                    type="button"
                    onClick={() => {
                      setRuleDraft(defaultRule);
                      setEditingRuleId(null);
                    }}
                    className={uiClasses.btnSecondary}
                  >
                    Annuler
                  </button>
                )}
              </div>
            </div>
          </form>

          {rulesQuery.isPending && !rulesQuery.data && (
            <LoadingState label="Chargement des règles…" />
          )}
          {rulesQuery.isFetching && rulesQuery.data && (
            <LoadingState label="Actualisation des règles…" />
          )}
          {rulesQuery.isError && (
            <AlertBanner variant="error">
              <p role="alert">
                Impossible de charger les règles : {rulesQuery.error.message}
              </p>
              <RetryAfterButton
                error={{
                  ...rulesQuery.error,
                  failedAt: rulesQuery.errorUpdatedAt,
                }}
                disabled={rulesQuery.isFetching}
                onClick={() => rulesQuery.refetch()}
                className={`${uiClasses.btnRowAction} mt-2`}
              />
            </AlertBanner>
          )}
          {rulesQuery.isSuccess && rules.length === 0 && (
            <EmptyState title="Aucune règle d’entretien enregistrée." />
          )}
          {rulesQuery.data && rules.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
              {rules.map((rule) => (
                <li
                  key={getId(rule)}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 ${
                    density === "compact" ? "py-1.5" : "py-3"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                      {rule.resourceType}
                    </span>
                    <span className="font-medium text-slate-900">
                      {rule.maintenanceType}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {rule.intervalKm} km
                    </span>
                    <StatusBadge value={rule.isActive ? "active" : "inactive"}>
                      {rule.isActive ? "Active" : "Inactive"}
                    </StatusBadge>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={uiClasses.btnRowAction}
                      onClick={() => {
                        setEditingRuleId(getId(rule));
                        setRuleDraft({
                          resourceType: rule.resourceType,
                          maintenanceType: rule.maintenanceType,
                          intervalKm: String(rule.intervalKm),
                          isActive: rule.isActive,
                        });
                      }}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className={uiClasses.btnRowDanger}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Supprimer la règle ${rule.maintenanceType} ?`,
                          )
                        ) {
                          mutation.mutate({
                            kind: "rule",
                            operation: "delete",
                            id: getId(rule),
                          });
                        }
                      }}
                    >
                      Supprimer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Entretiens et alertes de kilométrage
          </h2>
          <button
            type="button"
            onClick={() => recordsQuery.refetch()}
            disabled={recordsQuery.isFetching}
            className={uiClasses.btnSecondary}
          >
            <RefreshIcon className="h-4 w-4" />
            <span>
              {recordsQuery.isFetching ? "Actualisation…" : "Actualiser"}
            </span>
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                aria-label="Rechercher un entretien"
                placeholder="Recherche locale…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <span>Criticité</span>
              <select
                aria-label="Criticité"
                value={severity}
                onChange={(event) =>
                  setParams((current) => {
                    const next = new URLSearchParams(current);
                    if (event.target.value)
                      next.set("severity", event.target.value);
                    else next.delete("severity");
                    return next;
                  })
                }
                className={uiClasses.inlineSelect}
              >
                <option value="">Toutes les criticités</option>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {recordsQuery.isError && (
            <AlertBanner variant="error">
              <p role="alert">{recordsQuery.error.message}</p>
              <RetryAfterButton
                error={{
                  ...recordsQuery.error,
                  failedAt: recordsQuery.errorUpdatedAt,
                }}
                disabled={recordsQuery.isFetching}
                onClick={() => recordsQuery.refetch()}
                className={`${uiClasses.btnRowAction} mt-2`}
              />
            </AlertBanner>
          )}

          {recordsQuery.isPending && !recordsQuery.data ? (
            <LoadingState label="Chargement des entretiens…" />
          ) : (
            recordsQuery.data &&
            (recordsQuery.isSuccess || records.length > 0) && (
              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
                <AlertList
                  alerts={maintenanceRows}
                  onSelectAlert={selectAlert}
                  selectedId={selectedId}
                  density={density}
                />
                {selectedRecord && (
                  <aside className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {selectedRecord.type}
                      </h3>
                      <StatusBadge value={selectedRecord.status} />
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      {selectedRecord.description || "Aucune description"}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      État : {selectedRecord.status};{" "}
                      {selectedRecord.status === "completed"
                        ? "informatif"
                        : "bloquant pour une affectation"}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                      <button
                        type="button"
                        className={uiClasses.btnRowAction}
                        onClick={() =>
                          mutation.mutate({
                            kind: "record",
                            operation: "update",
                            id: getId(selectedRecord),
                            recordSnapshot: selectedRecord,
                            body: {
                              status:
                                selectedRecord.status === "completed"
                                  ? "pending"
                                  : "completed",
                            },
                          })
                        }
                      >
                        {selectedRecord.status === "completed"
                          ? "Rouvrir l’entretien"
                          : "Confirmer comme terminé"}
                      </button>
                      <button
                        type="button"
                        className={uiClasses.btnRowDanger}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Supprimer l’entretien ${selectedRecord.type} ?`,
                            )
                          ) {
                            mutation.mutate({
                              kind: "record",
                              operation: "delete",
                              id: getId(selectedRecord),
                              recordSnapshot: selectedRecord,
                            });
                          }
                        }}
                      >
                        Supprimer
                      </button>
                    </div>
                  </aside>
                )}
              </div>
            )
          )}
        </div>
      </section>

      <section className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Contrôle des règles d’entretien
          </h2>
        </div>
        <div className="space-y-4 p-5">
          {resourceError && (
            <AlertBanner variant="error" role="alert">
              Impossible de charger les ressources : {resourceError.message}
            </AlertBanner>
          )}
          <div className="flex flex-wrap gap-2">
            {trucks.map((item) => {
              const active =
                checkedResource?.type === "CAMION" &&
                checkedResource?.id === getId(item);
              return (
                <button
                  type="button"
                  key={getId(item)}
                  className={
                    active ? uiClasses.btnPrimary : uiClasses.btnSecondary
                  }
                  onClick={() =>
                    setCheckedResource({
                      type: "CAMION",
                      id: getId(item),
                      label: item.registrationNumber,
                    })
                  }
                >
                  Vérifier {item.registrationNumber}
                </button>
              );
            })}
            {trailers.map((item) => {
              const active =
                checkedResource?.type === "REMORQUE" &&
                checkedResource?.id === getId(item);
              return (
                <button
                  type="button"
                  key={getId(item)}
                  className={
                    active ? uiClasses.btnPrimary : uiClasses.btnSecondary
                  }
                  onClick={() =>
                    setCheckedResource({
                      type: "REMORQUE",
                      id: getId(item),
                      label: item.registrationNumber,
                    })
                  }
                >
                  Vérifier {item.registrationNumber}
                </button>
              );
            })}
          </div>

          {!checkedResource && (
            <p className="text-sm text-slate-500">
              Choisissez un camion ou une remorque pour vérifier ses règles
              d’entretien.
            </p>
          )}

          {checkedResource && (
            <div
              className="space-y-3 rounded-md border border-slate-200 bg-slate-50/70 p-4"
              aria-live="polite"
            >
              <h3 className="font-mono text-sm font-semibold text-slate-900">
                {checkedResource.label}
              </h3>
              {checkQuery.isPending && !checkQuery.data && (
                <LoadingState label="Vérification des règles…" />
              )}
              {checkQuery.isFetching && checkQuery.data && (
                <LoadingState label="Actualisation de la vérification…" />
              )}
              {checkQuery.isError && (
                <AlertBanner variant="error">
                  <p role="alert">
                    Impossible de vérifier les règles pour{" "}
                    {checkedResource.label} : {checkQuery.error.message}
                  </p>
                  <RetryAfterButton
                    error={{
                      ...checkQuery.error,
                      failedAt: checkQuery.errorUpdatedAt,
                    }}
                    disabled={checkQuery.isFetching}
                    onClick={() => checkQuery.refetch()}
                    className={`${uiClasses.btnRowAction} mt-2`}
                  />
                </AlertBanner>
              )}
              {checkQuery.isSuccess && checkQuery.data && (
                <div className="space-y-2 text-sm">
                  {checkQuery.data.maintenanceRequired ? (
                    <AlertBanner variant="error">
                      Entretien requis; le backend bloque l’affectation.
                    </AlertBanner>
                  ) : (
                    <AlertBanner variant="success">
                      Aucun seuil d’entretien dépassé.
                    </AlertBanner>
                  )}
                  {checkQuery.data.alerts?.length ? (
                    <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
                      {checkQuery.data.alerts.map((alert) => (
                        <li
                          key={String(alert.ruleId)}
                          className={`px-3 text-sm text-slate-800 tabular-nums ${
                            density === "compact" ? "py-1.5" : "py-3"
                          }`}
                        >
                          {alert.maintenanceType}: {alert.currentMileage} /{" "}
                          {alert.intervalKm} km — requis
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-600">
                      Aucune alerte de kilométrage pour cette ressource.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
