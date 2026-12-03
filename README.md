# StudySwap

StudySwap is a peer-session booking app built with Node.js and a small JSON persistence layer. A learner can browse and search sessions, filter to sessions with open places, open session details, reserve with a fictional alias, review saved bookings, and cancel a reservation. No account, payment, public hosting, or real personal data is involved.

## Requirements and setup

- Node.js 20 or newer (built and checked with Node 24.13.1).
- No npm packages or network connection required.

From this folder:

```sh
npm start
```

Open <http://127.0.0.1:3000>. Check backend health at <http://127.0.0.1:3000/health>. The server binds to loopback only. Stop it with Ctrl+C.

The first run creates `data/store.json` with sessions S1–S3 and no bookings. Booking changes are written to this file and survive restarts. Restore the original seed sessions and clear bookings with:

```sh
npm run reset
```

To choose a different port, set `PORT`. To keep data somewhere else, set `STUDYSWAP_STORE` to a writable file path before starting or resetting. The generated store is ignored by Git. Do not add real names or private information.

## Architecture and data

`server.js` serves the static page and JSON API. `public/app.js` handles browse/book/cancel states. `data/store.json` persists the session and booking arrays. Writes use a temporary file and rename. After a request body is read, the capacity check, duplicate check, append, and write contain no `await` points and run synchronously in Node's one event loop, so another request in that process cannot interleave between checking and writing. The simultaneous last-place test verifies one winner. This does not protect two server processes sharing a file; that needs a database transaction or lock.

```mermaid
erDiagram
  SESSION ||--o{ BOOKING : has
  SESSION {
    string id PK
    string title
    int projectDay
    string time
    int capacity
  }
  BOOKING {
    string id PK
    string sessionId FK
    string alias
    string status
    datetime createdAt
    datetime cancelledAt
  }
```

Times are the supplied project days 8–10 and local wall-clock times; they are not connected to a live calendar or timezone service. A cancelled booking remains as a history record and no longer consumes capacity. Cancellation is idempotent.

## API contract

All API request and response bodies use JSON. Error shape is `{ "error": "..." }`.

| Method and route | Request | Success | Validation / errors |
|---|---|---|---|
| `GET /health` | — | `200 {"status":"ok","service":"studyswap"}` | Confirms process health only |
| `GET /api/sessions` | — | `200 {"sessions":[...]}` | Each session includes `booked` and `remaining` |
| `GET /api/sessions/{id}` | — | `200 {"session":...}` | Unknown ID: `404` |
| `GET /api/bookings` | — | `200 {"bookings":[...]}` | Local demo list; no identity protection |
| `POST /api/bookings` | `{"sessionId":"S2","alias":"Blue Jay"}` | `201 {"booking":...,"session":...}` | Missing/blank/unsafe alias or missing session ID: `400`; unknown session: `404`; duplicate active alias or full capacity: `409` |
| `POST /api/bookings/{id}/cancel` | `{}` | `200 {"booking":...,"session":...}` | Unknown booking: `404`; repeated cancel returns `200` and same cancelled booking |

Example:

```sh
curl -s http://127.0.0.1:3000/api/sessions
curl -s -X POST http://127.0.0.1:3000/api/bookings -H "content-type: application/json" -d '{"sessionId":"S2","alias":"Blue Jay"}'
```

## Tests

Run `npm test`. The suite uses isolated temporary stores and a real local HTTP server; it covers health/page serving, seeded capacity, unknown IDs, malformed JSON, validation, duplicates, zero capacity, simultaneous last-place requests, restart persistence, idempotent cancellation, released capacity, and unknown cancellation. It does not test a multi-process deployment or browser compatibility matrix.

## Accessibility, privacy, and limits

The page supports keyboard focus, semantic headings, labels, live status/errors, responsive narrow screens, and reduced-motion preferences. Search and availability filters update the cards immediately; pressing `/` focuses the search field. Session details load from the API into a dialog with a direct path to booking. Aliases are written through DOM text APIs. There is no authentication: anyone on the local machine who can reach the app can see and change bookings. Logs contain method, route, status, duration, and server errors; avoid putting private data into requests or shared logs.

The JSON file and single-process event loop protect capacity checks for this local app process. Multiple server processes sharing a store, disk failure, or interrupted writes are outside this design. For a networked/multi-user release, move storage to a transactional database with a capacity constraint/transaction, add authentication and authorization, and review deployment security. This app is intentionally loopback-only and not production ready.

## Portfolio notes

- The supplied original brief, workbook, seed, PDF, and blank templates are preserved in `project/source-inputs/`. Completed project-specific worksheet copies and checkpoint notes are in `project/`.
- AI assistance disclosure: Codex helped implement the app, integration tests, and project documentation. Review the code, add your own observations and peer feedback, and be ready to explain the design before submitting.
- Evidence: `project/evidence/test-run-2026-12-03.png` is a genuine PowerShell capture showing `GET /health` status 200 and 17 tests passed, 0 failed. It proves the automated health check and test run; it is not a separate manual browser or physical-device accessibility audit. The GitHub repository is public at https://github.com/CyrusRana/StudySwap.
