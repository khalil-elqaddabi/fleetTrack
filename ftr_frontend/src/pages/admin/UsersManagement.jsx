import { useState } from "react";
import { RefreshIcon } from "../../components/common/Icons";
import {
  AlertBanner,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const emptyUser = { firstName: "", lastName: "", email: "", password: "" };

function UsersManagement({
  users,
  selectedUser,
  loading,
  error,
  onRefresh,
  onSelectUser,
  onCreate,
  onStatusChange,
}) {
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(emptyUser);
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const shownUsers = users.filter(
    (user) =>
      filter === "all" ||
      user.role === filter ||
      (filter === "active" && user.isActive) ||
      (filter === "suspended" && !user.isActive),
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    try {
      await onCreate(form);
      setForm(emptyUser);
    } catch (submitError) {
      setActionError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        subtitle="Manage registered Admins and Chauffeurs."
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

      <form onSubmit={handleSubmit} className={uiClasses.card}>
        <div className={uiClasses.cardHeader}>
          <h2 className="text-base font-semibold text-slate-900">
            Add a Chauffeur
          </h2>
        </div>
        <div className="grid min-w-0 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["firstName", "First name", "text"],
            ["lastName", "Last name", "text"],
            ["email", "Email", "email"],
            ["password", "Temporary password", "password"],
          ].map(([name, label, type]) => (
            <label key={name} className={uiClasses.label}>
              {label}
              <input
                required
                type={type}
                value={form[name]}
                onChange={(event) =>
                  setForm({ ...form, [name]: event.target.value })
                }
                className={uiClasses.input}
              />
            </label>
          ))}
          <div className="flex items-end">
            <button
              disabled={saving}
              className={`${uiClasses.btnPrimary} w-full`}
            >
              {saving ? "Saving…" : "Create Chauffeur"}
            </button>
          </div>
          {actionError && (
            <div className="sm:col-span-2 lg:col-span-5">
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
                Directory
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                {shownUsers.length}
              </span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Filter</span>
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className={uiClasses.inlineSelect}
              >
                <option value="all">All users</option>
                <option value="ADMIN">Admins</option>
                <option value="CHAUFFEUR">Chauffeurs</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>
          </div>

          {loading ? (
            <div className="p-6">
              <LoadingState label="Loading users…" />
            </div>
          ) : error ? (
            <div className="p-5">
              <AlertBanner variant="error" role="alert">
                {error}
              </AlertBanner>
            </div>
          ) : shownUsers.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No users found." />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {shownUsers.map((user) => {
                const userId = user._id || user.id;
                const selected = (selectedUser?._id || selectedUser?.id) === userId;
                const initials =
                  `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`.toUpperCase() ||
                  "U";
                return (
                  <li
                    key={userId}
                    className={`flex min-w-0 flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                      selected ? "bg-blue-50/60" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectUser(userId)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
                        {initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm font-medium text-slate-900">
                          {user.firstName} {user.lastName}
                        </span>
                        <span className="mt-0.5 block break-all text-xs text-slate-500">
                          {user.email}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <StatusBadge value={user.role} />
                          <StatusBadge value={user.isActive ? "active" : "suspended"}>
                            {user.isActive ? "Active" : "Suspended"}
                          </StatusBadge>
                        </span>
                      </span>
                    </button>
                    {user.role === "CHAUFFEUR" && (
                      <button
                        type="button"
                        onClick={() => onStatusChange(user)}
                        className={uiClasses.btnRowAction}
                      >
                        {user.isActive ? "Suspend" : "Reactivate"}
                      </button>
                    )}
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
            User details
          </h2>
          {selectedUser ? (
            <dl className="mt-4 space-y-3.5 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Name</dt>
                <dd className="mt-0.5 break-words font-medium text-slate-900">
                  {selectedUser.firstName} {selectedUser.lastName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 break-all text-slate-800">
                  {selectedUser.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Role</dt>
                <dd className="mt-1">
                  <StatusBadge value={selectedUser.role} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Status</dt>
                <dd className="mt-1">
                  <StatusBadge value={selectedUser.isActive ? "active" : "suspended"}>
                    {selectedUser.isActive ? "Active" : "Suspended"}
                  </StatusBadge>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Select a user to see the details.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export default UsersManagement;
