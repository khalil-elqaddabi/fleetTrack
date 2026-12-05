import { Navigate, Outlet, useLocation } from "react-router-dom";

export function RequireAuth({ session, initializing = false }) {
  const location = useLocation();
  if (initializing) return <p role="status">Restoring session…</p>;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export function RequireRole({ session, role }) {
  if (session?.user?.role !== role) return <Navigate to="/403" replace />;
  return <Outlet />;
}
