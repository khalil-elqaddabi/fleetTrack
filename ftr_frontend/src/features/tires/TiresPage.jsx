import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { useOutletContext, useParams } from "react-router-dom";
import { privateKeys } from "../../app/queryKeys";
import { getTruck } from "../../services/fleetService";
import { selectTableDensity } from "../ui/uiSlice";
import { isActiveSessionScope } from "../../app/sessionScope";
import { createTire, deleteTire, updateTire, updateTireMileage } from "./api";
import { tiresForTruckQuery } from "./queries";
import RetryAfterButton from "../../components/RetryAfterButton";
import { RefreshIcon } from "../../components/common/Icons";
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const emptyTire = (truckId) => ({
  serialNumber: "",
  position: "",
  status: "available",
  installationMileage: "0",
  currentMileage: "0",
  wearThreshold: "",
  camionId: truckId,
});

const idOf = (item) => item?._id || item?.id;

export default function TiresPage() {
  const { id: truckId } = useParams();
  const { session, onLogout } = useOutletContext();
  const queryClient = useQueryClient();
  const density = useSelector(selectTableDensity);
  const [draft, setDraft] = useState(() => emptyTire(truckId));
  const [editingId, setEditingId] = useState(null);
  const [mileageDrafts, setMileageDrafts] = useState({});
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const keys = privateKeys(session.scope);

  const truckQuery = useQuery({
    queryKey: keys.fleet.truckDetail(truckId),
    queryFn: ({ signal }) =>
      getTruck(truckId, session.accessToken, { signal }),
    enabled: Boolean(truckId && session.accessToken),
  });
  const tiresQuery = useQuery(
    tiresForTruckQuery(session.scope, truckId, session.accessToken),
  );
  const tires = tiresQuery.data?.pneus || [];

  const mutation = useMutation({
    mutationFn: async ({ operation, tireId, body, mileage }) => {
      if (operation === "create") return createTire(body, session.accessToken);
      if (operation === "update")
        return updateTire(tireId, body, session.accessToken);
      if (operation === "mileage")
        return updateTireMileage(tireId, Number(mileage), session.accessToken);
      return deleteTire(tireId, session.accessToken);
    },
    onSuccess: async (_result, variables) => {
      if (!isActiveSessionScope(session.scope)) return;
      setNotice(
        variables.operation === "delete"
          ? "Le pneu a été supprimé par le serveur."
          : "La modification du pneu est confirmée par le serveur.",
      );
      setErrorMessage("");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: keys.tires.byTruck(truckId),
        }),
        queryClient.invalidateQueries({
          queryKey: keys.fleet.truckDetail(truckId),
        }),
        queryClient.invalidateQueries({ queryKey: keys.analytics.tireHealth }),
      ]);
      if (
        variables.operation === "create" ||
        variables.operation === "update"
      ) {
        setDraft(emptyTire(truckId));
        setEditingId(null);
      }
    },
    onError: (error) => {
      if (!isActiveSessionScope(session.scope)) return;
      setNotice("");
      setErrorMessage(error.message || "La modification a échoué.");
      if (error.status === 401) onLogout();
    },
  });

  useEffect(() => {
    if (
      isActiveSessionScope(session.scope) &&
      (truckQuery.error?.status === 401 || tiresQuery.error?.status === 401)
    ) {
      onLogout();
    }
  }, [truckQuery.error, tiresQuery.error, onLogout, session.scope]);

  const submit = (event) => {
    event.preventDefault();
    setNotice("");
    setErrorMessage("");
    const body = {
      serialNumber: draft.serialNumber,
      position: draft.position,
      status: draft.status,
      installationMileage: Number(draft.installationMileage),
      currentMileage: Number(draft.currentMileage),
      wearThreshold: Number(draft.wearThreshold),
      camionId: draft.camionId || null,
    };
    mutation.mutate({
      operation: editingId ? "update" : "create",
      tireId: editingId,
      body,
    });
  };

  const edit = (tire) => {
    setEditingId(idOf(tire));
    setDraft({
      serialNumber: tire.serialNumber,
      position: tire.position,
      status: tire.status,
      installationMileage: String(tire.installationMileage ?? 0),
      currentMileage: String(tire.currentMileage ?? 0),
      wearThreshold: String(tire.wearThreshold ?? ""),
      camionId: truckId,
    });
    setNotice("");
    setErrorMessage("");
  };

  const cellPad = density === "compact" ? "py-1.5" : "py-3";

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/admin/camions"
        backLabel="Camions"
        title={`Pneus · ${truckQuery.data?.camion?.registrationNumber || truckId}`}
        subtitle="Suivi de l’équipement pneumatique et du kilométrage par position."
        actions={
          <button
            type="button"
            onClick={() => tiresQuery.refetch()}
            disabled={tiresQuery.isFetching}
            className={uiClasses.btnSecondary}
          >
            <RefreshIcon className="h-4 w-4" />
            <span>Actualiser</span>
          </button>
        }
      />

      {notice && (
        <AlertBanner variant="success" role="status">
          {notice}
        </AlertBanner>
      )}
      {errorMessage && (
        <AlertBanner variant="error" role="alert">
          {errorMessage}
        </AlertBanner>
      )}
      {truckQuery.error && (
        <AlertBanner variant="error" role="alert">
          {truckQuery.error.message}
        </AlertBanner>
      )}

      <form onSubmit={submit} className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Modifier le pneu" : "Ajouter un pneu au camion"}
          </h2>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["serialNumber", "Numéro de série", "text"],
            ["position", "Position", "text"],
            ["installationMileage", "Kilométrage d’installation (km)", "number"],
            ["currentMileage", "Kilométrage actuel (km)", "number"],
            ["wearThreshold", "Seuil d’usure (km)", "number"],
          ].map(([key, label, type]) => (
            <label key={key} className={uiClasses.label}>
              {label}
              <input
                required
                type={type}
                min={type === "number" ? "0" : undefined}
                value={draft[key]}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
                className={uiClasses.input}
              />
            </label>
          ))}
          <label className={uiClasses.label}>
            État
            <select
              value={draft.status}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
              className={uiClasses.select}
            >
              <option value="available">Disponible</option>
              <option value="installed">Installé</option>
              <option value="worn">Usé</option>
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
            <button
              disabled={mutation.isPending}
              className={uiClasses.btnPrimary}
            >
              {mutation.isPending
                ? "Enregistrement…"
                : editingId
                  ? "Enregistrer"
                  : "Créer"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setDraft(emptyTire(truckId));
                  setEditingId(null);
                }}
                className={uiClasses.btnSecondary}
              >
                Annuler
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2 lg:col-span-4">
            Le backend ne fournit pas une opération atomique de remplacement ni
            d’archivage. La suppression est définitive.
          </p>
        </div>
      </form>

      <section className={`${uiClasses.card} overflow-hidden`}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Pneus associés
          </h2>
        </div>

        {tiresQuery.isPending ? (
          <div className="p-6">
            <LoadingState />
          </div>
        ) : tiresQuery.isError ? (
          <div className="p-5">
            <AlertBanner variant="error">
              <p role="alert">{tiresQuery.error.message}</p>
              <RetryAfterButton
                error={{
                  ...tiresQuery.error,
                  failedAt: tiresQuery.errorUpdatedAt,
                }}
                disabled={tiresQuery.isFetching}
                onClick={() => tiresQuery.refetch()}
                className={`${uiClasses.btnRowAction} mt-2`}
              />
            </AlertBanner>
          </div>
        ) : tires.length === 0 ? (
          <div className="p-5">
            <EmptyState title="Aucun pneu associé à ce camion." />
          </div>
        ) : (
          <div className={uiClasses.tableWrapper}>
            <table className={uiClasses.table}>
              <thead>
                <tr>
                  {[
                    "Numéro",
                    "Position",
                    "État",
                    "Installation",
                    "Kilométrage actuel",
                    "Seuil",
                    "Usure renvoyée par l’API",
                  ].map((label) => (
                    <th key={label} scope="col" className={uiClasses.th}>
                      {label}
                    </th>
                  ))}
                  <th scope="col" className={`${uiClasses.th} text-right`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {tires.map((tire) => (
                  <tr
                    key={idOf(tire)}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td
                      className={`${uiClasses.td} ${cellPad} font-mono font-medium text-slate-900`}
                    >
                      {tire.serialNumber}
                    </td>
                    <td className={`${uiClasses.td} ${cellPad}`}>
                      {tire.position}
                    </td>
                    <td className={`${uiClasses.td} ${cellPad}`}>
                      <StatusBadge value={tire.status} />
                    </td>
                    <td
                      className={`${uiClasses.td} ${cellPad} whitespace-nowrap tabular-nums`}
                    >
                      {tire.installationMileage ?? "—"} km
                    </td>
                    <td className={`${uiClasses.td} ${cellPad}`}>
                      <form
                        className="flex items-center gap-1.5"
                        onSubmit={(event) => {
                          event.preventDefault();
                          mutation.mutate({
                            operation: "mileage",
                            tireId: idOf(tire),
                            mileage:
                              mileageDrafts[idOf(tire)] ?? tire.currentMileage,
                          });
                        }}
                      >
                        <input
                          aria-label={`Kilométrage ${tire.serialNumber}`}
                          type="number"
                          min="0"
                          value={
                            mileageDrafts[idOf(tire)] ??
                            tire.currentMileage ??
                            0
                          }
                          onChange={(event) =>
                            setMileageDrafts((current) => ({
                              ...current,
                              [idOf(tire)]: event.target.value,
                            }))
                          }
                          className="w-28 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={mutation.isPending}
                          className={uiClasses.btnRowAction}
                        >
                          Mettre à jour
                        </button>
                      </form>
                    </td>
                    <td
                      className={`${uiClasses.td} ${cellPad} whitespace-nowrap tabular-nums`}
                    >
                      {tire.wearThreshold ?? "—"} km
                    </td>
                    <td
                      className={`${uiClasses.td} ${cellPad} text-slate-600 tabular-nums`}
                    >
                      {tire.wearPercent ??
                        tire.measuredWearPercent ??
                        "Non fourni par cette route"}
                    </td>
                    <td
                      className={`${uiClasses.td} ${cellPad} text-right whitespace-nowrap`}
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => edit(tire)}
                          className={uiClasses.btnRowAction}
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Supprimer définitivement le pneu ${tire.serialNumber} ?`,
                              )
                            ) {
                              mutation.mutate({
                                operation: "delete",
                                tireId: idOf(tire),
                              });
                            }
                          }}
                          className={uiClasses.btnRowDanger}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
