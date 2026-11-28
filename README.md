# Warehouse Management System

A small warehouse management app for a 5 by 5 floor (columns A to E, rows 1 to 5) where A1 is the transfer point and the other 24 locations each hold one pallet. Technicians load and unload pallets, auditors inspect occupancy and history, and admins manage users. Built with React and TypeScript on the front and Django REST Framework on the back.

- [DESIGN.md](DESIGN.md) explains the interpretation, data model, permissions and trade-offs.
- [AI_USAGE.md](AI_USAGE.md) describes how AI tools were used and how the work was checked.

## Links

| | |
| --- | --- |
| UI repository | https://github.com/CodeMongerrr/iitb-wms-ui |
| API repository | https://github.com/CodeMongerrr/iitb-wms-api ([setup README](https://github.com/CodeMongerrr/iitb-wms-api/blob/ea162e05df8cf2d02a7801aa517d2e0ff08a05d6/README.md)) |
| Hosted landing page | https://iitb-wms.pages.dev |
| Hosted console and login | https://app.iitb-wms.pages.dev/login |
| Hosted API | https://iitb-wms-api.vercel.app (health check at `/health/`) |

Demo usernames are `demo_admin`, `demo_auditor` and `demo_technician`. Hosted passwords are supplied separately and are not in either repository.

## Features

- Landing page at `/` with a live demo floor where a shuttle moves pallets on its own or to any slot you tap, the round trip of a pallet, the three roles, a tour of the console screens, how it was tested, and a footer with the code links and the author. It runs in the browser only and makes no API calls.
- The console lives under `/app` (sign in at `/login`). Hosted, it has its own subdomain, `app.iitb-wms.pages.dev`, where `/` opens the console straight away.
- Warehouse map with a legend, green free and red occupied cells that also say "Free" or "Occupied", and a solid blue A1 marked "Transfer". Selecting a cell shows its pallet.
- Load dialog (pallet number, barcode, product, quantity, destination) and Unload from a selected cell, with clear success and error messages. Unload asks for confirmation in the details panel first.
- Map search finds pallets by number, barcode or product and highlights their cells. Arrow keys move across the grid. A live marker shows when the map last updated.
- Display menu in the top bar. Theme (dark, light or follow the system), density (comfortable or compact) and what occupied cells show (pallet number, product, barcode or quantity). Saved in this browser only and never sent to the API.
- The map polls every 2 seconds while the tab is visible, so changes from other sessions show within 5 seconds.
- Shuttle status page backed by the database.
- Auditor dashboard with occupied and free counts, a 7 day occupancy chart, stock by product, recent shuttle moves and every stored pallet.
- User admin page for creating users, changing roles, resetting passwords and removing access. Passwords are masked, and reset and removal are confirmed inside the row.
- Every role rule is enforced by the API. The UI only hides what a role cannot use.
- Works on phone and desktop widths. On a phone the console's side rail becomes a bottom bar.
- One optional cookie. A notice on the landing and sign in pages asks first. With "Allow", the last username is kept so the sign in form is filled in next time. With "No thanks", only the answer itself is kept. "Cookie settings" in the footer changes it.
- `llms.txt`, `robots.txt`, `sitemap.xml`, a web manifest, social preview image, structured data and security headers (`public/_headers`) for the hosted site.

## Runtimes

- Node.js 20 or newer (tested on 23.11). npm 10.
- Python 3.13 for the API (see the API README).

## Run locally

Start the API first (full steps in the [API README](https://github.com/CodeMongerrr/iitb-wms-api/blob/ea162e05df8cf2d02a7801aa517d2e0ff08a05d6/README.md)).

```bash
cd iitb-wms-api
python3.13 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export EVAL_ADMIN_PASSWORD=... EVAL_AUDITOR_PASSWORD=... EVAL_TECHNICIAN_PASSWORD=...
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then the UI.

```bash
cd iitb-wms-ui
npm install
VITE_API_BASE_URL=http://127.0.0.1:8000 npm start
```

The dev server listens on `HOST` and `PORT` (default `127.0.0.1:5173`).

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `HOST`, `PORT` | `npm start` | Dev server address |
| `VITE_API_BASE_URL` | app | API base URL. If unset, `REACT_APP_API_BASE_URL`, then `API_BASE_URL`, then `http://127.0.0.1:8000` |
| `UI_BASE_URL` or `BASE_URL` | Playwright | UI under test |
| `API_BASE_URL` | Playwright | API for test setup and cleanup |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` and the same for `AUDITOR` and `TECHNICIAN` | Playwright | Demo accounts. Tests never embed credentials |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Playwright | Full JSON report path (default `test-results/results.json`) |

`.env.example` lists them with placeholder values.

## Tests

```bash
npx playwright install chromium   # once
npm test
```

`npm test` runs the Playwright suite in Chromium against the UI and API that are already running. It does not start servers. Reporters are `list` and a full `json` report.

The suite has 19 tests in `tests/`.

| File | Covers |
| --- | --- |
| `auth.spec.ts` | Redirect to login, wrong password message, navigation per role |
| `stock.spec.ts` | Load through the dialog, details panel, unload cancelled then confirmed, duplicate pallet refused, API refuses occupied location and A1 |
| `roles.spec.ts` | Auditor is read-only in UI and API, dashboard counts match the API and today's chart point, technician blocked from dashboard and users, shuttle values |
| `live.spec.ts` | A load and unload from another session show up within 5 seconds |
| `users.spec.ts` | Admin creates a technician who logs in, removing access logs them out, short password refused by the API, password reset in the row makes the old password fail |
| `display.spec.ts` | Map search highlights the right cell, the cell label setting changes what cells show, theme and density survive a reload |
| `mobile.spec.ts` | 375 px wide map with no sideways scroll and a dialog that fits |
| `landing.spec.ts` | Landing page content, the demo floor responds to a tap, links to the console and the author, `llms.txt` is served, the username handoff to sign in, and the cookie is kept only after "Allow" |

Each test creates its own uniquely named data and unloads what it loaded, so the suite can be rerun against the same database. Tests run with one worker because they share one database.

### Recorded results (28 Nov 2026)

- After the display settings, map search and security fixes, 19 passed, 0 failed, 0 skipped against a local API and UI, and 19 passed against the hosted sites (16 against app.iitb-wms.pages.dev, 3 landing tests against iitb-wms.pages.dev). API unit tests passed 27 of 27.
- After the landing page and redesign, 16 passed, 0 failed, 0 skipped against a local API and UI, and 16 passed against the hosted sites (13 against app.iitb-wms.pages.dev, 3 landing tests against iitb-wms.pages.dev).
- Before that, with 13 tests, 13 passed on three consecutive local runs and 13 passed on fresh clones of both repositories with a fresh SQLite database, custom `EVAL_*` usernames and non default ports, following the evaluator steps.
- API unit tests (`python manage.py test` in the API repo) passed 24 of 24.

Known gap. Tests that need a free or occupied location skip themselves if the warehouse is full or empty. With the seeded data neither happens.

## Known limitations

- Hosted, the UI is on Cloudflare Pages and the Django API is on Vercel's free plan with a Neon Postgres database. Both are free tiers, so the first request after a quiet period can take a few seconds while the function and the database wake up. See the API README.
- Login tokens live in `localStorage`, and each user has one token, so logging out ends all of that user's sessions.
- Admin accounts cannot be edited through the app. Admins manage auditor and technician accounts only.
- Shuttle status is read-only, as the brief allows.
- Live updates use polling, not push.
- Every test run that creates a user leaves a deactivated user behind.
- The cookie choice is kept per host. `pages.dev` is a public suffix, so the landing site and the app subdomain cannot share a cookie, and each asks once.

More detail in [DESIGN.md](DESIGN.md).
