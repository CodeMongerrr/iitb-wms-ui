# AI usage

## Tools

- Claude Code (Anthropic's coding agent, Claude Opus model), run in the Claude desktop app on my machine.

No other AI tools were used.

## What the AI did

I gave the agent the full brief and asked it to plan, build, test and document both repositories, with small commits I could walk through. It worked in my local folders and needed my approval before creating public repositories or deploying with my accounts.

- Planning. Turned the brief into the data model, API routes, role rules and the history definition in DESIGN.md.
- API. Wrote the Django models, serializers, permission classes, load and unload logic, the `seed_demo` command and the API unit tests.
- UI. Wrote the React pages, the API client, the polling hook, styles and the Playwright suite.
- Docs. Drafted README.md, DESIGN.md, the API README and this file.
- Redesign and landing page. Rebuilt the console's look, the sign in page and a new landing page with a live shuttle animation, the footer, the cookie notice and `llms.txt`. A design skill picked the style direction, and its browser inspector checked layout, type sizes and spacing at three widths. The landing page uses three openly licensed warehouse photographs, credited in its footer.
- Deployment. Deployed the UI to Cloudflare Pages and the Django API to Vercel with a Neon Postgres database. For a while the hosted API was a TypeScript port on Cloudflare Workers. It was replaced with the real Django app so the hosted demo runs the submitted code, and the port was removed.

In short, the agent wrote nearly all of the code and the first draft of every document.

## How the output was checked

- API unit tests (`python manage.py test`) after each change. Final run 27 of 27 passed.
- Playwright suite against a running local API and UI. 13 of 13 passed on three runs in a row.
- An evaluator style run. Fresh clones of both repositories, a new SQLite file, custom `EVAL_*` usernames and different ports, then `migrate`, `seed_demo` run twice, both servers and `npm test`. 13 of 13 passed and the JSON report was written.
- Manual checks in a browser at desktop and 375 px phone width for the map, details panel, dashboard chart and role based navigation.
- TypeScript build (`tsc -b`) and ESLint with no errors.
- After the redesign, 16 Playwright tests (3 new for the landing page and cookies) passed locally and against both hosted sites.
- A red team pass against a throwaway local database, run by a separate agent that only reported findings. It tried stale tokens, role escalation, bad input, parallel requests, forged headers and the seed command. The findings and fixes are in the Security review section of DESIGN.md.
- Final run after the display settings and security fixes. 19 of 19 Playwright tests passed locally and against the hosted sites.

## Corrections made during the work

- Creating a user from a form post saved the account as inactive, because DRF reads a missing boolean in form data as false. An API test caught it. New accounts now always start active.
- The Playwright suite failed once on a second back to back run. The cause was the API's own login rate limit (30 per minute per IP). The limit is now set by `LOGIN_THROTTLE_RATE`, kept at 30 per minute for the hosted demo and raised in `evaluation.json` for the evaluation run.
- The Load dialog reset its form through the React event after an `await`, when that reference is already gone. It now keeps the form element before the request.
- The first landing page put the navigation bar over the top row of the demo floor, so those slots could not be tapped. The new landing test caught it.
- Against the hosted site the live update test passed only just inside 5 seconds and failed once. The map now polls every 2 seconds instead of 3.
- Ten parallel unloads of one slot on SQLite returned some 500 errors ("database is locked"). SQLite transactions now take the write lock at the start and wait, and a rerun gave one success and nine 409s.
- When the Worker folder was deleted, a commit also pushed its local leftovers, including a file with password hashes of the hosted demo accounts. The files were removed, all three hosted passwords were changed and every session was signed out. The old hashes are still in git history but no longer match anything.
- The first ARIA grid markup on the map was not a valid grid structure. It was replaced with plain buttons that each carry a full label such as "B2 Occupied, pallet PLT-0016".

## My own review

I directed the work and made the calls the brief leaves open, and the agent wrote the code. What I did myself.

- Had the agent walk me through the brief, the company and the kind of warehouse it describes, then pushed on whether the design fits a shuttle run pallet store rather than a generic stock app.
- Rejected the first console look as too plain and asked for the redesign, the landing page and the app subdomain.
- Asked for a full review of the code, the logic and the warehouse model before hosting.
- Chose to host the real Django app instead of the TypeScript port, so the hosted demo runs the code I am submitting, and chose free tiers only.
- Approved each public step myself (creating the repositories, every deploy) and had the unused Worker and its database deleted.
- Before submitting, asked for a readiness check against the brief and a red team pass, and had every finding fixed with a test.
- Ran the console locally and on the hosted sites and clicked through the roles.

I am responsible for the whole submission and will explain any part of it in the interview.

## Remaining uncertainty

- The hosted API runs on Postgres and local evaluation runs on SQLite. The parallel request fix was load tested on SQLite only. Postgres row handling is covered by the same database constraints and the conditional update.
- Polling was tested on a local network. On a slow mobile link a poll can take longer than usual, though the 2 second interval leaves room inside the 5 second target.
- Tests cover the main flows and role rules, not every validation message in the UI.
