import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

function DriverLayout({ user, onLogout, session }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const title = location.pathname.includes("trajets")
    ? "My trips"
    : "Driver Dashboard";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <Sidebar
        role={user.role}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={title}
          user={user}
          onLogout={onLogout}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8">
            <Outlet context={{ session, onLogout }} />
          </div>
        </main>
      </div>
    </div>
  );
}

export default DriverLayout;
