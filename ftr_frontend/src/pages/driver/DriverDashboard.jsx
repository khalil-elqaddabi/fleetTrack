import { Link } from "react-router-dom";
import { ArrowRightIcon, RouteIcon } from "../../components/common/Icons";
import { PageHeader } from "../../components/common/UI";
import { uiClasses } from "../../components/common/uiClasses";

function DriverDashboard({ user }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.firstName || "Driver"}`}
        subtitle="Here's your driving activity and trip information."
      />

      <section className={`${uiClasses.card} p-6`}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700">
              <RouteIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                My trips
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View the trips assigned to your account.
              </p>
            </div>
          </div>
          <Link
            to="/chauffeur/trajets"
            className={`${uiClasses.btnPrimary} w-full sm:w-auto`}
          >
            <span>View my trips</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default DriverDashboard;
