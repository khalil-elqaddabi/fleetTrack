import { Link } from "react-router-dom";
import {
  ArrowRightIcon,
  RouteIcon,
  TrailerIcon,
  TruckIcon,
  UsersIcon,
  WrenchIcon,
} from "../../components/common/Icons";
import { AlertBanner, PageHeader } from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

const managementItems = [
  {
    to: "/admin/camions",
    title: "Fleet management",
    description: "View and manage registered trucks.",
    Icon: TruckIcon,
  },
  {
    to: "/admin/utilisateurs",
    title: "User management",
    description: "View and manage Chauffeur accounts.",
    Icon: UsersIcon,
  },
  {
    to: "/admin/remorques",
    title: "Remorques",
    description: "View and manage registered trailers.",
    Icon: TrailerIcon,
  },
  {
    to: "/admin/trajets",
    title: "Trajets",
    description: "Review and prepare assigned trips.",
    Icon: RouteIcon,
  },
];

function AdminDashboard({ stats, error }) {
  const cards = [
    {
      label: "Total Trucks",
      value: stats?.trucks,
      note: "Active fleet vehicles",
      Icon: TruckIcon,
    },
    {
      label: "Active Trips",
      value: stats?.trips,
      note: "Currently in progress",
      Icon: RouteIcon,
    },
    {
      label: "Drivers",
      value: stats?.drivers,
      note: "Registered chauffeurs",
      Icon: UsersIcon,
    },
    {
      label: "Maintenance",
      value: stats?.maintenance,
      note: "Open maintenance records",
      Icon: WrenchIcon,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        subtitle="Fleet operations at a glance."
      />

      {error && (
        <AlertBanner variant="error" role="alert">
          Dashboard data could not be loaded: {error}
        </AlertBanner>
      )}

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, note, Icon }) => (
          <div key={label} className={`${uiClasses.card} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">{label}</p>
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {value ?? "—"}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">{note}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Management</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {managementItems.map(({ to, title, description, Icon }) => (
            <Link
              key={to}
              to={to}
              className={`${uiClasses.card} group flex flex-col justify-between p-5 transition-colors hover:border-blue-300`}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-700">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-sm font-medium text-blue-700 group-hover:text-blue-800">
                <span>Open</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default AdminDashboard;
