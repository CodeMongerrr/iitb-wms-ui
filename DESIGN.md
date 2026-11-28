# Design

## Interpretation of the brief

- The floor is fixed at 25 locations. A1 is only a transfer point and never holds stock. The other 24 hold at most one pallet each.
- Load means the pallet is built at A1 and the shuttle moves it to a chosen free location. Both happen instantly, in one database transaction.
- Unload means the shuttle brings the pallet from its location back to A1 and it leaves stock at once. There is no separate step to clear A1.
- Pallet records are kept after unload. They are the audit trail and the source of the occupancy history.
- Each user has exactly one role. Admin can do everything, auditor is read only plus the dashboard, technician can load and unload.

## Architecture

```
React + TypeScript (Vite)  --HTTPS, JSON, Token auth-->  Django REST Framework  -->  SQLite (local) / Postgres (hosted)
       polls /api/warehouse/ every 2 s
```

- The UI is a single page app with `react-router-dom`. Charts use `recharts`. Styling is plain CSS with one set of colour tokens in `src/index.css`, no component library.
- Routes. `/` is the landing page, loaded as its own chunk so the console never downloads it. `/login` signs in. The console is under `/app` (`/app`, `/app/shuttle`, `/app/dashboard`, `/app/users`). Old paths such as `/dashboard` redirect. Hosted, the same build is also deployed to `app.iitb-wms.pages.dev`, and on that host `/` goes straight to the console (`src/site.ts`).
- Look. A dark console, because the floor colours carry the meaning and should be the only colour on screen. Green free, red occupied and blue A1 are used for nothing else. Figures, codes and pallet numbers use a monospace face so digits line up; text uses Public Sans.
- The API has two Django apps. `accounts` holds users, roles, login and user admin. `warehouse` holds pallets, operations, the shuttle, stock rules and the seed command.
- Business rules for stock live in `warehouse/services.py`, so views only translate HTTP to function calls.
- Hosting is on Cloudflare. The UI is a static build on Pages. The API is a Worker on D1, a TypeScript port of the Django API in the API repo's `cloudflare/` folder with the same routes, JSON and database constraints. The Playwright suite passes against both, which is how the port is checked.

## Data model

| Model | Key fields | Notes |
| --- | --- | --- |
| `User` | `username`, `role` (admin, auditor, technician), `is_active` | Custom user model. Removing access sets `is_active` to false |
| `Pallet` | `pallet_number`, `barcode`, `product_name`, `quantity`, `location`, `status` (stored, unloaded), `loaded_at`, `unloaded_at`, `loaded_by`, `unloaded_by` | One row per visit to the warehouse |
| `Operation` | `kind` (load, unload), `pallet`, `location`, `user`, `created_at` | Append only log of shuttle moves |
| `Shuttle` | `identifier`, `status`, `battery_percent`, `updated_at` | One row, `SH-01` |

Locations are not a table. They are the fixed list A1 to E5 in `warehouse/models.py`. A table would add joins and seed steps without adding any behaviour.

Database constraints back up the validation, so a race between two sessions cannot break the rules.

- One stored pallet per location (unique `location` where `status = stored`).
- Pallet number and barcode are unique among stored pallets. A pallet number can be reused after that pallet leaves, as physical pallets are.
- `quantity > 0`, `location <> 'A1'`, `battery_percent <= 100`.

## API

All routes except login and health need `Authorization: Token <key>`.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /health/` | anyone | Readiness check |
| `POST /api/auth/login/` | anyone | Returns a token and the user's role |
| `POST /api/auth/logout/` | logged in | Deletes the user's token |
| `GET /api/auth/me/` | logged in | Current user |
| `GET /api/warehouse/` | all roles | All 25 locations with any stored pallet, plus counts |
| `GET /api/pallets/?status=&q=` | all roles | Pallet records, newest first |
| `POST /api/pallets/load/` | technician, admin | Load a pallet |
| `POST /api/locations/<code>/unload/` | technician, admin | Unload a location |
| `GET /api/shuttle/` | all roles | Shuttle status |
| `GET /api/dashboard/` | auditor, admin | Counts, 7 day history, stock by product, recent moves, stored pallets |
| `GET, POST /api/users/` | admin | List and create users |
| `PATCH, DELETE /api/users/<id>/` | admin | Change role or active state, remove access |
| `POST /api/users/<id>/set-password/` | admin | Reset a password |

## Permissions

Roles are checked on the server by small permission classes in `accounts/permissions.py` (`IsAdmin`, `CanOperateStock`, `CanAudit`). The UI uses the same rules in `src/permissions.ts` only to hide buttons and pages. Tests call the API directly as an auditor and a technician to prove the server refuses.

Admin user management has extra limits.

- Admins create and edit auditor and technician accounts only. Admin accounts cannot be edited, demoted or removed through the API, so an admin cannot lock everyone out or escalate another account. Admin accounts come from `seed_demo` or `manage.py`.
- Removing access deactivates the account instead of deleting it, so pallet and operation history keeps its user. It also deletes the user's token, so they are signed out on their next request.
- Resetting a password also ends the user's sessions.
- Passwords need 12 or more characters and no whitespace, which matches the hosted demo rule.

## Workflows and failure handling

### Load

1. The serializer cleans input. Codes are trimmed and upper cased, so `p-1` and `P-1` are the same pallet.
2. It rejects A1, anything outside A2 to E5, an occupied location, a pallet number or barcode already in stock, a blank product and a quantity outside 1 to 100000. Errors come back per field and show under the matching input.
3. The pallet row and the load operation are written in one transaction.
4. If another session took the location between validation and insert, the database constraint fails and the API returns 409 with a message to refresh.

### Unload

1. Only A2 to E5 can be unloaded. A1 returns 400.
2. The pallet is marked unloaded with a conditional update (`WHERE status = stored`). If two sessions unload at once, only one update changes a row and the other gets 409 "already empty". This works the same on SQLite and Postgres.
3. The UI asks for confirmation first, because unload cannot be undone from the app.

### Other failures

- If the API is unreachable the UI says so and keeps polling. A banner says live updates are paused.
- A 401 from any request (for example after access is removed) clears the token and returns to login.
- Login is rate limited per IP (`LOGIN_THROTTLE_RATE`, default 30 per minute). Wrong password and deactivated account give the same message.

## Live updates

The map polls `GET /api/warehouse/` every 2 seconds while the tab is visible, and right after the user's own action. One request returns the whole floor, so a poll is cheap. When the tab becomes visible again it refreshes at once. Polling was chosen over WebSockets because it needs no extra infrastructure on free hosting and easily meets the 5 second target.

## Historical occupancy chart

- The chart shows the last 7 calendar days in India Standard Time, today included.
- Each day's value is the number of storage locations occupied at the end of that day (23:59:59 IST). Free is 24 minus occupied.
- Today's value uses the current time instead, so today's bar always equals the live map.
- Values are computed from pallet `loaded_at` and `unloaded_at`. A pallet counts for a day if it was loaded before the cutoff and not unloaded before it. A pallet loaded and unloaded on the same day does not count for that day.
- Because history is derived from the same rows as the map, history and current state cannot disagree, and every new load or unload is reflected in today's bar straight away.
- The sample history comes from `seed_demo`, which replays a fixed sequence of loads and unloads over the 8 days before seeding (fixed random seed, so it is reproducible). Current stock is the end state of that replay.

## Assumptions

- One shuttle, and operations finish instantly, so the shuttle is never busy during a request.
- Pallet number and barcode are letters, digits and hyphens. Barcode is 4 to 64 characters.
- Usernames cannot be changed after creation.
- Times are stored in UTC and displayed in the viewer's local time. Daily buckets use IST.

## Landing page and cookies

- The landing page's demo floor (`src/components/FloorMotion.tsx`) is a front end simulation. It never calls the API, so it cannot change real stock, and it pauses when off screen or in a background tab. With reduced motion turned on, the shuttle jumps instead of travelling.
- One optional preference cookie, `wms_user`, holds the last username so the sign in form is filled in. It is written only after the visitor presses "Allow" on the notice. `wms_consent` stores the answer itself. The login token stays in `localStorage` and is not a cookie, so there is no CSRF exposure from these cookies.
- The Playwright config pre-answers the notice so it never covers a control under test. `landing.spec.ts` starts without cookies to test the notice itself.

## Trade-offs

- Two API implementations for one contract. Django is the reference that the evaluator runs. The Worker exists only because Cloudflare cannot run Django. Any API change has to land in both, and the shared Playwright suite is what catches drift.

- DRF token auth with the token in `localStorage` is simple to explain and works across domains without CSRF setup. The cost is that an XSS bug could read the token, and one token per user means logout ends all of that user's sessions. Per session expiring tokens or HttpOnly cookies would be next.
- History is computed on request from pallet rows. That is exact and needs no scheduler, and it is fast at this size. A daily snapshot table would be needed with years of data.
- No component library keeps the UI small and every line easy to explain, at the cost of hand written CSS.
- Playwright runs with one worker so tests that change shared stock do not interfere.

## Deferred work

- Editing shuttle status and battery, and linking shuttle state to operations.
- Moving a pallet between storage locations directly.
- Search and filters on the pallet history in the UI (the API already supports `?q=` and `?status=`).
- Pagination for users and pallet history.
- Server push for updates.
- Audit log of user admin actions.
