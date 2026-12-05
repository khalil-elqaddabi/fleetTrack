import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  createRemorque,
  getRemorque,
  getRemorques,
  updateRemorque,
} from "../../services/fleetService";
import { ErrorMessage, NotFoundPage } from "../StatusPages";
import {
  AlertBanner,
  BackLink,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const emptyRemorque = {
  registrationNumber: "",
  type: "",
  status: "available",
  currentMileage: 0,
};

function useAdminSession() {
  return useOutletContext();
}

export function RemorquesListPage() {
  const { session, onLogout } = useAdminSession();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getRemorques(session.accessToken, { signal: controller.signal })
      .then((data) => {
        if (active) setItems(data.remorques || []);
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Remorques"
        subtitle="Remorques enregistrées dans l’API."
        actions={
          <Link className={uiClasses.btnPrimary} to="/admin/remorques/nouveau">
            Nouvelle remorque
          </Link>
        }
      />

      {loading ? (
        <div className={`${uiClasses.card} p-6`}>
          <LoadingState />
        </div>
      ) : error ? (
        <ErrorMessage error={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Aucune remorque enregistrée." />
      ) : (
        <div className={`${uiClasses.card} overflow-hidden`}>
          <div className={uiClasses.tableWrapper}>
            <table className={uiClasses.table}>
              <thead>
                <tr>
                  <th scope="col" className={uiClasses.th}>
                    Immatriculation
                  </th>
                  <th scope="col" className={uiClasses.th}>
                    Type
                  </th>
                  <th scope="col" className={uiClasses.th}>
                    Statut
                  </th>
                  <th scope="col" className={uiClasses.th}>
                    Archivage
                  </th>
                  <th scope="col" className={`${uiClasses.th} text-right`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item._id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td
                      className={`${uiClasses.td} py-3 font-mono font-medium text-slate-900`}
                    >
                      {item.registrationNumber}
                    </td>
                    <td className={`${uiClasses.td} py-3`}>{item.type}</td>
                    <td className={`${uiClasses.td} py-3`}>
                      <StatusBadge value={item.status} />
                    </td>
                    <td className={`${uiClasses.td} py-3`}>
                      <StatusBadge value={item.isArchived ? "archived" : "active"}>
                        {item.isArchived ? "Archivée" : "Active"}
                      </StatusBadge>
                    </td>
                    <td className={`${uiClasses.td} py-3 text-right`}>
                      <Link
                        className={uiClasses.btnRowAction}
                        to={`/admin/remorques/${item._id}`}
                      >
                        Détail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function RemorqueForm({ initial = emptyRemorque, onSubmit, submitLabel }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const field = (name, label, type = "text") => (
    <label className={uiClasses.label}>
      {label}
      <input
        required={name === "registrationNumber" || name === "type"}
        type={type}
        min={type === "number" ? 0 : undefined}
        value={form[name] ?? ""}
        onChange={(e) =>
          setForm({
            ...form,
            [name]: type === "number" ? Number(e.target.value) : e.target.value,
          })
        }
        className={uiClasses.input}
      />
    </label>
  );

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${uiClasses.card} max-w-2xl`}>
      <div className={uiClasses.cardHeader}>
        <h2 className="text-base font-semibold text-slate-900">
          {submitLabel}
        </h2>
      </div>
      <div className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {field("registrationNumber", "Immatriculation")}
          {field("type", "Type")}
          <label className={uiClasses.label}>
            Statut
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={uiClasses.select}
            >
              {["available", "maintenance", "active"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {field("currentMileage", "Kilométrage actuel", "number")}
        </div>
        <ErrorMessage error={error} />
        <div className="pt-1">
          <button disabled={saving} className={uiClasses.btnPrimary}>
            {saving ? "Enregistrement…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export function CreateRemorquePage() {
  const { session, onLogout } = useAdminSession();
  const navigate = useNavigate();
  return (
    <div className="space-y-5">
      <BackLink to="/admin/remorques">Retour aux remorques</BackLink>
      <RemorqueForm
        submitLabel="Créer la remorque"
        onSubmit={async (form) => {
          try {
            await createRemorque(
              {
                registrationNumber: form.registrationNumber,
                type: form.type,
                status: form.status,
                currentMileage: Number(form.currentMileage),
              },
              session.accessToken,
            );
            navigate("/admin/remorques");
          } catch (err) {
            if (err.status === 401) onLogout();
            throw err;
          }
        }}
      />
    </div>
  );
}

export function RemorqueDetailPage() {
  const { id } = useParams();
  const { session, onLogout } = useAdminSession();
  const [loaded, setLoaded] = useState({ id: null, item: null, error: null });
  const [actionError, setActionError] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getRemorque(id, session.accessToken, { signal: controller.signal })
      .then((data) => {
        if (active) setLoaded({ id, item: data.remorque, error: null });
      })
      .catch((err) => {
        if (active && err.name !== "AbortError") {
          setLoaded({ id, item: null, error: err });
          if (err.status === 401) onLogout();
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, session.accessToken, onLogout]);

  const item = loaded.id === id ? loaded.item : null;
  const error = loaded.id === id ? loaded.error : null;

  if (loaded.id !== id) {
    return (
      <div className={`${uiClasses.card} p-6`}>
        <LoadingState />
      </div>
    );
  }
  if (error?.status === 404) {
    return (
      <NotFoundPage
        title="Introuvable"
        message="Cette remorque n’existe pas."
      />
    );
  }
  if (error) return <ErrorMessage error={error} />;
  if (!item) return null;

  const archive = async () => {
    if (!window.confirm(`Archiver ${item.registrationNumber} ?`)) return;
    setMessage("");
    setActionError(null);
    try {
      const data = await updateRemorque(
        id,
        { isArchived: true },
        session.accessToken,
      );
      setLoaded({ id, item: data.remorque, error: null });
      setMessage("Archivage confirmé par le serveur.");
    } catch (err) {
      setActionError(err);
      if (err.status === 401) onLogout();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/admin/remorques"
        backLabel="Retour aux remorques"
        title={item.registrationNumber}
        actions={
          !item.isArchived && (
            <button
              type="button"
              onClick={archive}
              className={uiClasses.btnWarningOutline}
            >
              Archiver
            </button>
          )
        }
      />

      <section className={`${uiClasses.card} p-5`}>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">Type</dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {item.type}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Statut</dt>
            <dd className="mt-1">
              <StatusBadge value={item.status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Kilométrage</dt>
            <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
              {item.currentMileage} km
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Archivage</dt>
            <dd className="mt-1">
              <StatusBadge value={item.isArchived ? "archived" : "active"}>
                {item.isArchived ? "Archivée" : "Non archivée"}
              </StatusBadge>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500">ID</dt>
            <dd className="mt-1 font-mono text-xs text-slate-700">
              {item._id}
            </dd>
          </div>
        </dl>
        {message && (
          <AlertBanner variant="success" role="status" className="mt-4">
            {message}
          </AlertBanner>
        )}
        {actionError && (
          <div className="mt-4">
            <ErrorMessage error={actionError} />
          </div>
        )}
      </section>

      <RemorqueForm
        key={`${item._id}-${item.updatedAt || "loaded"}`}
        initial={item}
        submitLabel="Enregistrer"
        onSubmit={async (form) => {
          try {
            const data = await updateRemorque(id, form, session.accessToken);
            setLoaded({ id, item: data.remorque, error: null });
            setMessage("Modifications confirmées par le serveur.");
          } catch (err) {
            if (err.status === 401) onLogout();
            throw err;
          }
        }}
      />
    </div>
  );
}
