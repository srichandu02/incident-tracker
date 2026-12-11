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