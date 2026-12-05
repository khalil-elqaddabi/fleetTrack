# FleetTrackPRO — React frontend (Sprint 3)

React/Vite interface for the FleetTrackPRO Express API. The signed-in session remains in React memory. The access token expires after 15 minutes and refresh token after 30 days; the UI does not persist or automatically refresh them, so a 401 returns the user to sign-in. React Router v6 handles page URLs. Trip, tire, maintenance, and analytics reads use TanStack Query. Existing Users, Trucks, Trailers, and some dashboard reads retain their service/effect flows.

## Sprint 3 J2 architecture

`src/main.jsx` creates one Redux store and one TanStack Query client outside React rendering, then mounts `AppProviders` around `App`, which declares the `BrowserRouter` routes. `src/app/store.js` exposes `createAppStore` with the UI reducer under `ui`; `src/app/queryClient.js` exposes `createAppQueryClient` with bounded retries for transient reads and no mutation retries. `AppProviders` accepts injected instances so each integration test can construct an isolated provider tree. Vitest, React Testing Library, `user-event`, MSW, and jsdom are installed as development dependencies.

The existing `src/api/api.js` is the shared HTTP client equivalent of the brief's `src/shared/api/client.js`. Domain HTTP calls, query options, and views live under `src/features/{trips,tires,maintenance,analytics}`. The client forwards `AbortSignal`, does not retry itself, and exposes `status`, `message`, `data`, `fieldErrors`, `retryAfter`, and `requestId` on HTTP errors; aborts remain aborts and network failures have a normalized shape. The backend currently returns `{ success: false, message }` for errors and does not return structured field errors or request IDs.

Frontend routes include `/chauffeur/trajets/:id`, `/admin/trajets/:id`, `/admin/camions/:id/pneus`, `/admin/maintenance`, `/admin/rapports`, and `/admin/analytics`. Tires and maintenance use supported v1 operations. Reports remain unavailable because the inspected backend branch has no report aggregation route. Analytics requests use the four documented v2 routes; only financial/ESG accepts `startDate` and `endDate`.

## Run locally

Requirements: Node.js and npm. Start MongoDB and the backend first (see `../GFTR/README.md`), then:

```bash
cd ftr_frontend
npm install
cp -n .env.example .env
npm run dev
```

Vite runs at `http://localhost:5173`. Set `VITE_API_URL` in `.env` to the backend origin (default `http://localhost:5000`). Do not put backend secrets, passwords, or tokens in this file.

Build and lint:

```bash
npm run build
npm run lint
```

## Backend contract used

Base URL: `http://localhost:5000` by default. The backend CORS configuration allows `http://localhost:5173`. Requests use JSON and protected calls send `Authorization: Bearer <accessToken>`.

## Sprint 3 Part 3: J1–J5 audit, contracts, and completion status

### Source of truth and verification level

The frontend was compared with the official `Briefs_React_final_part.pdf` and backend repository branch `feature/backend-v2-integration`. The backend source, route Swagger comments, controllers, services, models, and README were inspected read-only. No live API call was completed in this environment, so every contract below is **source-inspected, not live-verified**. The legacy `/api/...` prefix is mounted as API v1; `/api/v1/...` is also mounted. V2 paths are mounted under `/api/v2/...`. Backend responses add `X-API-Version: 1.0.0` or `2.0.0`; protected JSON requests use a bearer access token.

| Operation | Access and request | Response | Errors/headers and frontend integration |
|---|---|---|---|
| Mission report `PUT /api/trajets/:id/mileage-fuel` (also `/api/v1/trajets/:id/mileage-fuel`) | Chauffeur JWT; backend verifies trip ownership. JSON `{ "departureMileage": 12500, "arrivalMileage": 12820, "fuelConsumed": 96, "remarks": "Optional note" }`; `remarks` is optional. | `{ success, message, trajet }`; `trajet` includes the saved mileage, fuel, remarks, and backend-calculated totals/consumption. | Swagger lists 400/401/403/404/409. Current error handler returns `{ success:false, message }`, not field errors. Frontend maps `startKm/endKm/fuelLitres/note` to the supported fields. Cost is not supported by the model/API. Source-inspected only. |
| Mission order v2 `GET /api/v2/trips/:id/mission-order-url` | Admin or assigned Chauffeur JWT; no query/body. Backend verifies role and assignment. | `{ success:true, url:"[redacted]", expiresIn:900 }`; signed URL lifetime is 15 minutes. | 403, 404, 409 for missing assignment, 502 for storage failure; `X-API-Version: 2.0.0`. Frontend requests on click and opens a short-lived browser window. URL is not placed in Redux, Query cache, or browser storage. Source-inspected only. |
| Mission order v1 `GET /api/trajets/:id/pdf` | Admin or assigned Chauffeur JWT; no query/body. Backend checks ownership for Chauffeurs. | `application/pdf` stream with `Content-Disposition: attachment; filename="ordre-mission-<id>.pdf"`. | 401/403/404/409 from PDF service; `X-API-Version: 1.0.0`. Available as backend compatibility route; frontend prefers v2 signed URL. Source-inspected only. |
| Tires `GET /api/pneus` | Authenticated user; frontend route is Admin-only. No query. | `{ success, pneus:[{ _id, serialNumber, position, status, installationMileage, currentMileage, wearThreshold, camionId, ... }] }`; `camionId` is populated. | 401. Frontend filters the real list by selected truck because the API has no truck-specific list route. Source-inspected only. |
| Tire create/update/delete `POST /api/pneus`, `PUT /api/pneus/:id`, `DELETE /api/pneus/:id` | Admin JWT. Create body uses `serialNumber`, `position`, `status`, optional/defaulted `installationMileage`, `currentMileage`, `camionId`, and required `wearThreshold`. Update accepts model fields. Delete has no body. | Create/update return `{ success, message, pneu }`; delete returns `{ success, message }`. | 400/401/403/404; duplicate serial number returns 409 via common error handler. Delete is permanent; no archive or atomic replacement endpoint exists. Source-inspected only. |
| Tire mileage `PUT /api/pneus/:id/mileage` | Admin JWT; JSON `{ "currentMileage": 42000 }`. | `{ success, message, pneu, pneuMileage, wearThreshold, wearAlert }`; backend changes status to `worn` when threshold is reached. | 400/401/403/404. Frontend invalidates the selected truck's tires, its truck detail, and tire-health analytics. Source-inspected only. |
| Maintenance records `GET/POST /api/maintenances`, `GET/PUT/DELETE /api/maintenances/:id` | Admin JWT. Create body uses exactly one of `camionId` or `remorqueId`, required `type`, `mileageAtMaintenance`, `maintenanceDate`, and optional `status`, `description`, `nextMaintenanceDate`. Update accepts the record fields; delete has no body. | List `{ success, maintenances:[...] }`; detail `{ success, maintenance }`; create/update `{ success, message, maintenance }`; delete `{ success, message }`. Populated vehicle references are returned. | 400/401/403/404. `pending` and `in_progress` records block assignments in backend trip validation; `completed` records do not. Source-inspected only. |
| Maintenance rules `GET/POST /api/maintenance-rules`, `GET/PUT/DELETE /api/maintenance-rules/:id` | Admin JWT. Body fields: `resourceType` (`CAMION`/`REMORQUE`), `maintenanceType`, `intervalKm`, `isActive`. | List `{ success, rules:[...] }`; detail/write `{ success, rule }` with message on writes; delete `{ success, message }`. | 400/401/403/404. Source-inspected only. |
| Rule check `GET /api/maintenance-rules/check/:resourceType/:resourceId` | Admin JWT; current service expects uppercase `CAMION` or `REMORQUE`. | `{ success, maintenanceRequired, alerts:[{ ruleId, maintenanceType, currentMileage, intervalKm, maintenanceRequired }] }`. | 400/401/403/404. The backend does not return alert severity; the frontend does not invent one. Source-inspected only. |
| Eco analytics `GET /api/v2/analytics/drivers/eco-performance` | Admin JWT; no filters. | `{ success, count, data:[{ chauffeurId, firstName, lastName, totalDistance, totalFuelConsumed, completedTrips, averageConsumptionLPer100Km, ecoScore }], scoreFormula, scoreAssumptions }`. | 401/403/500; `X-API-Version: 2.0.0`. Source-inspected only. |
| Tire health `GET /api/v2/analytics/tires/health-matrix` | Admin JWT; no filters. | `{ success, count, data:[{ serialNumber, position, status, camionId, installationMileage, currentMileage, wearThreshold, measuredMileageSinceInstallation, measuredWearPercent, wearAlert }], measurementNote }`. No lifetime projection is returned. | 401/403; `X-API-Version: 2.0.0`. Source-inspected only. |
| Financial/ESG analytics `GET /api/v2/analytics/trips/financial-esg` | Admin JWT; optional `startDate` and `endDate` in `YYYY-MM-DD`. | `{ success, count, data:[{ totalTrips, totalDistance, totalFuelConsumed, co2TonnesEstimate }], financialMetricsAvailable:false, financialMetricsUnavailableReason, emissionsNote }`. | 400 for invalid date/range, 401/403; `X-API-Version: 2.0.0`. Costs and profitability are unavailable because backend schemas have no cost/revenue fields. Source-inspected only. |
| Fleet utilization `GET /api/v2/analytics/fleet/utilization-trends` | Admin JWT; no filters. | `{ success, count, data:[{ month, fleetSize, completedTrips, plannedMissionHours, fleetCalendarHours, scheduledUtilizationPercent, maintenanceHours:null, maintenanceHoursAvailable:false, maintenanceHoursUnavailableReason }], metricNote }`. | 401/403; `X-API-Version: 2.0.0`. Source-inspected only. |

The backend error handler emits `{ success:false, message }`. It does not currently emit request IDs, field-error structures, `Retry-After`, or rate-limit 429 responses. The CORS configuration allows the frontend origin but does not expose response headers such as `Retry-After` or request IDs to browser JavaScript. The frontend can display these headers if a deployment exposes them, but actual cross-origin access needs backend CORS `exposedHeaders` configuration. The backend repository was not modified.

### State and cache ownership

- **Redux:** `ui.tableDensity` (`comfortable` or `compact`) and the existing navigation preference only. `selectTableDensity` is read in the Admin header, Maintenance, Analytics, and Tires views.
- **TanStack Query:** trip list/detail, tires, maintenance records/rules/checks, and the four independent analytics responses. Private keys start with `['private', scope, ...]`. Scope combines the account ID with a per-login random session identifier; tokens are never query keys.
- **Local form state:** mission report reducer draft, maintenance/rule form values, tire edit forms, local maintenance search and view selection.
- **Session/authentication:** React memory only. Logout hides private routes, cancels and removes the old scope's queries, then sends the user to sign-in. Mutations and signed URL responses check the active session scope before applying results/opening a document.

### J1–J5 completion checklist

- **J1 audit and contract:** existing login, role guards, Admin/Driver layouts, Users, Trucks, Trailers, and Part 2 trip routes were retained. This README records source-inspected contracts; live compatibility remains unverified.
- **J2 architecture:** Redux UI slice, stable injectable providers, private query-key factory, bounded retries, signal-forwarding client, and account-scoped cache cleanup are implemented. Trip list/detail reads and J2 domain reads use Query. Legacy Users/Trucks/Trailers reads remain unchanged.
- **J3 mission report:** Chauffeur trip detail is connected to the source-confirmed v1 mileage/fuel endpoint. Frontend names map to backend names; numeric/order validation, focus, reducer state, pending/error/success display, and targeted invalidation are implemented. No cost input is offered.
- **J4 mission order:** Admin and Chauffeur details request the source-confirmed v2 signed link only on click; user can explicitly request a fresh link. V1 direct PDF remains documented separately. No real PDF was opened in this environment.
- **J5 tires and maintenance:** supported tire CRUD/mileage operations and maintenance record/rule CRUD/check operations are connected. No tire archive/atomic replacement or report aggregate is fabricated. Backend alert severity and treatment are absent; statuses and blocking behavior are shown only where the backend contract provides them. Profiler comparison and live mutation are not measured here.

### Manual smoke plan

1. Sign in as Admin; open Users, Trucks, Trailers, trip list/create/detail, Maintenance, Analytics, and one truck's Tires route directly and through navigation.
2. Change table density, visit Maintenance then Analytics, and confirm compact/comfortable rows persist.
3. Create or update a test maintenance record/rule and tire, then confirm the server-returned values after the page reloads its query.
4. Request a mission order from Admin trip detail; verify the browser opens the PDF. Do not copy the signed URL into notes or screenshots.
5. Sign in as an assigned Chauffeur; open an assigned trip directly, submit valid mileage/fuel, confirm returned fields, then request the mission order.
6. Try another Chauffeur's trip; verify backend refusal and no private detail is displayed. Confirm logout returns to `/login`.

### Automated and live verification

`npm run test:integration` runs Vitest tests in jsdom with MSW API handlers. The ten tests listed in the J6–J9 section pass. They verify frontend behavior against mocked responses only; they do not establish live API or storage compatibility. `npm run lint`, `npm run build`, and `git diff --check` also pass.

No live backend/API acceptance was performed. The five J9 checks remain not executed because no authorized test account/session and reachable, designated test API have been evidenced. The contract table above is source-inspected only. See the J9 acceptance table below for the outstanding checks.

### Sprint 3 Part 3: J6–J8

- **J6 reports:** `/admin/rapports` remains visibly unavailable. The inspected `feature/backend-v2-integration` source has no v1 aggregation endpoint, so the UI does not derive report metrics from individual trips. `/admin/analytics` uses the Admin-only v2 eco performance and tire health routes listed above. Eco results show the API's distance, fuel, completed trip count, consumption, score, and score notes. Tire results show returned mileage, wear and alert fields; no projected life is calculated.
- **J7 analytics:** the financial ESG view sends only its optional `startDate` and `endDate` filters. It labels `co2TonnesEstimate` as estimated, shows unavailable values as unavailable, and displays the backend's unavailable-financial-metrics reason. Utilization shows `scheduledUtilizationPercent` and scheduled/planned hours as scheduled metrics; it does not call them actual driving time. All four cards have separate query keys, so their requests, status and retries are independent.
- **J8 quota:** HTTP errors retain `Retry-After`. Analytics, tire-list, and maintenance-list retry buttons observe a returned 429 delay (delta seconds or HTTP date) and disable retry until that time. No delay is guessed when the header is absent or unreadable; Query retries are disabled for 429 and mutations do not automatically retry. Backend source inspection found no configured rate-limit middleware/429 response and no CORS `exposedHeaders` for `Retry-After`, so a browser may not receive that header cross-origin until the backend exposes it.
- **Cache and session isolation:** private query keys contain the account plus a per-login random scope, never a token. Reads pass TanStack Query's `AbortSignal` into `fetch`. Logout clears the active scope before canceling and removing its private queries; mutation handlers check the active scope before applying a response. Public queries are not matched by private cache cleanup. The integration suite tests cancellation/removal and prevents a late account A result from populating the cache after switching to account B; this is MSW/test-client evidence, not live account acceptance.
- **Accessibility:** analytical and table headers use semantic table markup, data loads announce status, error states use alerts, controls have labels, and global `:focus-visible` outlines are enabled. Retry buttons are explicitly `type="button"`; tire table actions have explicit button types and mileage inputs have descriptive labels. Existing maintenance and mission-report form labels and field-error associations remain in place.
- **Integration scenarios:** all ten Sprint 3 frontend scenarios pass with MSW: (1) invalid mission report is rejected client-side, focuses the first invalid field, and sends no PUT; (2) accepted report sends the supported payload, displays server-confirmed data, and refreshes trip detail; (3) rejected report displays the server error and preserves the draft; (4) Mission Order request can be retried and uses the fresh returned URL without caching it; (5) a Chauffeur is denied the Admin route before protected content/request; (6) account switching cancels/removes account A private queries and blocks a late result from repopulating cache for account B; (7) maintenance create refreshes records and the affected resource check without invalidating analytics; (8) an analytics card can fail and retry independently of the other three; (9) 429 errors do not auto-retry and Retry-After seconds and HTTP-date delays gate manual retry; (10) Redux table density remains shared between Analytics and Maintenance. These are mocked frontend integration tests, not live API acceptance.
- **Verification:** `npm run test:integration` passes 10/10; `npm run lint`, `npm run build`, and `git diff --check` pass. These checks do not demonstrate live API compatibility. The five J9 API checks below remain unexecuted; React Profiler performance measurements remain not executed.

## J9 final acceptance and defense

### Setup and commands

The frontend requires Node.js/npm and uses `.env.example` with `VITE_API_URL=http://localhost:5000` as the only frontend environment variable. Copy it to `.env`, changing only the API origin when needed; never put credentials or tokens there. From `ftr_frontend/`, run `npm install`, then `npm run dev` (Vite at `http://localhost:5173`). From `GFTR/`, follow its README to configure MongoDB and, for mission-order links, S3-compatible storage; install backend dependencies and run `npm start` (or `npm run dev`). Backend `.env` requires `PORT`, `MONGO_URI`, JWT secrets, and S3 settings as shown in `GFTR/README.md`. Use a dedicated test database, test users, trips and bucket. Do not use production or private user data for the defense.

Available frontend commands are `npm run dev`, `npm run lint`, `npm run build`, and `npm run test:integration`. Integration tests use Vitest, jsdom, React Testing Library, `user-event`, and MSW; handlers return fixtures and prevent real API access. Backend Jest tests are a separate suite and do not constitute frontend acceptance.

Verified command results: `npm run test:integration` exited 0 (1 test file, 10 tests passed); `npm run lint` exited 0; `npm run build` exited 0; `git diff --check` exited 0. These results cover the current frontend checkout and do not count as live API evidence.

### Real API acceptance record

The API table above records source-inspected contracts only. No authorized test account/session and reachable designated test API are evidenced for this J9 run. All five acceptance checks below are **NOT EXECUTED / BLOCKED**, not passed. When prerequisites are available, use dedicated test accounts and browser DevTools Network. Record status and response shape without copying credentials, authorization headers, signed URLs, or personal data into notes. Do not use production data. No bearer-token `curl` command is included because credentials must remain private.

| Check | Role | Action | HTTP status | Visible result | Evidence type |
|---|---|---|---|---|---|
| Check | Role/action | Evidence needed | Status |
|---|---|---|---|
| Accepted mission report | Assigned Chauffeur submits valid report; `PUT /api/trajets/:id/mileage-fuel` | Actual response and refreshed server-confirmed trip | **NOT EXECUTED / BLOCKED** — no authorized test session/API evidence |
| Access denied | Chauffeur opens an unassigned trip or other unauthorized resource | Actual denial response and confirmation protected details are absent | **NOT EXECUTED / BLOCKED** — no authorized test session/API evidence |
| Mission Order PDF | Admin or assigned Chauffeur requests `GET /api/v2/trips/:id/mission-order-url` and opens the returned document | Actual URL response/expiry and successful PDF open; do not retain URL | **NOT EXECUTED / BLOCKED** — no authorized test session or configured live storage evidence |
| Maintenance mutation | Admin creates/updates a supported record using `POST` or `PUT /api/maintenances[/:id]` | Actual mutation response and refreshed record | **NOT EXECUTED / BLOCKED** — no authorized test session/API evidence |
| Analytics reads | Admin opens Analytics and loads all four v2 endpoints | Actual status/response for each endpoint and matching visible fields | **NOT EXECUTED / BLOCKED** — no authorized test session/API evidence |

For the report, record actual response values only in an approved, anonymized test record and confirm the list/detail refresh. For denial, inspect the actual status and confirm the trip detail is not rendered. For the mission order, verify the link response includes `expiresIn` without retaining the URL, then verify browser document content type is PDF. For maintenance, use only supported record/rule operations (no fabricated archive, replacement, severity, or treatment). For analytics, record each endpoint status separately and compare visible fields to its response. A source code contract, development-server render, build, or simulated test is not a real API result.

Known response headers from source inspection: API middleware sets `X-API-Version`; browser readability is not established because backend CORS does not configure `exposedHeaders`. `Retry-After` is likewise neither generated by the backend error/rate-limit configuration nor exposed by CORS. The frontend reads it if a deployment actually returns and exposes it. Do not infer quota values or reset times. The server error body is `{ success:false, message }`; no structured field errors or request ID are currently returned.

### Advanced hooks and state review

- **`useReducer` — mission report:** the form initializes its `values` from the server trip fields and an empty `errors` map. `FIELD_CHANGED` updates one field and clears its error; `VALIDATION_FAILED` and `SERVER_FIELD_ERRORS` set field errors; `RESET_FROM_SERVER` replaces values with the server-confirmed report and clears errors. Pending state comes from the parent mutation and disables submission; component state separately shows general error and success status. The reducer is pure. This grouped state/action model suits coordinated field and validation transitions; a success/failure state is not hidden in Redux.
- **`useRef` — first invalid field:** a ref map points to the four inputs. On invalid submit, `missionReportFields` finds the first invalid field in DOM order and focuses it. No network request is sent on client-side validation failure. Updating the ref map does not trigger rendering. Keyboard users can see the focused field because the app has global `:focus-visible` styling. This is source-reviewed; no browser keyboard acceptance was run.
- **`useMemo` — maintenance:** `visibleRecords` filters the loaded records by local search and URL `severity`, with all three values in its dependency list. `maintenanceRows` maps those visible records for `AlertList`; its only dependency is `visibleRecords`. It avoids rebuilding the child list during unrelated local UI changes, but no timing benefit has been measured and the arrays may be small. `records` itself is a trivial fallback expression wrapped in `useMemo`; it is not a meaningful performance optimization. The trip detail's `people` memo is also a small projection, not evidence of a speedup.
- **`useCallback` — maintenance selection:** `selectAlert` depends on no changing values and calls the stable state setter, so its identity remains stable. `AlertList` is wrapped in `memo`; its alert array is memoized and the stable callback lets it skip rerendering when unrelated help UI changes. Changes to selected ID or table density intentionally change props and rerender the list. No Profiler baseline or render-time comparison was captured.
- **State ownership:** Redux Toolkit stores shared UI preferences (table density and compact navigation). TanStack Query owns private server reads, mutation results, loading/error state, cancellation and targeted invalidation. Local React state owns drafts, search, date filters, selections, notices and pending UI. Refs own DOM focus/active-element references. Access tokens stay in the in-memory React session, not Redux or query keys. Signed order URLs are returned to the click handler and navigated directly; they are not put into Redux, Query cache or browser storage.

### Performance measurement procedure

No React Profiler component or recorded Profiler session is in the source, and no performance result is claimed. To collect reproducible evidence, use React DevTools Profiler in a development run. Open Maintenance, start a profiling recording, change only the help-panel state, and record commits/renders for `MaintenancePage` and `AlertList`; then select an alert and record the expected list update. For a valid before/after comparison, use the same data fixture, browser, build mode and interaction sequence, change only one memoization at a time (`visibleRecords`/`maintenanceRows`, then `selectAlert`/`memo(AlertList)`), and save the profiler exports with no private production data. Report observed commits/durations and environment. Until that baseline is collected, the optimization rationale above is structural, not a measured improvement.

### Defense demonstration guide

Each listed UI action is **not yet demonstrated against a live API** in this environment. The predicted screen behavior below is based on code and is not a test result. Label any local/mock rehearsal as simulation.

**Chauffeur**

1. Sign in using the dedicated Chauffeur test account; navigate to **Mes trajets** and open an assigned trip. The trip list/detail should show the API response (real API evidence only after Network confirmation).
2. Show existing mileage/fuel values and status. Submit an arrival mileage less than or equal to departure; the field error should appear, focus should move to arrival, and no report request should appear in Network. This client validation behavior is source-reviewed, not browser-verified here.
3. Enter valid departure/arrival mileage, fuel, and optional remark; submit. Expect the `PUT /api/trajets/:id/mileage-fuel` result, confirmed values and refreshed trip. Mark it real only after observing the non-mocked response.
4. Select **Télécharger l’ordre de mission**. Expect a click-time v2 URL request and PDF navigation; if it fails, use **Redemander le lien**. Never show the signed URL in the recording. This flow has not been exercised against storage here.
5. Open a trip not assigned to this account only in the dedicated test environment; expect backend denial and no protected trip data. Do not change guards or use another person's trip data.

**Admin**

1. Sign in with the dedicated Admin account and show dashboard, Users, Trucks, Trailers and Trips through normal navigation. Treat each as live only after confirming its Network response.
2. Open a truck's Tires route and Maintenance. Perform one supported maintenance record create/update with test data; confirm returned data and refreshed list. Do not demonstrate unsupported operations as available.
3. Open Analytics and show the four cards loading independently. If one fails, use only that card's retry and show the other responses remain available. Confirm each displayed field against the corresponding live response.
4. Open Reports; explain that it is contract-pending because the backend has no aggregate route. Show the shared table-density control in Maintenance and Analytics.
5. Show account isolation/access denial only with dedicated test accounts and test records. Without those accounts, explain the implementation from source rather than showing fabricated evidence.

For every step, distinguish a browser/API observation (real), a test handler response (MSW simulation), and an unexecuted expectation. The current MSW scenarios listed above are not live acceptance. Do not use production credentials or personal data in screenshots or defense material.

### Defense Q&A

- **Why Redux Toolkit?** It centralizes UI preferences shared across layouts/routes, while keeping server responses out of global UI state.
- **Why TanStack Query?** It manages server reads, independent loading/error states, cancellation, scoped caching, mutation and targeted invalidation.
- **Why separate server and UI state?** Server data is refreshed and invalidated according to API mutations; preferences and temporary UI interaction have different lifecycles.
- **Why `useReducer` for the report?** Field edits, client/server field errors and resetting to confirmed server values are related transitions over one form draft.
- **Why `useRef` for focus?** It focuses the first invalid DOM input without introducing render state for DOM nodes.
- **Why `useMemo`/`useCallback`?** They keep derived maintenance rows and a selection callback stable so memoized `AlertList` can avoid unrelated updates. A performance gain has not been measured.
- **How are private queries isolated?** Keys begin with `['private', scope, ...]`; scope identifies account and login session, never a token.
- **What happens on logout?** Active scope is cleared, private queries are canceled/removed, session UI is removed and navigation returns to login. Query functions receive abort signals; mutation results check active scope.
- **How are 429/Retry-After handled?** Queries do not automatically retry 429 and mutations do not retry. If a returned header is readable, retry controls wait for its seconds/date deadline. Backend currently supplies no quota contract and CORS does not expose that header.
- **Why are Reports v1 unavailable?** The inspected backend branch contains no supported aggregate endpoint; frontend aggregation would fabricate business data.
- **MSW versus real acceptance?** MSW intercepts requests for repeatable frontend tests; it proves UI behavior against a fixture only. Real acceptance needs a reachable backend, authorized test account and an observed actual HTTP response.
- **Known backend limitations?** No reports aggregate, no costs/revenue/profit data, no utilization maintenance hours, no tire-life projection, no rate-limit/429 contract, no exposed `Retry-After`/request ID headers, and no structured field-error payload. Signed order storage requires configured S3-compatible service.

| Method | Route | Frontend use | Response fields |
|---|---|---|---|
| POST | `/api/auth/login` | Sign in with `{ email, password }` | `{ user: { id, firstName, lastName, email, role, isActive }, accessToken, refreshToken }` |
| POST | `/api/auth/register` | Public Chauffeur registration `{ firstName, lastName, email, password }` | Same session fields as login |
| POST | `/api/auth/refresh` | API refresh contract `{ refreshToken }` | `{ accessToken }`; available but not automatically called by this UI |
| GET | `/api/users` | Admin user list | `{ users: [{ _id, firstName, lastName, email, role, isActive }] }` |
| POST | `/api/users/chauffeurs` | Admin creates a Chauffeur | `{ user }`; payload has `firstName`, `lastName`, `email`, `password` |
| PATCH | `/api/users/:id/status` | Admin suspends/reactivates a Chauffeur | `{ user }`; payload `{ isActive: boolean }` |
| GET | `/api/users/chauffeurs/count` | Dashboard count of all registered Chauffeurs, including suspended accounts | `{ count }` |
| GET | `/api/camions` | Admin truck list | `{ camions: [...] }` |
| GET | `/api/camions/count` | Dashboard count of non-archived trucks | `{ count }` |
| POST | `/api/camions` | Admin creates a truck | `{ camion }`; `registrationNumber`, `brand`, `model`, `status`, `currentMileage` |
| PUT | `/api/camions/:id` | Admin updates truck | `{ camion }` |
| DELETE | `/api/camions/:id` | Admin permanently deletes truck | Success message |
| GET | `/api/trajets` | Admin dashboard active-trip count | `{ trajets: [...] }` |
| GET | `/api/maintenances` | Admin dashboard open-maintenance count | `{ maintenances: [...] }` |
| GET | `/api/trajets/mes-trajets` | Chauffeur's own trip list | `{ trajets: [...] }` |
| GET | `/api/remorques` | Admin remorque list | `{ remorques: [...] }` |
| GET | `/api/remorques/:id` | Remorque detail | `{ remorque: ... }` |
| POST | `/api/remorques` | Create remorque | `{ remorque }`; required `registrationNumber`, `type` |
| PUT | `/api/remorques/:id` | Edit/archive remorque | `{ remorque }`; archive uses `{ isArchived: true }` |
| GET | `/api/trajets/:id` | Trip detail (Chauffeur ownership checked) | `{ trajet: ... }` |
| POST | `/api/trajets` | Admin create trip and initial assignment | `{ trajet }`; see required fields below |
| PUT | `/api/trajets/:id` | Admin trip edit/reassignment | `{ trajet }`; status cannot be changed here |
| PATCH | `/api/trajets/:id/status` | Chauffeur status transition (Admin also accepted by service) | `{ trajet }`; `{ status }` |

### Error response behavior from backend code inspection

These formats are confirmed from the current handlers, not from a fresh live request.

| Status | Response / behavior |
|---|---|
| 400 | `{ success: false, message }` for validation and invalid request data |
| 401 | `{ success: false, message }` for missing, invalid, or expired credentials and inactive accounts |
| 403 | `{ success: false, message }` for authenticated users without the required role or ownership |
| 404 | `{ success: false, message }` for known resources that are not found; unknown paths have no custom JSON not-found handler |
| 409 | `{ success: false, message }` for duplicate keys and business conflicts |
| 429 | No rate-limit middleware or observed 429 behavior is configured in this project |

Identity and role come from the backend `user` response; the backend signs JWTs with the account ID and role. Protected requests send the access token in the `Authorization: Bearer` header. The access token lasts 15 minutes and the refresh token lasts 30 days. There is no server logout route; logout clears the in-memory frontend session and loaded data. Authentication returns 401 for missing/invalid/expired tokens or inactive users. Admin-only endpoints return 403 for other signed-in roles. The backend checks the current account status and role on protected requests. A 401 removes the frontend session; a 403 keeps it and displays an access error. No refresh attempt is made automatically. Password hashes are excluded from the user list.

The truck DELETE endpoint is a hard delete, not an archive. Truck status supports `available`, `maintenance`, and `active`. User write routes for Admin accounts are not provided; Admins are listed but cannot be created or edited in this interface. Public registration creates Chauffeur accounts only.

## Component structure

```text
main.jsx
└── AppProviders (Redux Provider + QueryClientProvider)
    └── App (BrowserRouter + route declarations)
        ├── RequireAuth / RequireRole
        ├── AdminLayout / DriverLayout (Outlet)
        ├── Existing login, dashboard, user, truck, trailer, and trip pages
        └── TanStack Query trip, tire, maintenance, and analytics feature pages
```

- `App` owns the in-memory authenticated session, declares URL routes, and retains existing service/effect flows for the earlier Users, Trucks, and dashboard screens. The URL, through React Router, selects the current page; there is no separate `activeView` navigation state.
- `RequireAuth` and `RequireRole` guard nested routes. `AdminLayout` and `DriverLayout` render navigation and an `Outlet` for the route-selected page.
- `main.jsx` creates the app Redux store and TanStack Query client once, outside rendering. `AppProviders` provides them and accepts injected instances for tests.
- Redux Toolkit owns shared UI preferences such as table density and compact navigation. TanStack Query owns trip, tire, maintenance, and analytics server reads, cache state, cancellation, mutations, and invalidation. Local component state owns form drafts, filters, selections, and notices; refs hold DOM elements for focus behavior.
- `src/api/api.js` centralizes fetch, base URL, bearer-token handling, abort signals, and normalized errors. Domain adapters, query options, and views are organized under `src/features/`.

## Manual test plan

The table below is a live/manual acceptance plan, not a report of completed live runs. Use a dedicated local test database and anonymized test accounts; never put credentials in screenshots or documentation. Sprint 3 mocked integration results are recorded separately above and do not convert these live checks into passes. The five required J9 checks remain NOT EXECUTED / BLOCKED in the J9 table.

| Scenario | Steps | Expected result | Result |
|---|---|---|---|
| Invalid login | Submit incorrect credentials | Error shown; no protected layout | Not verified |
| Admin login/dashboard | Sign in as Admin; open dashboard, Users and Trucks | Role layout and real API lists appear | Not executed in this acceptance audit |
| Chauffeur login | Sign in; open My trips | Only `/mes-trajets` results appear | Not verified |
| Chauffeur Admin-view attempt | Sign in as Chauffeur and try to navigate to Users or Trucks | Admin views are not rendered | Not verified |
| Admin endpoint protection | Call `GET /api/users` with Chauffeur token | Backend returns 403 | Not verified; direct test blocked by sandbox `listen EPERM` |
| Suspended login | Sign in with suspended account | Backend rejects login; no session | Not verified |
| Suspended access | Suspend an authenticated Chauffeur, then use old access token | Protected request returns 401 | Not verified |
| Create Chauffeur | Admin creates valid account and checks list/count | User appears with role/status; no password shown; Drivers count updates | Not executed in this acceptance audit |
| Chauffeur suspend/reactivate | Admin toggles account status | API confirms status; Drivers count continues to count all registered Chauffeurs | Not executed in this acceptance audit |
| Immediate statistics sync | Complete Truck or Chauffeur mutation | Corresponding dashboard count refreshes without browser reload | Not executed in this acceptance audit |
| Admin account display | Open an Admin account in the user list | Admin role is visible; no unsupported Admin writes are offered | Not verified |
| User/truck selection and detail | Select a row in each management list | Matching detail panel appears and updates after successful writes | Not verified; added during this audit |
| Truck filter | Filter by available, active, and maintenance | List shows only matching non-archived trucks | Not verified; added during this audit |
| User validation/conflict | Submit missing fields or duplicate email | Error shown; form values remain | Not verified |
| Truck rejected mutation | Cause a 400, 403, or 409 response | Error is shown; form values remain; no false success | Not verified |
| Truck create/edit | Admin creates and edits truck | API-confirmed truck appears in list; Total Trucks updates after create | Not executed in this acceptance audit |
| Truck detail synchronization | Select a truck, then edit it successfully | Detail panel shows the API-confirmed updated values | Not verified; detail panel added during this audit |
| Truck delete | Confirm delete action | API deletes truck; cancellation preserves it; Total Trucks updates after delete | Not executed in this acceptance audit |
| 401/403 UI behavior | Use expired token / restricted endpoint | 401 returns to login; 403 shows access denied and keeps session | Not verified |
| Empty state | Use empty collections | Clear empty-state message | Not verified |
| Keyboard/mobile | Tab through controls and use narrow viewport | Visible focus, labels, no page-level horizontal overflow | Not verified |
| Logout/reload | Sign out, then reload while signed in | Protected view removed; reload requires sign-in | Not verified |

Low-fidelity responsive mockups are included in [`docs/mockups/desktop.svg`](docs/mockups/desktop.svg) and [`docs/mockups/mobile.svg`](docs/mockups/mobile.svg). They are not substitutes for screenshots or live API evidence. Historical sandbox attempts to start headless Chrome and a backend listener failed with `EPERM`; no new browser/manual live verification is claimed here.

## Automated verification

Current automated verification for the frontend implementation is:

| Command | Result |
|---|---|
| `npm run test:integration` | Passed: 1 test file, 10 tests (MSW mocked frontend integration) |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

MSW tests do not verify live authentication, authorization, API compatibility, or browser object-storage behavior. See the J9 acceptance table for the live checks that remain unexecuted.

## Extension Part 01

### Frontend routes

| URL | Access | Page |
|---|---|---|
| `/login` | Public | Login and in-place registration form |
| `/` | All | Redirect to login or role home |
| `/admin` | Admin | Dashboard |
| `/admin/utilisateurs` | Admin | Existing user management |
| `/admin/camions` | Admin | Existing truck management |
| `/admin/remorques` | Admin | Remorque list |
| `/admin/remorques/nouveau` | Admin | Create remorque |
| `/admin/remorques/:id` | Admin | Remorque detail, edit and archive |
| `/admin/trajets` | Admin | Trip list |
| `/admin/trajets/nouveau` | Admin | Create and initially assign trip |
| `/admin/trajets/:id` | Admin | Trip detail and resource reassignment |
| `/chauffeur` | Chauffeur | Driver dashboard |
| `/chauffeur/trajets` | Chauffeur | Own trips |
| `/chauffeur/trajets/:id` | Chauffeur | Owned trip detail and allowed status advance |
| `/403` | Authenticated | Access denied |
| Any other URL | All | 404 |

`BrowserRouter` keeps the in-memory session. Protected routes return unauthenticated users to `/login` with the requested internal location in router state; successful login returns to that location only when it belongs to the confirmed role, otherwise it returns to that role's home. Tokens are sent only in the `Authorization` header. There is no server logout endpoint.

### Remorques contract

Remorque fields are `registrationNumber` and `type` (required on create), `status` (`available`, `maintenance`, or `active`; defaults to `available`), `currentMileage` (defaults to `0`), and `isArchived` (defaults to `false`). Admin list/detail/create/update use `/api/remorques` and `/api/remorques/:id`. Archive is implemented as `PUT` with `{ "isArchived": true }`; `DELETE` is permanent and is not used for archive. List/detail/create/edit/archive requests use real API data. A 404 detail is rendered as Introuvable.

### Trips contract and availability limitation

`POST /api/trajets` requires `chauffeurId`, `camionId`, `remorqueId`, `departureSite`, `arrivalSite`, `merchandise`, `plannedStartDate`, and `plannedEndDate`. `GET /api/trajets`, `GET /api/trajets/:id`, and `PUT /api/trajets/:id` provide Admin list, detail, and update/reassignment. Assignment is part of create/update; there is no separate assignment route. `GET /api/trajets/mes-trajets` derives the driver from the authenticated JWT. Chauffeur detail uses `GET /api/trajets/:id`; ownership is checked by the backend. `PATCH /api/trajets/:id/status` accepts `à faire`, `en cours`, `terminé`; Chauffeur transitions are forward only.

There is no standalone availability endpoint. The resource selectors load real Admin-visible Chauffeurs, trucks and remorques and filter out inactive Chauffeurs, archived resources and resources explicitly marked in maintenance. This is only a candidate list, not an availability assertion: overlap, maintenance-rule, worn-tire, and other backend rules are finally checked on create/update. A 409 displays the backend `message` and leaves entered form values intact. Error responses use `{ success: false, message }`; the shared backend handler does not return structured `details`.

### Extension component map

`App` route declarations → route guards → `AdminLayout` or `DriverLayout` (`Outlet`) → dashboard, existing Users/Camions pages, remorque pages, and trip pages. Existing remorque/trip adapters use `fleetService.js` and `apiRequest`; Sprint 3 feature modules under `src/features/` use domain API adapters and TanStack Query for their reads and mutation lifecycle. Lists/details using Query receive cancellation signals; legacy effect-based screens retain their existing abort/stale-response handling. Success is shown only after a positive API response.

### Extension verification

The manual checklist is in [`docs/extension-manual-test-plan.md`](docs/extension-manual-test-plan.md). Source inspection and MSW tests are not live runtime evidence. Resource availability conflicts, direct-route reloads, 403 ownership, role separation, and responsive browser behavior still require runtime/manual verification. The Vite development server supports SPA routes; a production static host must be configured to serve `index.html` for application paths.
