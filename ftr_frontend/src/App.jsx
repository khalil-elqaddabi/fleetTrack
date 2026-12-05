import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { login, refreshAccessToken, register } from "./services/authService";
import {
  createChauffeur,
  getChauffeursCount,
  getUsers,
  updateChauffeurStatus,
} from "./services/userService";
import {
  createTruck,
  deleteTruck,
  getMaintenances,
  getTruckCount,
  getTrucks,
  updateTruck,
} from "./services/fleetService";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AdminLayout from "./components/layout/AdminLayout";
import DriverLayout from "./components/layout/DriverLayout";
import { RequireAuth, RequireRole } from "./components/routing/RouteGuards";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersManagement from "./pages/admin/UsersManagement";
import TrucksManagement from "./pages/admin/TrucksManagement";
import DriverDashboard from "./pages/driver/DriverDashboard";
import {
  RemorquesListPage,
  CreateRemorquePage,
  RemorqueDetailPage,
} from "./pages/admin/RemorquesPages";
import {
  AdminTrajetsListPage,
  CreateTrajetPage,
  AdminTrajetDetailPage,
  MyTripsPage,
  DriverTrajetDetailPage,
} from "./pages/trajets/TrajetsPages";
import { AccessDeniedPage, NotFoundPage } from "./pages/StatusPages";
import MaintenancePage from "./features/maintenance/MaintenancePage";
import AnalyticsPage from "./features/analytics/AnalyticsPage";
import PlannedModulePage from "./features/maintenance/PlannedModulePage";
import TiresPage from "./features/tires/TiresPage";
import { clearPrivateQueries } from "./app/queryKeys";
import { setActiveSessionScope } from "./app/sessionScope";
import { tripsQuery } from "./features/trips/queries";
import "./App.css";

function HomeRedirect({ session }) {
  if (!session) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={session.user.role === "ADMIN" ? "/admin" : "/chauffeur"}
      replace
    />
  );
}

function LoginRoute({ session, onLogin, onRegister, authInitializing }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  if (authInitializing) return <p role="status">Restoring session…</p>;
  if (session) return <HomeRedirect session={session} />;
  const destination = location.state?.from;
  const safeReturnPath = (role) => {
    const path =
      typeof destination?.pathname === "string" &&
      destination.pathname.startsWith("/")
        ? destination.pathname
        : "";
    if (
      path === "/403" ||
      (role === "ADMIN" && path.startsWith("/admin")) ||
      (role === "CHAUFFEUR" && path.startsWith("/chauffeur"))
    )
      return path;
    return role === "ADMIN" ? "/admin" : "/chauffeur";
  };
  const submitLogin = async (credentials) => {
    setLoading(true);
    setError("");
    try {
      const next = await onLogin(credentials);
      navigate(safeReturnPath(next.user.role), { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };
  const submitRegister = async (data) => {
    setLoading(true);
    setError("");
    try {
      const next = await onRegister(data);
      navigate(safeReturnPath(next.user.role), { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };
  return showRegister ? (
    <RegisterPage
      onRegister={submitRegister}
      loading={loading}
      error={error}
      onShowLogin={() => {
        setError("");
        setShowRegister(false);
      }}
    />
  ) : (
    <LoginPage
      onLogin={submitLogin}
      loading={loading}
      error={error}
      onShowRegister={() => {
        setError("");
        setShowRegister(true);
      }}
    />
  );
}

function AdminDashboardRoute({ session, onLogout }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const trips = useQuery(tripsQuery(session.scope, "ADMIN", session.accessToken));
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.all([
      getTruckCount(session.accessToken, { signal: controller.signal }),
      getMaintenances(session.accessToken, { signal: controller.signal }),
      getChauffeursCount(session.accessToken, { signal: controller.signal }),
    ])
      .then(([c, m, u]) => {
        if (active)
          setStats({
            trucks: c.count,
            maintenance: (m.maintenances || []).filter(
              (item) =>
                item.status === "pending" || item.status === "in_progress",
            ).length,
            drivers: u.count,
          });
      })
      .catch((err) => {
        if (active) {
          setError(err);
          if (err.status === 401) onLogout();
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [session.accessToken, onLogout]);
  useEffect(() => { if (trips.error?.status === 401) onLogout(); }, [trips.error, onLogout]);
  const dashboardStats = stats ? { ...stats, trips: trips.data ? (trips.data.trajets || []).filter((item) => item.status === "en cours").length : null } : null;
  return <AdminDashboard stats={dashboardStats} error={error?.message || trips.error?.message} />;
}

function UsersRoute({ session, onLogout }) {
  const [users, setUsers] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await getUsers(session.accessToken);
      setUsers(r.users || []);
    } catch (e) {
      setError(e.message);
      if (e.status === 401) onLogout();
    } finally {
      setLoading(false);
    }
  }, [session.accessToken, onLogout]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getUsers(session.accessToken, { signal: controller.signal })
      .then((r) => {
        if (active) setUsers(r.users || []);
      })
      .catch((e) => {
        if (active && e.name !== "AbortError") {
          setError(e.message);
          if (e.status === 401) onLogout();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [session.accessToken, onLogout]);
  const create = async (form) => {
    try {
      const result = await createChauffeur(form, session.accessToken);
      await refresh();
      setSelectedId(result.user.id);
    } catch (e) {
      if (e.status === 401) onLogout();
      throw e;
    }
  };
  const changeStatus = async (user) => {
    try {
      const result = await updateChauffeurStatus(
        user._id || user.id,
        !user.isActive,
        session.accessToken,
      );
      setUsers((items) =>
        items.map((item) =>
          (item._id || item.id) === (user._id || user.id) ? result.user : item,
        ),
      );
    } catch (e) {
      setError(e.message);
      if (e.status === 401) onLogout();
    }
  };
  return (
    <UsersManagement
      users={users}
      selectedUser={users.find((x) => (x._id || x.id) === selectedId)}
      loading={loading}
      error={error}
      onRefresh={refresh}
      onSelectUser={setSelectedId}
      onCreate={create}
      onStatusChange={changeStatus}
    />
  );
}

function TrucksRoute({ session, onLogout }) {
  const [trucks, setTrucks] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await getTrucks(session.accessToken);
      setTrucks(r.camions || []);
    } catch (e) {
      setError(e.message);
      if (e.status === 401) onLogout();
    } finally {
      setLoading(false);
    }
  }, [session.accessToken, onLogout]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getTrucks(session.accessToken, { signal: controller.signal })
      .then((r) => {
        if (active) setTrucks(r.camions || []);
      })
      .catch((e) => {
        if (active && e.name !== "AbortError") {
          setError(e.message);
          if (e.status === 401) onLogout();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [session.accessToken, onLogout]);
  const save = async (data, id) => {
    try {
      const r = id
        ? await updateTruck(id, data, session.accessToken)
        : await createTruck(data, session.accessToken);
      setSelectedId(r.camion._id);
      await refresh();
    } catch (e) {
      if (e.status === 401) onLogout();
      throw e;
    }
  };
  const remove = async (truck) => {
    if (
      !window.confirm(`Permanently delete truck ${truck.registrationNumber}?`)
    )
      return;
    try {
      await deleteTruck(truck._id, session.accessToken);
      if (selectedId === truck._id) setSelectedId("");
      await refresh();
    } catch (e) {
      setError(e.message);
      if (e.status === 401) onLogout();
    }
  };
  return (
    <TrucksManagement
      trucks={trucks}
      selectedTruck={trucks.find((x) => x._id === selectedId)}
      loading={loading}
      error={error}
      onRefresh={refresh}
      onSelectTruck={setSelectedId}
      onSave={save}
      onDelete={remove}
    />
  );
}

export function RoutedApp() {
  const [session, setSession] = useState(null);
  const [authInitializing, setAuthInitializing] = useState(() =>
    Boolean(window.sessionStorage.getItem("ftr.refreshToken")),
  );
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const logout = useCallback(() => {
    window.sessionStorage.removeItem("ftr.refreshToken");
    window.sessionStorage.removeItem("ftr.user");
    setActiveSessionScope(null);
    if (session?.scope) void clearPrivateQueries(queryClient, session.scope);
    setSession(null);
    navigate("/login", { replace: true });
  }, [navigate, queryClient, session]);
  const acceptSession = (data) => {
    if (
      !data?.user ||
      !data.accessToken ||
      !["ADMIN", "CHAUFFEUR"].includes(data.user.role)
    )
      throw new Error("The API did not return a valid user session.");
    const next = {
      user: data.user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      scope: `${data.user._id || data.user.id}:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`,
    };
    setActiveSessionScope(next.scope);
    if (data.refreshToken) {
      window.sessionStorage.setItem("ftr.refreshToken", data.refreshToken);
      window.sessionStorage.setItem("ftr.user", JSON.stringify(data.user));
    }
    setSession(next);
    return next;
  };
  const handleLogin = async (credentials) =>
    acceptSession(await login(credentials));
  const handleRegister = async (data) => acceptSession(await register(data));
  useEffect(() => {
    const refreshToken = window.sessionStorage.getItem("ftr.refreshToken");
    const storedUser = window.sessionStorage.getItem("ftr.user");
    if (!refreshToken) return;
    let active = true;
    (async () => {
      try {
        if (!storedUser) throw new Error("Stored user is unavailable.");
        const user = JSON.parse(storedUser);
        const result = await refreshAccessToken(refreshToken);
        if (active) acceptSession({ user, accessToken: result.accessToken, refreshToken });
      } catch {
        window.sessionStorage.removeItem("ftr.refreshToken");
        window.sessionStorage.removeItem("ftr.user");
      } finally {
        if (active) setAuthInitializing(false);
      }
    })();
    return () => { active = false; };
  }, []);
  return (
    <Routes>
      <Route path="/" element={authInitializing ? null : <HomeRedirect session={session} />} />
      <Route
        path="/login"
        element={
          <LoginRoute
            session={session}
            authInitializing={authInitializing}
            onLogin={handleLogin}
            onRegister={handleRegister}
          />
        }
      />
      <Route element={<RequireAuth session={session} initializing={authInitializing} />}>
        <Route path="/403" element={<AccessDeniedPage />} />
        <Route element={<RequireRole session={session} role="ADMIN" />}>
          <Route
            path="/admin"
            element={
              <AdminLayout
                user={session?.user}
                session={session}
                onLogout={logout}
              />
            }
          >
            <Route
              index
              element={
                <AdminDashboardRoute session={session} onLogout={logout} />
              }
            />
            <Route
              path="utilisateurs"
              element={<UsersRoute session={session} onLogout={logout} />}
            />
            <Route
              path="camions"
              element={<TrucksRoute session={session} onLogout={logout} />}
            />
            <Route path="remorques" element={<RemorquesListPage />} />
            <Route path="remorques/nouveau" element={<CreateRemorquePage />} />
            <Route path="remorques/:id" element={<RemorqueDetailPage />} />
            <Route path="trajets" element={<AdminTrajetsListPage />} />
            <Route path="trajets/nouveau" element={<CreateTrajetPage />} />
            <Route path="trajets/:id" element={<AdminTrajetDetailPage />} />
            <Route path="maintenance" element={<MaintenancePage />} />
            <Route path="rapports" element={<PlannedModulePage title="Rapports v1 indisponibles" message="Le backend feature/backend-v2-integration ne fournit pas de route d’agrégation de rapports v1. Les données d’un trajet individuel restent accessibles dans son détail; aucun rapport synthétique n’est simulé ici." />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="camions/:id/pneus" element={<TiresPage />} />
          </Route>
        </Route>
        <Route element={<RequireRole session={session} role="CHAUFFEUR" />}>
          <Route
            path="/chauffeur"
            element={
              <DriverLayout
                user={session?.user}
                session={session}
                onLogout={logout}
              />
            }
          >
            <Route index element={<DriverDashboard user={session?.user} />} />
            <Route path="trajets" element={<MyTripsPage />} />
            <Route path="trajets/:id" element={<DriverTrajetDetailPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <RoutedApp />
    </BrowserRouter>
  );
}

export default App;
