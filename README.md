# Warehouse Management System

A small warehouse management app for a 5 by 5 floor (columns A to E, rows 1 to 5) where A1 is the transfer point and the other 24 locations each hold one pallet. Technicians load and unload pallets, auditors inspect occupancy and history, and admins manage users. Built with React and TypeScript on the front and Django REST Framework on the back.

- [DESIGN.md](DESIGN.md) explains the interpretation, data model, permissions and trade-offs.
- [AI_USAGE.md](AI_USAGE.md) describes how AI tools were used and how the work was checked.

## Links

| | |
| --- | --- |
| UI repository | https://github.com/CodeMongerrr/iitb-wms-ui |
| API repository | https://github.com/CodeMongerrr/iitb-wms-api ([setup README](https://github.com/CodeMongerrr/iitb-wms-api#readme)) |
| Hosted UI and login | https://iitb-wms.pages.dev/login |
| Hosted API | https://iitb-wms-api.joshionchain.workers.dev (health check at `/health/`) |

Demo usernames are `demo_admin`, `demo_auditor` and `demo_technician`. Hosted passwords are supplied separately and are not in either repository.

## Features

- Warehouse map with a legend, green free and red occupied cells that also say "Free" or "Occupied", and a striped A1 marked "Transfer". Selecting a cell shows its pallet.
- Load dialog (pallet number, barcode, product, quantity, destination) and Unload from a selected cell, with clear success and error messages.
- The map polls every 2 seconds while the tab is visible, so changes from other sessions show within 5 seconds.
- Shuttle status page backed by the database.
- Auditor dashboard with occupied and free counts, a 7 day occupancy chart, stock by product, recent shuttle moves and every stored pallet.
- User admin page for creating users, changing roles, resetting passwords and removing access.
- Every role rule is enforced by the API. The UI only hides what a role cannot use.
- Works on phone and desktop widths.

## Runtimes

- Node.js 20 or newer (tested on 23.11). npm 10.
- Python 3.13 for the API (see the API README).

## Run locally

Start the API first (full steps in the [API README](https://github.com/CodeMongerrr/iitb-wms-api#readme)).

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

The suite has 13 tests in `tests/`.

| File | Covers |
| --- | --- |
| `auth.spec.ts` | Redirect to login, wrong password message, navigation per role |
| `stock.spec.ts` | Load through the dialog, details panel, unload, duplicate pallet refused, API refuses occupied location and A1 |
| `roles.spec.ts` | Auditor is read-only in UI and API, dashboard counts match the API and today's chart point, technician blocked from dashboard and users, shuttle values |
| `live.spec.ts` | A load and unload from another session show up within 5 seconds |
| `users.spec.ts` | Admin creates a technician who logs in, removing access logs them out, short password refused by the API |
| `mobile.spec.ts` | 375 px wide map with no sideways scroll and a dialog that fits |

Each test creates its own uniquely named data and unloads what it loaded, so the suite can be rerun against the same database. Tests run with one worker because they share one database.

### Recorded results (28 Nov 2026)

- 13 passed, 0 failed, 0 skipped on three consecutive runs against a local API and UI.
- 13 passed on fresh clones of both repositories with a fresh SQLite database, custom `EVAL_*` usernames and non default ports, following the evaluator steps.
- API unit tests (`python manage.py test` in the API repo) passed 24 of 24.
- 13 passed against the Cloudflare Worker port on a local D1 database (two runs) and 13 passed against the hosted site at iitb-wms.pages.dev.

Known gap. Tests that need a free or occupied location skip themselves if the warehouse is full or empty. With the seeded data neither happens.

## Known limitations

- The hosted demo runs on Cloudflare, with the UI on Pages and the API as a Worker on D1. The Worker is a TypeScript port of the Django API with the same routes and rules, because Django does not run on Workers. See the API README.
- Login tokens live in `localStorage`, and each user has one token, so logging out ends all of that user's sessions.
- Admin accounts cannot be edited through the app. Admins manage auditor and technician accounts only.
- Shuttle status is read-only, as the brief allows.
- Live updates use polling, not push.
- Every test run that creates a user leaves a deactivated user behind.

More detail in [DESIGN.md](DESIGN.md).
