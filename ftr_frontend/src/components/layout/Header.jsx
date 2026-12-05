import { useDispatch, useSelector } from "react-redux";
import {
  selectTableDensity,
  setTableDensity,
  setCompactNavigation,
} from "../../features/ui/uiSlice";
import { LogOutIcon, MenuIcon } from "../common/Icons";

function Header({ title, user, onLogout, onOpenMenu }) {
  const compactNavigation = useSelector((state) => state.ui.compactNavigation);
  const tableDensity = useSelector(selectTableDensity);
  const dispatch = useDispatch();
  const fullName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
  const initials =
    `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`.toUpperCase() ||
    "U";

  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 md:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        )}
        <h2 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
          {title}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        {user?.role === "ADMIN" && (
          <div className="flex flex-wrap items-center gap-2 border-slate-200 sm:border-r sm:pr-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Densité des tableaux</span>
              <select
                aria-label="Densité des tableaux"
                value={tableDensity}
                onChange={(event) =>
                  dispatch(setTableDensity(event.target.value))
                }
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:border-slate-400 focus:border-blue-600 focus:outline-none"
              >
                <option value="comfortable">Confortable</option>
                <option value="compact">Compacte</option>
              </select>
            </label>
            <button
              type="button"
              aria-pressed={compactNavigation}
              onClick={() => dispatch(setCompactNavigation(!compactNavigation))}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                compactNavigation
                  ? "border-blue-200 bg-blue-50 text-blue-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {compactNavigation ? "Navigation normale" : "Navigation compacte"}
            </button>
          </div>
        )}

        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
            {initials}
          </div>
          <div className="hidden min-w-0 text-left sm:block">
            <p className="truncate text-sm font-medium leading-tight text-slate-900">
              {fullName || "User"}
            </p>
            <p className="text-xs leading-tight text-slate-500">
              {user?.role === "ADMIN" ? "Administrator" : "Chauffeur"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
        >
          <LogOutIcon className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
