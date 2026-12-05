import { useState } from "react";
import { Link } from "react-router-dom";
import { RefreshIcon } from "../../components/common/Icons";
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const emptyTruck = {
  registrationNumber: "",
  brand: "",
  model: "",
  status: "available",
  currentMileage: 0,
};

function TrucksManagement({
  trucks,
  selectedTruck,
  loading,
  error,
  onRefresh,
  onSelectTruck,
  onSave,
  onDelete,
}) {
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(emptyTruck);
  const [editingId, setEditingId] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const visibleTrucks = trucks.filter(
    (truck) =>
      !truck.isArchived && (filter === "all" || truck.status === filter),
  );

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    try {
      await onSave(form, editingId);
      setForm(emptyTruck);
      setEditingId("");
    } catch (saveError) {
      setActionError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (truck) => {
    setForm({
      registrationNumber: truck.registrationNumber,
      brand: truck.brand,
      model: truck.model,
      status: truck.status,
      currentMileage: truck.currentMileage,
    });
    setEditingId(truck._id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trucks"
        subtitle="View and manage registered fleet vehicles."
        actions={
          <button
            type="button"
            onClick={onRefresh}
            className={uiClasses.btnSecondary}
          >
            <RefreshIcon className="h-4 w-4" />
            <span>Refresh list</span>
          </button>
        }
      />

      <form onSubmit={submit} className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Edit truck" : "Add a truck"}
          </h2>
        </div>
        <div className="grid min-w-0 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
          {[
            ["registrationNumber", "Registration number"],
            ["brand", "Brand"],
            ["model", "Model"],
          ].map(([name, label]) => (
            <label key={name} className={uiClasses.label}>
              {label}
              <input
                required
                value={form[name]}
                onChange={(event) =>
                  setForm({ ...form, [name]: event.target.value })
                }
                className={uiClasses.input}
              />
            </label>
          ))}
          <label className={uiClasses.label}>
            Status
            <select
              value={form.status}
              onChange={(event) =>
                setForm({ ...form, status: event.target.value })
              }
              className={uiClasses.select}
            >
              <option value="available">Available</option>
              <option value="maintenance">Maintenance</option>
              <option value="active">Active</option>
            </select>
          </label>
          <label className={uiClasses.label}>
            Current mileage
            <input
              required
              min="0"
              type="number"
              value={form.currentMileage}
              onChange={(event) =>
                setForm({ ...form, currentMileage: Number(event.target.value) })
              }
              className={uiClasses.input}
            />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <button
              disabled={saving}
              className={`${uiClasses.btnPrimary} flex-1`}
            >
              {saving ? "Saving…" : editingId ? "Save changes" : "Create truck"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setForm(emptyTruck);
                  setEditingId("");
                }}
                className={uiClasses.btnSecondary}
              >
                Cancel
              </button>
            )}
          </div>
          {actionError && (
            <div className="sm:col-span-2 lg:col-span-6">
              <AlertBanner variant="error" role="alert">
                {actionError}
              </AlertBanner>
            </div>
          )}
        </div>
      </form>

      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <section className={`${uiClasses.card} min-w-0 overflow-hidden`}>
          <div className={uiClasses.cardHeader}>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Fleet list
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                {visibleTrucks.length}
              </span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Filter status</span>
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className={uiClasses.inlineSelect}
              >
                <option value="all">All</option>
                <option value="available">Available</option>
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="p-6">
              <LoadingState label="Loading trucks…" />
            </div>
          ) : error ? (
            <div className="p-5">
              <AlertBanner variant="error" role="alert">
                {error}
              </AlertBanner>
            </div>
          ) : visibleTrucks.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No trucks found." />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visibleTrucks.map((truck) => {
                const selected = selectedTruck?._id === truck._id;
                return (
                  <li
                    key={truck._id}
                    className={`min-w-0 px-5 py-3.5 transition-colors ${
                      selected ? "bg-blue-50/60" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSelectTruck(truck._id)}
                        className="min-w-0 flex-1 rounded-md text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-slate-900">
                            {truck.registrationNumber}
                          </span>
                          <StatusBadge value={truck.status} />
                        </div>
                        <span className="mt-1 block break-words text-sm text-slate-600">
                          {truck.brand} {truck.model}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500 tabular-nums">
                          {truck.currentMileage} km
                        </span>
                      </button>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Link
                          to={`/admin/camions/${truck._id}/pneus`}
                          className={uiClasses.btnRowAction}
                        >
                          Pneus
                        </Link>
                        <button
                          type="button"
                          onClick={() => startEditing(truck)}
                          className={uiClasses.btnRowAction}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(truck)}
                          className={uiClasses.btnRowDanger}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside
          aria-live="polite"
          className={`${uiClasses.card} min-w-0 p-5 lg:sticky lg:top-24`}
        >
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Truck details
          </h2>
          {selectedTruck ? (
            <dl className="mt-4 space-y-3.5 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Registration
                </dt>
                <dd className="mt-0.5 break-words font-mono font-semibold text-slate-900">
                  {selectedTruck.registrationNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Brand</dt>
                <dd className="mt-0.5 break-words font-medium text-slate-900">
                  {selectedTruck.brand}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Model</dt>
                <dd className="mt-0.5 break-words font-medium text-slate-900">
                  {selectedTruck.model}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Status</dt>
                <dd className="mt-1">
                  <StatusBadge value={selectedTruck.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Current mileage
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {selectedTruck.currentMileage} km
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Select a truck to see the details.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export default TrucksManagement;
