# Code0 Development Log

How I worked: Code0 (with Claude as its AI provider) planned each change and I approved the plan before any code was written. After each task I read the changed files, ran the checks, and tested the behaviour against the real MongoDB Atlas database. I also used Claude separately as a second reviewer to double-check Code0's work.

## 1. Server setup + MongoDB connection
- Asked Code0: Create an Express server with app.js/server.js split, Mongoose connection (db.js), dotenv, cors, and start/dev scripts.
- What I verified: Read every file; confirmed app.js exports the app without listen (so tests can import it), DB connects before the server starts, and .env is excluded by .gitignore. Tested /api/health in the browser.
- Outcome: Server runs and connects to MongoDB Atlas.

## 2. Debugging MongoDB connection (querySrv ECONNREFUSED)
- Problem: Server crashed on start with "querySrv ECONNREFUSED".
- Investigation: nslookup resolved the Atlas SRV record, but Node's DNS resolver was using 127.0.0.1, which refused queries; resolving with 8.8.8.8 worked.
- Asked Code0: Add optional DNS_SERVERS support in db.js, configurable through .env and not hard-coded.
- What I verified: Reviewed the change; it only applies when DNS_SERVERS is set. Server now logs "MongoDB connected".
- Outcome: Connection works; the workaround is documented in .env.example.

## 3. Incident model and constants
- Asked Code0: Create constants.js and a Mongoose Incident model with validation, enums and embedded updates.
- What I verified: Tested valid/invalid data (missing fields, short title, invalid severity/service/status), trimming and default status; saved and deleted a test document in Atlas.
- Outcome: Model enforces all rules with clear error messages.

## 4. CRUD API + security review
- Asked Code0: Build CRUD routes, controller, ObjectId validation and central error handler.
- Code0 went beyond the prompt: blocked NoSQL operator injection in query filters, used a stricter ObjectId check, handled malformed JSON as 400.
- Code0 security review found: 5xx error messages could leak, and CastError always said "Invalid ID". Also npm audit showed critical mongodb driver advisories.
- What I verified: Tested all endpoints against Atlas (create/list/filter/search/update/delete, injection attempt, null title, bad id, missing id, bad JSON, unknown route).
- Outcome: All routes work; fixes applied for error messages and dependency upgrade.

## 5. Status workflow and timeline
- Asked Code0: Add status-change route enforcing ALLOWED_TRANSITIONS, root cause on resolve, reopen handling, and a timeline-updates route.
- Code0 validated all input before touching the database and added 18 new smoke checks (38 total).
- What I verified: Ran a full lifecycle on Atlas: blocked invalid transitions, required root cause, reopen cleared resolution fields, notes tagged with the real status, timeline order correct.
- Outcome: Workflow rules enforced on the backend. Concurrent-edit protection noted as a known limitation.

## 6. Stats endpoint (MongoDB aggregation + MTTR)
- Asked Code0: Add GET /api/incidents/stats with totals, unresolved counts by severity, counts by status and service, and MTTR, using one aggregation, registered before /:id.
- Code0 asked two design questions before building: whether byService counts all incidents (I chose all) and whether it could run a read-only check on Atlas.
- What I verified: The collection was empty, so the read-only check only proved the empty case. I seeded 6 incidents with known created/resolved times, compared every number with a hand calculation (MTTR (30+90+61)/3 = 60 min), confirmed /stats did not break /:id routes, then deleted the seed data.
- Outcome: Correct counts and MTTR from a single $facet aggregation.

## 7. React client setup
- Asked Code0: Create a Vite + React client with React Router, an axios API service, shared constants and placeholder pages.
- What I verified: Reviewed the API service (readable error messages, including "Cannot reach the server" when the API is down), confirmed the client constants match the server's, checked .gitignore covers client build output, and clicked through every route including the 404 page.
- Outcome: Client shell with routing and a single place for all API calls.

## 8. Incident list page
- Asked Code0: Build the list page with severity/status/service filters, debounced search, and loading/error/empty states, keeping filters in the URL.
- What I verified: Read the page and helpers (unknown URL values such as ?severity=P9 are ignored; stale responses cannot overwrite newer results). Tested in the browser with real data: each filter, search, refresh keeping filters, Back/Forward, and stopping the server to see the error and Retry.
- Outcome: Filters are shareable through the URL and every state is handled.

## 9. Report Incident form
- Asked Code0: Build the create form with client-side validation matching the server rules, per-field errors, character counters and a disabled button while saving.
- Code0 caught and fixed its own mistake during the build: a small component was defined inside the page component, which React would recreate on every keystroke.
- What I verified: Confirmed the client rules and messages match the server model, only the five allowed fields are sent, and double submits are blocked. Created five realistic incidents through the form and checked them in Atlas.
- Outcome: Users see the same validation messages in the browser as from the API.

## 10. Incident detail page
- Asked Code0: Build the detail page with status actions from ALLOWED_TRANSITIONS, a required root cause when resolving, edit, delete with confirmation, and a timeline with an "Add update" form.
- What I verified: Walked through a full lifecycle in the browser: only allowed buttons shown, root cause required, resolution block and time to resolve shown, reopen clears it, notes appear newest first, edit validation, delete returns to the list, /incidents/abc shows "Incident not found".
- Outcome: The UI can never offer a status change the backend would reject.

## 11. Dashboard + fixing a dashboard/list mismatch
- Asked Code0: Build the dashboard from /stats with summary cards, CSS bars, and links into the filtered list.
- Problem found: Code0 pointed out that clicking "P1: 2 unresolved" opened a list that also included resolved P1 incidents, so the numbers did not match.
- Asked Code0: Add an "unresolved" filter end to end (API ?unresolved=true, URL state, checkbox, dashboard links).
- What I verified: On Atlas, the list count with unresolved=true matched the dashboard for every severity, and ?unresolved=TRUE and ?unresolved[$ne]=x were ignored safely.
- Outcome: Dashboard numbers and the list they link to always agree.

## 12. Client code review and fixes
- Asked Code0: Run its reviewer over the whole client and report findings before changing code.
- Findings: one visible bug that Code0 introduced itself (the "Saving..." button text was garbled by a PowerShell encoding problem; none of its checks looked at button text), plus six issues: invisible badges for unknown values, lost keyboard focus, filter bar overflow, every 404 shown as "not found", a blank page on unexpected responses, and a search/Back race.
- My decision: fix all seven, plus a 10-second request timeout, reloading the incident after a failed status change, and per-page tab titles. I skipped cosmetic points and a form refactor to avoid risk.
- What I verified: Searched the client and server for any other garbled text (none), ran the build, and checked the button text, tab titles, a two-tab status conflict and the filter bar at different widths in the browser.
- Outcome: The review caught a real bug that the automated checks missed.

## 13. Automated backend tests (and a Jest debugging problem)
- Asked Code0: Add a Jest + Supertest suite inside the repo using mongodb-memory-server, so tests need no Atlas or .env.
- Problem: Every test failed to connect. Code0 first suspected the MongoDB version, which turned out to be wrong. It then found the real cause: MongoDB driver 7.9.1 loads Node's os module with a dynamic import(), which Jest's sandbox does not allow, so the driver sent an empty handshake and the server refused it.
- Fix: one test-only connection option (runtimeAdapters: { os: require('os') }); the application code is unchanged.
- What I verified: Ran npm test myself: 34 tests passed in about 6 seconds, covering validation, filters, injection attempts, status transitions, timeline, delete and stats.
- Outcome: Reviewers can run `npm test` in server/ with no database setup.

