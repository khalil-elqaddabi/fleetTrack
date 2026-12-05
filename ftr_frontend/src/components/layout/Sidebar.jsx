import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  BarChartIcon,
  BrandMarkIcon,
  CloseIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  RouteIcon,
  TrailerIcon,
  TruckIcon,
  UsersIcon,
  WrenchIcon,
} from "../common/Icons";

const adminLinks = [
  { to: "/admin", label: "Overview", end: true, Icon: LayoutDashboardIcon },
  { to: "/admin/camions", label: "Trucks", Icon: TruckIcon },
  { to: "/admin/utilisateurs", label: "Users", Icon: UsersIcon },
  { to: "/admin/remorques", label: "Remorques", Icon: TrailerIcon },
  { to: "/admin/trajets", label: "Trajets", Icon: RouteIcon },
  { to: "/admin/maintenance", label: "Maintenance", Icon: WrenchIcon },
  { to: "/admin/rapports", label: "Rapports", Icon: FileTextIcon },
  { to: "/admin/analytics", label: "Analyses", Icon: BarChartIcon },
];

const driverLinks = [
  { to: "/chauffeur", label: "Overview", end: true, Icon: LayoutDashboardIcon },
  { to: "/chauffeur/trajets", label: "My trips", Icon: RouteIcon },
];

function Sidebar({ role, mobileOpen = false, onClose }) {
  const compact = useSelector((state) => state.ui.compactNavigation);
  const links = role === "ADMIN" ? adminLinks : driverLinks;

  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600 text-white">
            <BrandMarkIcon className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            FleetTrack<span className="text-blue-400">PRO</span>
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className={`flex-1 overflow-y-auto px-3 ${compact ? "py-3" : "py-5"}`}>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {role === "ADMIN" ? "Workspace" : "Operations"}
        </p>
        <nav aria-label="Primary navigation" className={compact ? "space-y-0.5" : "space-y-1"}>
          {links.map(({ to, label, end, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-3 ${
                  compact ? "py-1.5" : "py-2"
                } text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="shrink-0 border-t border-slate-800 px-5 py-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Account type
        </p>
        <p className="mt-1 text-sm font-medium text-white">
          {role === "ADMIN" ? "Administrator" : "Chauffeur"}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`${
          mobileOpen ? "fixed inset-y-0 left-0 z-50 flex w-64" : "hidden"
        } shrink-0 border-r border-slate-800 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:flex-col`}
      >
        {content}
      </aside>
    </>
  );
}

export default Sidebar;
