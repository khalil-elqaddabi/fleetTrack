# Extension Part 01 manual test plan

Record date, environment, anonymized account label, frontend URL, HTTP status/body, and visible result for each run. Do not record credentials or JWTs. Source code inspection does not count as a passed manual test.

| Scenario | Steps | Expected result | Result |
|---|---|---|---|
| Protected direct URL | Open `/admin/trajets` signed out | Redirect to `/login`; requested path retained in router state | Not run in this environment |
| Destination restoration | Sign in Admin after protected redirect | Return to requested Admin page | Not run in this environment |
| Role guard | Sign in Chauffeur, open `/admin/trajets` | `/403`; no Admin API request/data rendered | Not run in this environment |
| History | Navigate dashboard → remorques → detail, then browser back/forward | URL and page remain in sync | Not run in this environment |
| Unknown route | Open an unregistered path | 404 page with home link | Not run in this environment |
| Remorque list/detail | Admin opens `/admin/remorques`, then a detail link | Real API values; empty/loading/error behavior; missing ID says Introuvable | Not run in this environment |
| Remorque create/edit | Create then update using valid fields | API-confirmed state appears; invalid operation preserves values | Not run in this environment |
| Remorque archive | Confirm archive on an unarchived item | `PUT {isArchived:true}` confirmed; no hard delete | Not run in this environment |
| Trip list/detail | Admin opens list and detail; reload detail URL | Real trip and assigned resource values displayed | Not run in this environment |
| Trip create | Select real records and valid period; submit | POST response confirms created trip and assignments | Not run in this environment |
| Trip validation | Submit start date after/equal to end date | Client prevents request and retains values | Not run in this environment |
| Trip conflict | In a controlled environment, submit an overlapping or blocked assignment | HTTP 409 message shown; all form values remain; no success state | Not run in this environment |
| Trip update/reassignment | Change resources/dates in Admin detail | PUT response confirms updated assignment | Not run in this environment |
| Chauffeur trips/detail | Open `/chauffeur/trajets` and one detail | Only authenticated account's trips; real detail returned | Not run in this environment |
| Ownership denial | Directly request another Chauffeur's trip using test account | Backend returns 403; foreign trip data is not rendered | Not run in this environment |
| Status progress | Advance own trip through allowed steps | PATCH confirmation updates status; no backwards action offered | Not run in this environment |
| Expired session | Use expired access token on protected read | 401 returns to login; no protected page data shown | Not run in this environment |
| Browser and mobile | Tab through forms and use narrow viewport | Focus visible, labels present, no horizontal page overflow | Not run in this environment |
