import truckBackground from "../../assets/cam.png";
import {
  BrandMarkIcon,
  RouteIcon,
  TruckIcon,
  WrenchIcon,
} from "../common/Icons";

const capabilities = [
  { Icon: TruckIcon, label: "Fleet and trailer registry" },
  { Icon: RouteIcon, label: "Trip assignments and mission reports" },
  { Icon: WrenchIcon, label: "Preventive maintenance and tire tracking" },
];

function AuthLayout({ headline, subtitle, children }) {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      <section className="flex flex-col justify-between border-b border-slate-800 bg-slate-900 p-6 text-slate-200 lg:w-[44%] lg:border-b-0 lg:border-r lg:p-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-600 text-white">
            <BrandMarkIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              FleetTrack<span className="text-blue-400">PRO</span>
            </h1>
            <p className="text-xs text-slate-400">Fleet Management Platform</p>
          </div>
        </div>

        <div className="my-8 space-y-6 lg:my-0">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {headline}
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {subtitle}
            </p>
          </div>

          <div className="hidden overflow-hidden rounded-lg border border-slate-800 bg-slate-950 lg:block">
            <img
              src={truckBackground}
              alt="Fleet truck operations"
              className="h-44 w-full object-cover object-center opacity-80"
            />
          </div>

          <ul className="space-y-2.5">
            {capabilities.map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2.5 text-sm text-slate-300"
              >
                <Icon className="h-4 w-4 text-blue-400" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          © 2026 FleetTrackPRO. Enterprise fleet operations.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-12">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          {children}
        </div>
      </section>
    </main>
  );
}

export default AuthLayout;
