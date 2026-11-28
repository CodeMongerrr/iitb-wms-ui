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
- Deployment. Wrote the Cloudflare Worker port of the API (`cloudflare/` in the API repo), its D1 schema and seed script, and deployed the UI to Cloudflare Pages.

In short, the agent wrote nearly all of the code and the first draft of every document.

## How the output was checked

- API unit tests (`python manage.py test`) after each change. Final run 24 of 24 passed.
- Playwright suite against a running local API and UI. 13 of 13 passed on three runs in a row.
- An evaluator style run. Fresh clones of both repositories, a new SQLite file, custom `EVAL_*` usernames and different ports, then `migrate`, `seed_demo` run twice, both servers and `npm test`. 13 of 13 passed and the JSON report was written.
- Manual checks in a browser at desktop and 375 px phone width for the map, details panel, dashboard chart and role based navigation.
- TypeScript build (`tsc -b`) and ESLint with no errors.
- The same 13 Playwright tests against the Worker on a local D1 database (passed twice) and against the hosted Cloudflare site (13 of 13 passed).
- After the redesign, 16 Playwright tests (3 new for the landing page and cookies) passed locally and against both hosted sites.

## Corrections made during the work

- Creating a user from a form post saved the account as inactive, because DRF reads a missing boolean in form data as false. An API test caught it. New accounts now always start active.
- The Playwright suite failed once on a second back to back run. The cause was the API's own login rate limit (30 per minute per IP). The limit is now set by `LOGIN_THROTTLE_RATE`, kept at 30 per minute for the hosted demo and raised in `evaluation.json` for the evaluation run.
- The Load dialog reset its form through the React event after an `await`, when that reference is already gone. It now keeps the form element before the request.
- The first Worker port issued a new token on every login, which signed out the user's other sessions. Django reuses one token per user. The Playwright roles test caught it, and the port now reuses the token too.
- The first landing page put the navigation bar over the top row of the demo floor, so those slots could not be tapped. The new landing test caught it.
- Against the hosted site the live update test passed only just inside 5 seconds and failed once. The map now polls every 2 seconds instead of 3.
- The first ARIA grid markup on the map was not a valid grid structure. It was replaced with plain buttons that each carry a full label such as "B2 Occupied, pallet PLT-0016".

## My own review

TODO before submitting. Write here, in your own words, what you read and checked yourself, for example which files you walked through, what you ran, and anything you changed or questioned.

## Remaining uncertainty

- The hosted API is a separate TypeScript implementation of the Django API. The shared test suite checks the main flows, not every error message, so small differences may remain.
- Polling was tested on a local network. On a slow mobile link a poll can take longer than usual, though the 2 second interval leaves room inside the 5 second target.
- Tests cover the main flows and role rules, not every validation message in the UI.
