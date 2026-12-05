import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

function resolveAdminTitle(pathname) {
  if (pathname.includes("/pneus")) return "Pneus";
  if (pathname.includes("utilisateurs")) return "Users";
  if (pathname.includes("camions")) return "Trucks";
  if (pathname.includes("remorques")) return "Remorques";
  if (pathname.includes("trajets")) return "Trajets";
  if (pathname.includes("maintenance")) return "Maintenance";
  if (pathname.includes("rapports")) return "Rapports";
  if (pathname.includes("analytics")) return "Analyses";
  return "Admin Dashboard";
}

function AdminLayout({ user, onLogout, session }) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const title = resolveAdminTitle(location.pathname);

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
          <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
            <Outlet context={{ session, onLogout }} />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
