import { useQuery } from "@tanstack/react-query";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import AdminLayout from "../components/layout/AdminLayout";
import MissionOrderButton from "../features/trips/MissionOrderButton";
import { DriverTrajetDetailPage } from "../pages/trajets/TrajetsPages";
import { RequireAuth, RequireRole } from "../components/routing/RouteGuards";
import MaintenancePage from "../features/maintenance/MaintenancePage";
import AnalyticsPage from "../features/analytics/AnalyticsPage";
import { createAppQueryClient } from "../app/queryClient";
import AppProviders from "../app/AppProviders";
import { clearPrivateQueries, privateKeys } from "../app/queryKeys";
import { setActiveSessionScope } from "../app/sessionScope";
import { tripsQuery } from "../features/trips/queries";
import RetryAfterButton from "../components/RetryAfterButton";
import { server } from "./server";
import { createTestQueryClient, createTestStore, renderWithProviders } from "./test-utils";
import { RoutedApp } from "../App";

const API = "http://localhost:5000";
const driverSession = { scope: "driver-scope", accessToken: "driver-test-token", user: { id: "driver-1", role: "CHAUFFEUR", firstName: "Ada", lastName: "Driver" } };
const adminSession = { scope: "admin-scope", accessToken: "admin-test-token", user: { id: "admin-1", role: "ADMIN", firstName: "Ari", lastName: "Admin" } };
const tripFixture = {
  _id: "trip-1", departureSite: "Rabat", arrivalSite: "Casa", merchandise: "Parts", status: "en cours",
  departureMileage: null, arrivalMileage: null, fuelConsumed: null, remarks: "",
  plannedStartDate: "2026-03-01T09:00:00.000Z", plannedEndDate: "2026-03-01T12:00:00.000Z",
};

function SessionRoute({ session, onLogout = () => {}, children }) {
  return <>{children || <Outlet context={{ session, onLogout }} />}</>;
}

function renderDriverTrip({ session = driverSession, onLogout = vi.fn(), tripId = "trip-1" } = {}) {
  setActiveSessionScope(session.scope);
  const element = <Routes><Route element={<SessionRoute session={session} onLogout={onLogout} />}><Route path="/chauffeur/trajets/:id" element={<DriverTrajetDetailPage />} /></Route></Routes>;
  const result = renderWithProviders(element, { route: `/chauffeur/trajets/${tripId}` });
  return { ...result, onLogout };
}

function renderAdminRoutes({ route = "/admin/analytics", store = createTestStore(), queryClient = createTestQueryClient() } = {}) {
  const user = adminSession.user;
  return renderWithProviders(
    <Routes><Route path="/admin" element={<AdminLayout user={user} session={adminSession} onLogout={vi.fn()} />}>
      <Route path="analytics" element={<AnalyticsPage />} />
      <Route path="maintenance" element={<MaintenancePage />} />
    </Route></Routes>,
    { route, store, queryClient },
  );
}

function PrivateTripsProbe({ scope, token }) {
  const query = useQuery(tripsQuery(scope, "ADMIN", token));
  return <p>{query.data?.trajets?.[0]?.departureSite || "Loading"}</p>;
}

const getTripHandler = (readTrip, calls) => http.get(`${API}/api/trajets/:id`, ({ params }) => {
  calls.count += 1;
  return HttpResponse.json({ success: true, trajet: { ...readTrip(), _id: params.id } });
});

describe("Sprint 3 frontend integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    window.sessionStorage.clear();
  });

  it("1. validates an invalid mission report, focuses the first invalid input, and sends no PUT", async () => {
    const detailCalls = { count: 0 };
    let reportCalls = 0;
    server.use(
      getTripHandler(() => tripFixture, detailCalls),
      http.put(`${API}/api/trajets/:id/mileage-fuel`, () => { reportCalls += 1; return HttpResponse.json({ success: true }); }),
    );
    renderDriverTrip();
    const departure = await screen.findByRole("spinbutton", { name: /kilométrage de départ/i });
    const arrival = screen.getByRole("spinbutton", { name: /kilométrage d’arrivée/i });
    await userEvent.setup().click(screen.getByRole("button", { name: /envoyer le relevé/i }));
    expect((await screen.findAllByText(/saisissez une valeur numérique/i)).length).toBe(3);
    expect(document.activeElement).toBe(departure);
    expect(departure.getAttribute("aria-invalid")).toBe("true");
    expect(arrival.getAttribute("aria-invalid")).toBe("true");
    expect(reportCalls).toBe(0);
    expect(detailCalls.count).toBe(1);
  });

  it("2. submits the supported mission-report payload, confirms it, and refreshes trip detail", async () => {
    const trip = { ...tripFixture };
    const detailCalls = { count: 0 };
    let received;
    server.use(
      getTripHandler(() => trip, detailCalls),
      http.put(`${API}/api/trajets/:id/mileage-fuel`, async ({ request }) => {
        received = await request.json();
        Object.assign(trip, { departureMileage: received.departureMileage, arrivalMileage: received.arrivalMileage, fuelConsumed: received.fuelConsumed, remarks: received.remarks });
        return HttpResponse.json({ success: true, message: "Saved", trajet: { ...trip } });
      }),
      http.get(`${API}/api/trajets/mes-trajets`, () => HttpResponse.json({ success: true, trajets: [] })),
    );
    renderDriverTrip();
    const user = userEvent.setup();
    await user.type(await screen.findByRole("spinbutton", { name: /kilométrage de départ/i }), "1200");
    await user.type(screen.getByRole("spinbutton", { name: /kilométrage d’arrivée/i }), "1380");
    await user.type(screen.getByRole("spinbutton", { name: /gasoil consommé/i }), "42.5");
    await user.type(screen.getByRole("textbox", { name: /remarque/i }), "Livraison terminée");
    await user.click(screen.getByRole("button", { name: /envoyer le relevé/i }));
    expect((await screen.findByRole("status")).textContent).toMatch(/relevé confirmé par le serveur/i);
    expect(received).toEqual({ departureMileage: 1200, arrivalMileage: 1380, fuelConsumed: 42.5, remarks: "Livraison terminée" });
    await waitFor(() => expect(detailCalls.count).toBeGreaterThanOrEqual(2));
    expect((await screen.findAllByText("1380 km")).length).toBeGreaterThanOrEqual(2);
  });

  it("3. preserves the mission-report draft and displays server rejection", async () => {
    const detailCalls = { count: 0 };
    server.use(
      getTripHandler(() => tripFixture, detailCalls),
      http.put(`${API}/api/trajets/:id/mileage-fuel`, () => HttpResponse.json({ success: false, message: "Trip report rejected" }, { status: 409 })),
    );
    renderDriverTrip();
    const user = userEvent.setup();
    const departure = await screen.findByRole("spinbutton", { name: /kilométrage de départ/i });
    const arrival = screen.getByRole("spinbutton", { name: /kilométrage d’arrivée/i });
    const fuel = screen.getByRole("spinbutton", { name: /gasoil consommé/i });
    await user.type(departure, "1200");
    await user.type(arrival, "1380");
    await user.type(fuel, "42");
    await user.type(screen.getByRole("textbox", { name: /remarque/i }), "Keep this draft");
    await user.click(screen.getByRole("button", { name: /envoyer le relevé/i }));
    expect((await screen.findByRole("alert")).textContent).toContain("Trip report rejected");
    expect(departure.value).toBe("1200");
    expect(arrival.value).toBe("1380");
    expect(fuel.value).toBe("42");
    expect(screen.getByRole("textbox", { name: /remarque/i }).value).toBe("Keep this draft");
  });

  it("4. retries a failed mission-order URL request and opens the newly returned URL without caching it", async () => {
    let requests = 0;
    server.use(http.get(`${API}/api/v2/trips/:id/mission-order-url`, () => {
      requests += 1;
      if (requests === 1) return HttpResponse.json({ message: "Storage temporarily unavailable" }, { status: 502 });
      return HttpResponse.json({ success: true, url: "https://documents.example.test/signed-fresh", expiresIn: 900 });
    }));
    const popup = { close: vi.fn(), location: { replace: vi.fn() }, opener: {} };
    vi.spyOn(window, "open").mockReturnValue(popup);
    const session = driverSession;
    setActiveSessionScope(session.scope);
    const { queryClient, store } = renderWithProviders(<MissionOrderButton tripId="trip-1" token={session.accessToken} sessionScope={session.scope} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /télécharger l’ordre de mission/i }));
    expect((await screen.findByRole("status")).textContent).toMatch(/storage temporarily unavailable/i);
    await user.click(screen.getByRole("button", { name: /redemander le lien/i }));
    await waitFor(() => expect(popup.location.replace).toHaveBeenCalledWith("https://documents.example.test/signed-fresh"));
    expect(requests).toBe(2);
    expect(JSON.stringify(queryClient.getQueryCache().getAll().map((query) => query.queryKey))).not.toContain("signed-fresh");
    expect(JSON.stringify(store.getState())).not.toContain("signed-fresh");
  });

  it("5. redirects a Chauffeur away from an Admin route without rendering protected content", async () => {
    let protectedRequests = 0;
    server.use(http.get(`${API}/api/admin/private`, () => { protectedRequests += 1; return HttpResponse.json({ private: "secret" }); }));
    const chauffeur = driverSession;
    renderWithProviders(
      <Routes>
        <Route element={<RequireAuth session={chauffeur} />}>
          <Route element={<RequireRole session={chauffeur} role="ADMIN" />}>
            <Route path="/admin/private" element={<><p>Protected admin data</p><button onClick={() => fetch(`${API}/api/admin/private`)}>Load</button></>} />
          </Route>
          <Route path="/403" element={<h1>Access denied</h1>} />
        </Route>
      </Routes>,
      { route: "/admin/private" },
    );
    expect(await screen.findByRole("heading", { name: /access denied/i })).toBeTruthy();
    expect(screen.queryByText("Protected admin data")).toBeNull();
    expect(protectedRequests).toBe(0);
  });

  it("6. cancels/removes account A private queries and prevents a late result from repopulating cache for account B", async () => {
    const queryClient = createAppQueryClient();
    const keyA = privateKeys("session-A").trips.detail("trip-private");
    const tripsKeyA = privateKeys("session-A").trips.adminList;
    queryClient.setQueryData(tripsKeyA, { trajets: [{ _id: "trip-A", departureSite: "Account A secret" }] });
    const store = createTestStore();
    const view = renderWithProviders(<PrivateTripsProbe scope="session-A" token="token-A" />, { store, queryClient });
    expect(await screen.findByText("Account A secret")).toBeTruthy();
    let signal;
    let resolveLate;
    const lateQuery = queryClient.fetchQuery({
      queryKey: keyA,
      queryFn: ({ signal: querySignal }) => {
        signal = querySignal;
        return new Promise((resolve) => { resolveLate = resolve; });
      },
    }).catch(() => undefined);
    await waitFor(() => expect(typeof resolveLate).toBe("function"));
    await clearPrivateQueries(queryClient, "session-A");
    expect(signal.aborted).toBe(true);
    expect(queryClient.getQueryData(keyA)).toBeUndefined();
    expect(queryClient.getQueryData(tripsKeyA)).toBeUndefined();
    resolveLate({ trajets: [{ departureSite: "Late account A result" }] });
    await lateQuery;
    expect(queryClient.getQueryData(privateKeys("session-A").trips.adminList)).toBeUndefined();

    server.use(http.get(`${API}/api/trajets`, ({ request }) => {
      expect(request.headers.get("authorization")).toBe("Bearer token-B");
      return HttpResponse.json({ success: true, trajets: [{ _id: "trip-B", departureSite: "Account B data" }] });
    }));
    const { rerender } = view;
    const nextScreen = <AppProviders store={store} queryClient={queryClient}><MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><PrivateTripsProbe scope="session-B" token="token-B" /></MemoryRouter></AppProviders>;
    rerender(nextScreen);
    await screen.findByText("Account B data");
    expect(screen.queryByText(/Account A secret|Late account A result/)).toBeNull();
    expect(queryClient.getQueryData(privateKeys("session-B").trips.adminList).trajets[0].departureSite).toBe("Account B data");
  });

  it("7. refreshes records and the affected resource check after maintenance create without invalidating analytics", async () => {
    setActiveSessionScope(adminSession.scope);
    let recordReads = 0;
    let checkReads = 0;
    let ecoReads = 0;
    server.use(
      http.get(`${API}/api/camions`, () => HttpResponse.json({ success: true, camions: [{ _id: "truck-7", registrationNumber: "TRK-007", currentMileage: 50000 }] })),
      http.get(`${API}/api/remorques`, () => HttpResponse.json({ success: true, remorques: [] })),
      http.get(`${API}/api/maintenances`, () => { recordReads += 1; return HttpResponse.json({ success: true, maintenances: [] }); }),
      http.get(`${API}/api/maintenance-rules`, () => HttpResponse.json({ success: true, rules: [] })),
      http.get(`${API}/api/maintenance-rules/check/CAMION/truck-7`, () => { checkReads += 1; return HttpResponse.json({ success: true, maintenanceRequired: false, alerts: [] }); }),
      http.post(`${API}/api/maintenances`, async ({ request }) => {
        const body = await request.json();
        return HttpResponse.json({ success: true, message: "Created", maintenance: { _id: "maintenance-9", ...body } }, { status: 201 });
      }),
      http.get(`${API}/api/v2/analytics/drivers/eco-performance`, () => { ecoReads += 1; return HttpResponse.json({ success: true, count: 0, data: [] }); }),
      http.get(`${API}/api/v2/analytics/tires/health-matrix`, () => HttpResponse.json({ success: true, count: 0, data: [] })),
      http.get(`${API}/api/v2/analytics/trips/financial-esg`, () => HttpResponse.json({ success: true, count: 0, data: [], financialMetricsAvailable: false })),
      http.get(`${API}/api/v2/analytics/fleet/utilization-trends`, () => HttpResponse.json({ success: true, count: 0, data: [] })),
    );
    const queryClient = createTestQueryClient();
    const ecoKey = privateKeys(adminSession.scope).analytics.eco;
    queryClient.setQueryData(ecoKey, { success: true, count: 0, data: [] });
    renderAdminRoutes({ route: "/admin/maintenance", queryClient });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /vérifier TRK-007/i }));
    await waitFor(() => expect(checkReads).toBe(1));
    await user.selectOptions(screen.getByLabelText("Véhicule"), "truck-7");
    await user.type(screen.getByLabelText("Type", { selector: "input" }), "Inspection");
    await user.type(screen.getByLabelText(/kilométrage à l’entretien/i), "50000");
    await user.type(screen.getByLabelText(/date d’entretien/i), "2026-06-10");
    await user.click(screen.getByRole("button", { name: /enregistrer l’entretien/i }));
    await screen.findByText(/maintenance est confirmée par le serveur/i);
    await waitFor(() => expect(recordReads).toBeGreaterThanOrEqual(2));
    await waitFor(() => expect(checkReads).toBeGreaterThanOrEqual(2));
    expect(ecoReads).toBe(0);
    expect(queryClient.getQueryState(ecoKey).isInvalidated).toBe(false);
  });

  it("8. isolates analytics failure and retries only the failed card", async () => {
    const counts = { eco: 0, tires: 0, financial: 0, utilization: 0 };
    server.use(
      http.get(`${API}/api/v2/analytics/drivers/eco-performance`, () => {
        counts.eco += 1;
        return counts.eco === 1 ? HttpResponse.json({ message: "Eco temporarily unavailable" }, { status: 400 }) : HttpResponse.json({ success: true, count: 1, data: [{ chauffeurId: "driver-4", firstName: "Sam", lastName: "Eco", totalDistance: 210, totalFuelConsumed: 31, completedTrips: 2, averageConsumptionLPer100Km: 14.76, ecoScore: 72 }], scoreFormula: "Backend provided" });
      }),
      http.get(`${API}/api/v2/analytics/tires/health-matrix`, () => { counts.tires += 1; return HttpResponse.json({ success: true, count: 1, data: [{ serialNumber: "T-12", measuredWearPercent: 34, wearAlert: false }], measurementNote: "Backend measured" }); }),
      http.get(`${API}/api/v2/analytics/trips/financial-esg`, () => { counts.financial += 1; return HttpResponse.json({ success: true, count: 1, data: [{ totalTrips: 4, totalDistance: 500, totalFuelConsumed: 70, co2TonnesEstimate: 0.19 }], financialMetricsAvailable: false, financialMetricsUnavailableReason: "Costs are not available" }); }),
      http.get(`${API}/api/v2/analytics/fleet/utilization-trends`, () => { counts.utilization += 1; return HttpResponse.json({ success: true, count: 1, data: [{ month: "2026-06", plannedMissionHours: 21, fleetCalendarHours: 720, scheduledUtilizationPercent: 2.92, maintenanceHours: null, maintenanceHoursAvailable: false }] }); }),
    );
    renderAdminRoutes();
    const ecoCard = within((await screen.findByRole("heading", { name: /éco-conduite des chauffeurs/i })).closest("section"));
    expect((await ecoCard.findByRole("alert")).textContent).toContain("Eco temporarily unavailable");
    expect(await screen.findByText("T-12")).toBeTruthy();
    expect(await screen.findByText("Costs are not available")).toBeTruthy();
    expect(await screen.findByText("21")).toBeTruthy();
    expect(counts).toEqual({ eco: 1, tires: 1, financial: 1, utilization: 1 });
    await userEvent.setup().click(ecoCard.getByRole("button", { name: /réessayer/i }));
    expect(await ecoCard.findByText("Sam")).toBeTruthy();
    expect(counts).toEqual({ eco: 2, tires: 1, financial: 1, utilization: 1 });
  });

  it("9. disables automatic 429 retry and honors Retry-After seconds and HTTP-date before manual retry", async () => {
    const requests = { count: 0 };
    server.use(http.get(`${API}/api/quota-check`, () => {
      requests.count += 1;
      return HttpResponse.json({ message: "Rate limited" }, { status: 429, headers: { "Retry-After": "2" } });
    }));
    const queryClient = createTestQueryClient();
    const { apiRequest } = await import("../api/api");
    const key = ["quota-test"];
    await queryClient.fetchQuery({ queryKey: key, queryFn: () => apiRequest("/api/quota-check") }).catch((error) => {
      expect(error.status).toBe(429);
      expect(error.retryAfter).toBe("2");
    });
    expect(requests.count).toBe(1);

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-10T12:00:00.000Z"));
    const secondsError = { status: 429, retryAfter: "2", failedAt: Date.now() };
    const seconds = renderWithProviders(<RetryAfterButton error={secondsError} onClick={vi.fn()}>Retry</RetryAfterButton>);
    await vi.advanceTimersByTimeAsync(1);
    const secondsButton = screen.getByRole("button", { name: /réessayer dans/i });
    expect(secondsButton.disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(2100);
    expect(screen.getByRole("button", { name: "Retry" }).disabled).toBe(false);
    seconds.unmount();

    const dateError = { status: 429, retryAfter: new Date(Date.now() + 3000).toUTCString(), failedAt: Date.now() };
    renderWithProviders(<RetryAfterButton error={dateError} onClick={vi.fn()}>Retry date</RetryAfterButton>);
    await vi.advanceTimersByTimeAsync(1);
    expect(screen.getByRole("button", { name: /réessayer dans/i }).disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(3100);
    expect(screen.getByRole("button", { name: "Retry date" }).disabled).toBe(false);
  });

  it("10. shares Redux table density between Analytics and Maintenance screens", async () => {
    server.use(
      http.get(`${API}/api/v2/analytics/drivers/eco-performance`, () => HttpResponse.json({ success: true, count: 0, data: [] })),
      http.get(`${API}/api/v2/analytics/tires/health-matrix`, () => HttpResponse.json({ success: true, count: 0, data: [] })),
      http.get(`${API}/api/v2/analytics/trips/financial-esg`, () => HttpResponse.json({ success: true, count: 0, data: [], financialMetricsAvailable: false })),
      http.get(`${API}/api/v2/analytics/fleet/utilization-trends`, () => HttpResponse.json({ success: true, count: 0, data: [] })),
      http.get(`${API}/api/camions`, () => HttpResponse.json({ success: true, camions: [] })),
      http.get(`${API}/api/remorques`, () => HttpResponse.json({ success: true, remorques: [] })),
      http.get(`${API}/api/maintenances`, () => HttpResponse.json({ success: true, maintenances: [{ _id: "m-1", type: "Inspection", status: "pending", description: "Check brakes", camionId: { _id: "truck-1", registrationNumber: "TRK-001" } }] })),
      http.get(`${API}/api/maintenance-rules`, () => HttpResponse.json({ success: true, rules: [] })),
    );
    const { store } = renderAdminRoutes();
    const user = userEvent.setup();
    const density = await screen.findByRole("combobox", { name: /densité des tableaux/i });
    await user.selectOptions(density, "compact");
    expect(store.getState().ui.tableDensity).toBe("compact");
    await user.click(screen.getByRole("link", { name: "Maintenance" }));
    expect(await screen.findByRole("heading", { name: /maintenance et règles/i })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: /densité des tableaux/i }).value).toBe("compact");
    const recordButton = await screen.findByRole("button", { name: /inspection.*bloquante/i });
    expect(recordButton.classList.contains("p-2")).toBe(true);
  });

  it("11. restores a valid session at startup using the refresh endpoint", async () => {
    window.sessionStorage.setItem("ftr.refreshToken", "refresh-valid");
    window.sessionStorage.setItem("ftr.user", JSON.stringify(driverSession.user));
    let received;
    server.use(http.post(`${API}/api/auth/refresh`, async ({ request }) => {
      received = await request.json();
      return HttpResponse.json({ success: true, accessToken: "restored-access" });
    }));
    renderWithProviders(<RoutedApp />, { route: "/" });
    expect(await screen.findByText(/driver dashboard/i)).toBeTruthy();
    expect(received).toEqual({ refreshToken: "refresh-valid" });
    expect(window.sessionStorage.getItem("ftr.refreshToken")).toBe("refresh-valid");
  });

  it("12. removes an invalid refresh token and redirects to Login", async () => {
    window.sessionStorage.setItem("ftr.refreshToken", "refresh-invalid");
    window.sessionStorage.setItem("ftr.user", JSON.stringify(driverSession.user));
    server.use(http.post(`${API}/api/auth/refresh`, () => HttpResponse.json({ message: "Invalid token" }, { status: 401 })));
    renderWithProviders(<RoutedApp />, { route: "/chauffeur" });
    expect(await screen.findByRole("heading", { name: /welcome back/i })).toBeTruthy();
    expect(window.sessionStorage.getItem("ftr.refreshToken")).toBeNull();
  });

  it("13. keeps a protected route pending until session restoration completes", async () => {
    window.sessionStorage.setItem("ftr.refreshToken", "refresh-pending");
    window.sessionStorage.setItem("ftr.user", JSON.stringify(driverSession.user));
    let finishRefresh;
    server.use(http.post(`${API}/api/auth/refresh`, () => new Promise((resolve) => { finishRefresh = () => resolve(HttpResponse.json({ success: true, accessToken: "restored-access" })); })));
    renderWithProviders(<RoutedApp />, { route: "/chauffeur" });
    expect((await screen.findByRole("status")).textContent).toMatch(/restoring session/i);
    expect(screen.queryByRole("heading", { name: /welcome back/i })).toBeNull();
    expect(screen.queryByText(/driver dashboard/i)).toBeNull();
    finishRefresh();
    expect(await screen.findByText(/driver dashboard/i)).toBeTruthy();
  });

  it("14. logout clears private query data and the stored refresh credential", async () => {
    window.sessionStorage.setItem("ftr.refreshToken", "refresh-valid");
    window.sessionStorage.setItem("ftr.user", JSON.stringify(driverSession.user));
    server.use(http.post(`${API}/api/auth/refresh`, () => HttpResponse.json({ success: true, accessToken: "restored-access" })));
    const queryClient = createTestQueryClient();
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue("logout-scope");
    const key = privateKeys("driver-1:logout-scope").trips.adminList;
    queryClient.setQueryData(key, { private: "secret" });
    renderWithProviders(<RoutedApp />, { route: "/chauffeur", queryClient });
    await screen.findByText(/driver dashboard/i);
    await userEvent.setup().click(screen.getByRole("button", { name: /sign out/i }));
    expect(await screen.findByRole("heading", { name: /welcome back/i })).toBeTruthy();
    await waitFor(() => expect(queryClient.getQueryData(key)).toBeUndefined());
    expect(window.sessionStorage.getItem("ftr.refreshToken")).toBeNull();
  });
});
