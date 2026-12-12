# Incident Tracker

A MERN stack app that helps small DevOps teams record production incidents, work them through a clear status workflow, and see how quickly they get resolved.

![Incident list](screenshots/incident-list.png)

## The problem

Small teams often handle production issues in chat threads: "login is broken!" … fifty messages later … "fixed". Afterwards nobody can easily answer what broke, who fixed it, how long it took, or which service fails most often.

Incident Tracker gives every incident a structured record: a severity, the affected service, a status that follows the rules, a timeline of updates, and a root cause when it is resolved. A dashboard turns those records into numbers such as **MTTR (mean time to resolve)**.

## Features

- **Report incidents** with title, description, service, severity (P1–P4) and reporter, with validation in the browser and on the server.
- **Status workflow enforced by the backend**: `Open → Investigating → Resolved`, plus reopen (`Resolved → Investigating`). Invalid moves such as `Open → Resolved` are rejected.
- **Root cause required to resolve.** The resolved time is recorded automatically, and reopening clears both.
- **Timeline**: every status change adds an entry, and team members can add notes.
- **List with filters**: severity, status, service, "unresolved only" and text search. Filters live in the URL, so refresh, Back and shared links keep them.
- **Edit and delete** incidents (delete asks for confirmation).
- **Dashboard**: totals, unresolved incidents by severity, counts by status and service, and MTTR, calculated with a MongoDB aggregation. Each bar links to the matching filtered list.
- **Error handling everywhere**: loading, empty and error states with Retry, readable messages when the API is down or slow (10-second timeout), and a clean 404 page.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Axios, plain CSS |
| Backend | Node.js, Express 4 |
| Database | MongoDB Atlas, Mongoose 9 |
| Testing | Jest, Supertest, mongodb-memory-server |
| AI tooling | Code0 VS Code extension (Claude as AI provider) |

## Architecture

```mermaid
flowchart LR
    U[Browser] --> R[React client<br/>Vite, port 5173]
    R -- "JSON over HTTP (Axios)" --> E[Express API<br/>port 5000]
    E --> M[Mongoose model<br/>validation]
    M --> DB[(MongoDB Atlas<br/>incidents collection)]
```

A request goes through these layers on the server:

`routes` → `validateObjectId` middleware → `controller` (business rules) → `Incident` model (schema validation) → MongoDB. Any error is passed to one central `errorHandler`, which returns the shape `{ success: false, message }`.

### Project structure

```
incident-tracker/
├── server/
│   ├── src/
│   │   ├── app.js                 # Express app (exported without listen, so tests can import it)
│   │   ├── server.js              # loads .env, connects to MongoDB, starts listening
│   │   ├── config/db.js           # Mongoose connection (optional DNS override)
│   │   ├── models/Incident.js     # schema, validation, embedded timeline updates
│   │   ├── controllers/incidentController.js
│   │   ├── routes/incidentRoutes.js
│   │   ├── middleware/            # errorHandler, validateObjectId
│   │   └── utils/constants.js     # severities, statuses, services, allowed transitions
│   └── tests/incidents.test.js    # 34 API tests
├── client/
│   └── src/
│       ├── api/incidentApi.js     # every API call in one place
│       ├── pages/                 # IncidentList, CreateIncident, IncidentDetail, Dashboard, NotFound
│       ├── components/            # FilterBar, IncidentCard, StatusActions, Timeline, StatBars, ...
│       ├── hooks/                 # useDebouncedValue, useDocumentTitle
│       └── utils/                 # constants, validation, filters, formatting
├── screenshots/
└── code0_log.md                   # detailed log of every Code0 task
```

### Design decisions

- **Timeline updates are embedded in the incident document**, not stored in a separate collection. They are always read together with their incident, so this needs one query and keeps the data simple.
- **Workflow rules live on the server** (`ALLOWED_TRANSITIONS`). The client uses the same constants only to decide which buttons to show, so the UI never offers a move the API would reject.
- **Only allowed fields are accepted.** Create accepts five fields and edit accepts four, so a client cannot set `status`, `updates` or `resolvedAt` directly.
- **NoSQL injection protection**: query filters accept plain strings only, so `?status[$ne]=x` is ignored, and search text is regex-escaped.
- **`app.js` and `server.js` are separate**, so the tests can use the app without opening a port or connecting to Atlas.

## API

Base URL: `http://localhost:5000/api`. Every response has the shape `{ success: true, data }` or `{ success: false, message }`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/incidents` | List, newest first. Optional query: `severity`, `status`, `service`, `search`, `unresolved=true` |
| GET | `/incidents/stats` | Dashboard numbers and MTTR |
| GET | `/incidents/:id` | One incident |
| POST | `/incidents` | Create (`title`, `description`, `service`, `severity`, `reportedBy`) |
| PATCH | `/incidents/:id` | Edit `title`, `description`, `service`, `severity` |
| PATCH | `/incidents/:id/status` | Change status (`status`, optional `message`, `rootCause` required when resolving) |
| POST | `/incidents/:id/updates` | Add a timeline note (`message`) |
| DELETE | `/incidents/:id` | Delete |

Status codes: `400` for validation errors, invalid transitions, invalid IDs or malformed JSON; `404` for missing incidents or unknown routes; `500` for unexpected errors (details are logged on the server, never sent to the client).

## Setup

### Prerequisites

- **Node.js 20.19 or later** (required by Mongoose 9 and Vite 8)
- A **MongoDB** connection string: a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster or a local MongoDB

### 1. Clone and install

```bash
git clone https://github.com/srichandu02/incident-tracker.git
cd incident-tracker

cd server
npm install

cd ../client
npm install
```

### 2. Configure the server

Copy `server/.env.example` to `server/.env` and fill in your connection string:

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/incident-tracker?retryWrites=true&w=majority
```

The database name (`incident-tracker`) goes after `.net/`. MongoDB creates it on the first save.

### 3. Configure the client (optional)

The client calls `http://localhost:5000/api` by default. To use a different API address, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

## Running the app

Use two terminals:

```bash
# Terminal 1: API
cd server
npm run dev        # or: npm start
```

Wait for `MongoDB connected` and `Server running on port 5000`.

```bash
# Terminal 2: client
cd client
npm run dev
```

Open **http://localhost:5173**.

### Troubleshooting

| Error | Fix |
|---|---|
| `Could not connect to any servers in your MongoDB Atlas cluster` | Your IP address is not allowed. In Atlas, open **Network Access** and add your current IP. |
| `querySrv ECONNREFUSED` | Your system DNS refuses the SRV lookup that `mongodb+srv://` needs. Add `DNS_SERVERS=8.8.8.8,1.1.1.1` to `server/.env` (see `.env.example`). |
| `bad auth : authentication failed` | Check the username and password in `MONGO_URI`. |
| Client shows "Cannot reach the server" | Start the API in `server/`, or check `VITE_API_URL`. |

## Testing

```bash
cd server
npm test
```

The suite has **34 tests** (Jest + Supertest). It starts an **in-memory MongoDB**, so it needs no Atlas account and no `.env`. The first run downloads a MongoDB binary, which can take a few minutes.

The tests cover:
- creating incidents, validation errors, and ignored fields (`status`, `updates`)
- every list filter, search, `unresolved=true`, and NoSQL injection attempts
- get, edit and delete, including invalid and missing IDs
- every status transition rule, the root cause requirement, and reopen clearing the resolution
- timeline notes
- stats counts and MTTR with known timestamps

**Manual testing:** each feature was also tested in the browser and against the real Atlas database during development (full status lifecycle, filters and URL state, server-down errors, a two-tab status conflict). The details are in [code0_log.md](code0_log.md).

## Screenshots

**Incident list with filters**
![Incident list](screenshots/incident-list.png)

**Report form with validation**
![Report form validation](screenshots/create-form-validation.png)

**Resolved incident with root cause and timeline**
![Resolved incident](screenshots/incident-detail-resolved.png)

**Dashboard**
![Dashboard](screenshots/dashboard.png)

**Data stored in MongoDB Atlas**
![MongoDB Atlas data](screenshots/atlas-data.png)

## AI development experience with Code0

I built this project with the **Code0 VS Code extension**, using Claude as its AI provider. Code0 works in a plan-first way: it explains a plan, and nothing changes in the code until I approve it. After every task I read the changed files, ran the checks, and tested the result myself, mostly against the real Atlas database. I also used Claude separately as a second reviewer of Code0's output.

Five tasks where Code0 helped most (all 13 are in [code0_log.md](code0_log.md)):

**1. Debugging the MongoDB connection (`querySrv ECONNREFUSED`)**
The server crashed on start. `nslookup` resolved the Atlas address, but Node's resolver used `127.0.0.1`, which refused SRV queries. Code0 added an optional, configurable `DNS_SERVERS` setting instead of hard-coding a workaround.
*Verified:* the override only applies when the variable is set, and the server connects.

**2. CRUD API with a security review**
Code0 built the routes, controller and central error handler, and went beyond my prompt: it blocked NoSQL operator injection in query filters, used a stricter ObjectId check, and returned 400 for malformed JSON. Its security review then found that 5xx messages could leak internal details, and `npm audit` showed critical MongoDB driver advisories, which led to the Mongoose 9 upgrade.
*Verified:* I tested every endpoint on Atlas, including injection attempts, invalid and missing IDs, and broken JSON.

**3. Status workflow and timeline (the core business logic)**
Code0 implemented `ALLOWED_TRANSITIONS`, the required root cause, reopen handling and timeline updates, validating all input before touching the database.
*Verified:* a full lifecycle on Atlas: blocked invalid moves, required root cause, reopen cleared resolution fields, and correct timeline order.

**4. Dashboard: finding and fixing a data mismatch**
After building the dashboard, Code0 pointed out that clicking "P1: 2 unresolved" opened a list that also contained resolved P1s. We added an `unresolved` filter across the API, URL state and UI.
*Verified:* list counts on Atlas matched the dashboard for every severity, and bad variants were safely ignored.

**5. Automated tests and a hard debugging problem**
Code0 wrote the Jest + Supertest suite, but every test failed to connect. Its first guess (the MongoDB version) was wrong. It then found the real cause: the MongoDB driver loads Node's `os` module with a dynamic `import()` that Jest's sandbox blocks. The fix is a single test-only option; the application code is unchanged.
*Verified:* I ran `npm test` myself (34 passing).

**What I learned:** Code0's own checks were not enough on their own. Its code review found a visible bug that Code0 had introduced itself (garbled "Saving…" text from a PowerShell encoding problem), which none of its automated checks covered. Reviewing the code myself, testing against the real database, and deciding which review findings were worth fixing were as important as generating the code.

## Known limitations

- **No authentication**: "Reported by" is free text, and anyone with access to the app can edit or delete.
- **Concurrent edits**: if two people change the same incident at the same moment, the last save wins (no optimistic locking).
- **No pagination**: the list returns all matching incidents, which is fine for a small team but would need paging at scale.
- **Fixed service list**: services are defined in code (`constants.js`), not managed in the app.
- **No real-time updates**: other users' changes appear after a refresh.
- **CORS allows any origin**: it should be limited to the client's address before deploying.
- **Development dependencies**: `npm audit` reports moderate warnings in dev-only tools (Jest, nodemon). The production dependencies report 0 vulnerabilities.
- **Duplicated form code**: the Report and Edit forms share some logic that could be extracted into a shared component.
