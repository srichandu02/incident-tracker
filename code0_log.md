# Code0 Development Log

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

## 7. Build the IncidentList page (/).
- Components: FilterBar (severity, status, service dropdowns with an "All" option, and a search input), IncidentCard (title, service, reportedBy, created time, SeverityBadge, StatusBadge; clicking it goes to /incidents/:id), SeverityBadge and StatusBadge using the existing CSS classes.
- Fetch with getIncidents(filters) whenever filters change; debounce the search input by about 300ms.
- Show three states: loading, error message (with a Retry button), and empty ("No incidents found" with a link to /new). If filters are active and nothing matches, say so and offer "Clear filters".
- A header with the incident count and a "Report Incident" button linking to /new.
- Keep the filter values in the URL query string so refresh/back keeps them.