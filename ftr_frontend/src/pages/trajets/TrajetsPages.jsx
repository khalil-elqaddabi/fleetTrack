import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  createTrajet,
  getRemorques,
  getTrucks,
  updateTrajet,
} from "../../services/fleetService";
import { getUsers } from "../../services/userService";
import { ErrorMessage, NotFoundPage } from "../StatusPages";
import { privateKeys } from "../../app/queryKeys";
import { changeTripStatus, submitMissionReport } from "../../features/trips/api";
import { tripDetailQuery, tripsQuery } from "../../features/trips/queries";
import MissionReportForm from "../../features/trips/MissionReportForm";
import MissionOrderButton from "../../features/trips/MissionOrderButton";
import { isActiveSessionScope } from "../../app/sessionScope";
import { ArrowRightIcon } from "../../components/common/Icons";
import {
  AlertBanner,
  BackLink,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const emptyTrip = {
  chauffeurId: "",
  camionId: "",
  remorqueId: "",
  departureSite: "",
  arrivalSite: "",
  merchandise: "",
  plannedStartDate: "",
  plannedEndDate: "",
};

const fmt = (value) => (value ? new Date(value).toLocaleString() : "—");

function useResources(session, onLogout) {
  const [data, setData] = useState({ users: [], camions: [], remorques: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.all([
      getUsers(session.accessToken, { signal: controller.signal }),
      getTrucks(session.accessToken, { signal: controller.signal }),
      getRemorques(session.accessToken, { signal: controller.signal }),
    ])
      .then(([u, c, r]) => {
        if (active) {
          setData({
            users: u.users || [],
            camions: c.camions || [],
            remorques: r.remorques || [],
          });
        }
      })
      .catch((err) => {
        if (active && err.name !== "AbortError") {
          setError(err);
          if (err.status === 401) onLogout();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [session.accessToken, onLogout]);

  return { ...data, loading, error };
}

function ResourceSelect({
  name,
  label,
  values,
  getId,
  getLabel,
  value,
  onChange,
}) {
  return (
    <label className={uiClasses.label}>
      {label}
      <select
        required
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        className={uiClasses.select}
      >
        <option value="">Choisir…</option>
        {values.map((item) => (
          <option key={getId(item)} value={getId(item)}>
            {getLabel(item)}
          </option>
        ))}
      </select>
    </label>
  );
}

function TripForm({
  session,
  onLogout,
  initial = emptyTrip,
  submitLabel,
  onSubmit,
}) {
  const resources = useResources(session, onLogout);
  const [form, setForm] = useState({
    chauffeurId: initial.chauffeurId?._id || initial.chauffeurId || "",
    camionId: initial.camionId?._id || initial.camionId || "",
    remorqueId: initial.remorqueId?._id || initial.remorqueId || "",
    departureSite: initial.departureSite || "",
    arrivalSite: initial.arrivalSite || "",
    merchandise: initial.merchandise || "",
    plannedStartDate: initial.plannedStartDate
      ? new Date(initial.plannedStartDate).toISOString().slice(0, 16)
      : "",
    plannedEndDate: initial.plannedEndDate
      ? new Date(initial.plannedEndDate).toISOString().slice(0, 16)
      : "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const change = (name, value) =>
    setForm((current) => ({ ...current, [name]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    if (new Date(form.plannedStartDate) >= new Date(form.plannedEndDate)) {
      setError({
        message: "La date de début doit précéder la date de fin.",
      });
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        ...form,
        plannedStartDate: new Date(form.plannedStartDate).toISOString(),
        plannedEndDate: new Date(form.plannedEndDate).toISOString(),
      });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const chauffeurs = resources.users.filter(
    (u) => u.role === "CHAUFFEUR" && u.isActive,
  );
  const camions = resources.camions.filter(
    (c) => !c.isArchived && c.status !== "maintenance",
  );
  const remorques = resources.remorques.filter(
    (r) => !r.isArchived && r.status !== "maintenance",
  );

  return (
    <form onSubmit={submit} className={`${uiClasses.card} max-w-3xl`}>
      <div className={uiClasses.cardHeader}>
        <h2 className="text-base font-semibold text-slate-900">
          {submitLabel}
        </h2>
      </div>
      <div className="space-y-5 p-5">
        {resources.loading ? (
          <LoadingState label="Chargement des ressources…" />
        ) : resources.error ? (
          <ErrorMessage error={resources.error} />
        ) : (
          <>
            <AlertBanner variant="warning">
              Ces choix ne garantissent pas la disponibilité sur la période. Le
              serveur valide les conflits lors de l’enregistrement.
            </AlertBanner>
            <div className="grid gap-4 sm:grid-cols-3">
              <ResourceSelect
                name="chauffeurId"
                label="Chauffeur actif"
                values={chauffeurs}
                getId={(x) => x._id || x.id}
                getLabel={(x) => `${x.firstName} ${x.lastName}`}
                value={form.chauffeurId}
                onChange={change}
              />
              <ResourceSelect
                name="camionId"
                label="Camion (non archivé, hors maintenance)"
                values={camions}
                getId={(x) => x._id}
                getLabel={(x) => `${x.registrationNumber} · ${x.status}`}
                value={form.camionId}
                onChange={change}
              />
              <ResourceSelect
                name="remorqueId"
                label="Remorque (non archivée, hors maintenance)"
                values={remorques}
                getId={(x) => x._id}
                getLabel={(x) => `${x.registrationNumber} · ${x.status}`}
                value={form.remorqueId}
                onChange={change}
              />
            </div>
          </>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["departureSite", "Départ"],
            ["arrivalSite", "Arrivée"],
            ["merchandise", "Marchandise"],
          ].map(([name, label]) => (
            <label key={name} className={uiClasses.label}>
              {label}
              <input
                required
                value={form[name]}
                onChange={(e) => change(name, e.target.value)}
                className={uiClasses.input}
              />
            </label>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["plannedStartDate", "Début planifié"],
            ["plannedEndDate", "Fin planifiée"],
          ].map(([name, label]) => (
            <label key={name} className={uiClasses.label}>
              {label}
              <input
                required
                type="datetime-local"
                value={form[name]}
                onChange={(e) => change(name, e.target.value)}
                className={uiClasses.input}
              />
            </label>
          ))}
        </div>

        <ErrorMessage error={error} />

        <div className="pt-1">
          <button
            disabled={saving || resources.loading || Boolean(resources.error)}
            className={uiClasses.btnPrimary}
          >
            {saving ? "Enregistrement…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export function AdminTrajetsListPage() {
  const { session, onLogout } = useOutletContext();
  const query = useQuery(tripsQuery(session.scope, "ADMIN", session.accessToken));

  useEffect(() => {
    if (query.error?.status === 401) onLogout();
  }, [query.error, onLogout]);

  const items = query.data?.trajets || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trajets"
        subtitle="Planification et suivi des missions affectées."
        actions={
          <Link className={uiClasses.btnPrimary} to="/admin/trajets/nouveau">
            Nouveau trajet
          </Link>
        }
      />

      {query.isPending ? (
        <div className={`${uiClasses.card} p-6`}>
          <LoadingState />
        </div>
      ) : query.isError ? (
        <div className={`${uiClasses.card} space-y-3 p-5`}>
          <ErrorMessage error={query.error} />
          <button
            type="button"
            className={uiClasses.btnSecondary}
            onClick={() => query.refetch()}
          >
            Réessayer
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Aucun trajet." />
      ) : (
        <div className="space-y-3">
          {items.map((t) => (
            <Link
              key={t._id}
              to={`/admin/trajets/${t._id}`}
              className={`${uiClasses.card} block p-5 transition-colors hover:border-blue-300`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">
                  <span>{t.departureSite}</span>
                  <ArrowRightIcon className="h-4 w-4 text-slate-400" />
                  <span>{t.arrivalSite}</span>
                </h2>
                <StatusBadge value={t.status} />
              </div>
              <p className="mt-2 text-sm text-slate-600 tabular-nums">
                {fmt(t.plannedStartDate)} — {fmt(t.plannedEndDate)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  {t.chauffeurId?.firstName} {t.chauffeurId?.lastName}
                </span>
                <span className="font-mono text-slate-700">
                  {t.camionId?.registrationNumber}
                </span>
                <span className="font-mono text-slate-700">
                  {t.remorqueId?.registrationNumber}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CreateTrajetPage() {
  const { session, onLogout } = useOutletContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (payload) => createTrajet(payload, session.accessToken),
    onSuccess: async () => {
      if (isActiveSessionScope(session.scope)) {
        await queryClient.invalidateQueries({
          queryKey: privateKeys(session.scope).trips.adminList,
        });
      }
    },
    onError: (error) => {
      if (error.status === 401 && isActiveSessionScope(session.scope)) {
        onLogout();
      }
    },
  });

  return (
    <div className="space-y-5">
      <BackLink to="/admin/trajets">Retour aux trajets</BackLink>
      <TripForm
        key="new"
        session={session}
        onLogout={onLogout}
        submitLabel="Créer le trajet et ses affectations"
        onSubmit={async (payload) => {
          const result = await mutation.mutateAsync(payload);
          if (isActiveSessionScope(session.scope)) {
            navigate(`/admin/trajets/${result.trajet._id}`, { replace: true });
          }
          return result;
        }}
      />
    </div>
  );
}

function TripDetails({ trip }) {
  const people = useMemo(
    () => [
      [
        "Chauffeur",
        trip.chauffeurId?.firstName
          ? `${trip.chauffeurId.firstName} ${trip.chauffeurId.lastName}`
          : trip.chauffeurId,
      ],
      ["Camion", trip.camionId?.registrationNumber || trip.camionId],
      ["Remorque", trip.remorqueId?.registrationNumber || trip.remorqueId],
    ],
    [trip],
  );

  const items = [
    ["Départ", trip.departureSite],
    ["Arrivée", trip.arrivalSite],
    ["Marchandise", trip.merchandise],
    ["Début planifié", fmt(trip.plannedStartDate)],
    ["Fin planifiée", fmt(trip.plannedEndDate)],
    ["Statut", trip.status, true],
    [
      "Kilométrage départ",
      trip.departureMileage == null
        ? "Non renseigné"
        : `${trip.departureMileage} km`,
    ],
    [
      "Kilométrage arrivée",
      trip.arrivalMileage == null
        ? "Non renseigné"
        : `${trip.arrivalMileage} km`,
    ],
    [
      "Gasoil",
      trip.fuelConsumed == null ? "Non renseigné" : `${trip.fuelConsumed} L`,
    ],
    ["Remarque", trip.remarks || "Aucune"],
    ...people,
  ];

  return (
    <section className={uiClasses.card}>
      <div className={uiClasses.cardHeader}>
        <h1 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900 sm:text-xl">
          <span>{trip.departureSite}</span>
          <ArrowRightIcon className="h-4 w-4 text-slate-400" />
          <span>{trip.arrivalSite}</span>
        </h1>
        <StatusBadge value={trip.status} />
      </div>
      <dl className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([k, v, isStatus]) => (
          <div key={k}>
            <dt className="text-xs font-medium text-slate-500">{k}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-slate-900 tabular-nums">
              {isStatus ? <StatusBadge value={v} /> : v || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function AdminTrajetDetailPage() {
  const { id } = useParams();
  const { session, onLogout } = useOutletContext();
  const queryClient = useQueryClient();
  const query = useQuery(
    tripDetailQuery(session.scope, id, session.accessToken),
  );

  const assignmentMutation = useMutation({
    mutationFn: (payload) => updateTrajet(id, payload, session.accessToken),
    onSuccess: async (result) => {
      if (!isActiveSessionScope(session.scope)) return;
      queryClient.setQueryData(
        privateKeys(session.scope).trips.detail(id),
        result,
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: privateKeys(session.scope).trips.detail(id),
        }),
        queryClient.invalidateQueries({
          queryKey: privateKeys(session.scope).trips.adminList,
        }),
      ]);
    },
    onError: (error) => {
      if (error.status === 401 && isActiveSessionScope(session.scope)) {
        onLogout();
      }
    },
  });

  useEffect(() => {
    if (query.error?.status === 401) onLogout();
  }, [query.error, onLogout]);

  const trip = query.data?.trajet;

  if (query.isPending) {
    return (
      <div className={`${uiClasses.card} p-6`}>
        <LoadingState />
      </div>
    );
  }
  if (query.error?.status === 404) {
    return (
      <NotFoundPage title="Introuvable" message="Ce trajet n’existe pas." />
    );
  }
  if (query.isError) return <ErrorMessage error={query.error} />;
  if (!trip) return null;

  return (
    <div className="space-y-6">
      <BackLink to="/admin/trajets">Retour aux trajets</BackLink>
      <TripDetails trip={trip} />
      <div className={`${uiClasses.card} p-5`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Ordre de mission
        </h2>
        <MissionOrderButton
          tripId={id}
          token={session.accessToken}
          sessionScope={session.scope}
        />
      </div>
      <TripForm
        key={`${id}-${trip.updatedAt || trip.status}`}
        initial={trip}
        session={session}
        onLogout={onLogout}
        submitLabel="Mettre à jour les affectations"
        onSubmit={(payload) => assignmentMutation.mutateAsync(payload)}
      />
    </div>
  );
}

export function MyTripsPage() {
  const { session, onLogout } = useOutletContext();
  const query = useQuery(
    tripsQuery(session.scope, "CHAUFFEUR", session.accessToken),
  );

  useEffect(() => {
    if (query.error?.status === 401) onLogout();
  }, [query.error, onLogout]);

  const items = query.data?.trajets || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes trajets"
        subtitle="Missions affectées à votre compte."
      />

      {query.isPending ? (
        <div className={`${uiClasses.card} p-6`}>
          <LoadingState />
        </div>
      ) : query.isError ? (
        <div className={`${uiClasses.card} space-y-3 p-5`}>
          <ErrorMessage error={query.error} />
          <button
            type="button"
            onClick={() => query.refetch()}
            className={uiClasses.btnSecondary}
          >
            Réessayer
          </button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Aucun trajet affecté à votre compte." />
      ) : (
        <div className="space-y-3">
          {items.map((t) => (
            <Link
              key={t._id}
              to={`/chauffeur/trajets/${t._id}`}
              className={`${uiClasses.card} block p-5 transition-colors hover:border-blue-300`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900">
                  <span>{t.departureSite}</span>
                  <ArrowRightIcon className="h-4 w-4 text-slate-400" />
                  <span>{t.arrivalSite}</span>
                </h2>
                <StatusBadge value={t.status} />
              </div>
              <p className="mt-2 text-sm text-slate-600 tabular-nums">
                {fmt(t.plannedStartDate)} — {fmt(t.plannedEndDate)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function DriverTrajetDetailPage() {
  const { id } = useParams();
  const { session, onLogout } = useOutletContext();
  const queryClient = useQueryClient();
  const query = useQuery(
    tripDetailQuery(session.scope, id, session.accessToken),
  );
  const trip = query.data?.trajet;
  const detailKey = privateKeys(session.scope).trips.detail(id);

  const statusMutation = useMutation({
    mutationFn: ({ status }) =>
      changeTripStatus(id, status, session.accessToken),
    onSuccess: async (result) => {
      if (!isActiveSessionScope(session.scope)) return;
      queryClient.setQueryData(detailKey, result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKey }),
        queryClient.invalidateQueries({
          queryKey: privateKeys(session.scope).trips.driverList,
        }),
      ]);
    },
    onError: (error) => {
      if (error.status === 401 && isActiveSessionScope(session.scope)) {
        onLogout();
      }
    },
  });

  const reportMutation = useMutation({
    mutationFn: (payload) =>
      submitMissionReport(id, payload, session.accessToken),
    onSuccess: async (result) => {
      if (!isActiveSessionScope(session.scope)) return;
      queryClient.setQueryData(detailKey, result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKey }),
        queryClient.invalidateQueries({
          queryKey: privateKeys(session.scope).trips.driverList,
        }),
      ]);
    },
    onError: (error) => {
      if (error.status === 401 && isActiveSessionScope(session.scope)) {
        onLogout();
      }
    },
  });

  useEffect(() => {
    if (query.error?.status === 401) onLogout();
  }, [query.error, onLogout]);

  if (query.isPending) {
    return (
      <div className={`${uiClasses.card} p-6`}>
        <LoadingState />
      </div>
    );
  }
  if (query.error?.status === 404) {
    return (
      <NotFoundPage title="Introuvable" message="Ce trajet n’existe pas." />
    );
  }
  if (query.isError) return <ErrorMessage error={query.error} />;
  if (!trip) return null;

  const next = { "à faire": "en cours", "en cours": "terminé" }[trip.status];

  return (
    <div className="space-y-6">
      <BackLink to="/chauffeur/trajets">Mes trajets</BackLink>

      <TripDetails trip={trip} />

      <div className={`${uiClasses.card} flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center`}>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Ordre de mission et statut
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Téléchargez le document officiel ou mettez à jour l’avancement.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <MissionOrderButton
            tripId={id}
            token={session.accessToken}
            sessionScope={session.scope}
          />
          {next && (
            <button
              type="button"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: next })}
              className={uiClasses.btnPrimary}
            >
              {statusMutation.isPending
                ? "Mise à jour…"
                : `Passer à « ${next} »`}
            </button>
          )}
        </div>
      </div>

      {statusMutation.isError && <ErrorMessage error={statusMutation.error} />}

      <section className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Relevé de fin de mission
          </h2>
        </div>
        <div className="space-y-5 p-5">
          <dl className="grid gap-4 rounded-md border border-slate-200 bg-slate-50/70 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Départ confirmé
              </dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {trip.departureMileage ?? "Non renseigné"}
                {trip.departureMileage != null ? " km" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Arrivée confirmée
              </dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {trip.arrivalMileage ?? "Non renseigné"}
                {trip.arrivalMileage != null ? " km" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Gasoil confirmé
              </dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {trip.fuelConsumed ?? "Non renseigné"}
                {trip.fuelConsumed != null ? " L" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Remarque confirmée
              </dt>
              <dd className="mt-1 break-words font-medium text-slate-900">
                {trip.remarks || "Aucune"}
              </dd>
            </div>
          </dl>

          <MissionReportForm
            key={id}
            tripId={id}
            initialValues={trip}
            isPending={reportMutation.isPending}
            onSubmit={(payload) => reportMutation.mutateAsync(payload)}
          />
        </div>
      </section>
    </div>
  );
}
