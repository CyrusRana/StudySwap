# StudySwap workbook checkpoint notes

Use this alongside the untouched workbook in `source-inputs/student-workbook.docx`. It is the project working copy of checkpoint decisions and evidence references; keep your original starter workbook unchanged.

## Checkpoint 1 — Run the smallest system

**Stories and model:** Learners browse sessions, inspect remaining places, book with a fictional alias, and cancel. `Session` has id, title, project day, time, and capacity. `Booking` has a unique id, session id, alias, status, created time, and cancellation time. Capacity is derived from active bookings.

**Smallest proof:** `GET /health` returns `{"status":"ok","service":"studyswap"}`; `GET /` serves the page. The health check proves process startup only. Automated HTTP proof is T01 in `test-report.md`. Diagram and setup steps are in `README.md`.

**Evidence:** `project/test-report.md`, `stories-and-model.md`, `README.md`. Capture a screenshot on your machine if the reviewer specifically requires an image of the health check; no screenshot is represented as captured here.

## Checkpoint 2 — Define API and storage

**Decision:** Local JSON file persistence with atomic temporary-file rename. The provided seed is represented as three session records and is restored by `npm run reset`. Routes and validations are in the README API contract. Each error returns a non-success HTTP status and readable JSON message.

**Evidence:** `README.md`, `api-examples.md`, `server.js`, `reset.js`, and tests T02–T10, T15.

## Checkpoint 3 — Connect the core journey

**Journey:** Open page → load sessions and bookings → choose a session → submit fictional alias → show saved booking and lower remaining count → cancel → show cancelled history and reopened place. Loading, empty, and request-error messages are implemented in `public/app.js` and `public/index.html`.

**Evidence:** `worksheet-03.csv`, T13 and T15, `demo-script.md`. The app is a real HTTP client/server app; no external calendar, login, or payment is simulated as a real integration.

## Checkpoint 4 — Try to break it

**Boundary coverage:** Automated checks cover malformed JSON, missing fields, unsafe/blank aliases, unknown IDs, duplicate bookings, zero capacity, concurrent last place, restart persistence, repeated cancellation, details, and filtering. T15 adds the exact full-capacity refusal → cancel → retry flow. See `test-report.md` and `api-examples.md` for actual results.

**Security and accessibility review:** Fictional aliases only; no credentials or real profile data; static text is written through DOM text APIs; server validates inputs; loopback bind; keyboard focus, labels, live status, reduced motion, and responsive layout implemented. Screen reader and physical-phone checks remain for the learner to perform.

## Checkpoint 5 — Improve robustness

**Changes:** Added server-side duplicate and capacity checks, idempotent cancellation, bounded JSON body parsing, safe alias validation, helpful UI errors, disabled in-flight submit button, request outcome logs, and responsive keyboard-friendly controls.

**Limits:** One Node process only. Two server processes sharing the JSON file are not safe. Disk failures and power loss are not database-grade transactions. See `bug-log.md` and `release-notes.md`.

## Checkpoint 6 — Ship reproducibly

**Clean run:** Extract the project; install Node 20+; run `npm start`; browse `http://127.0.0.1:3000`; book, restart, and cancel. `npm run reset` restores seed data; `npm test` runs 15 HTTP integration checks. Commands and troubleshooting are in `README.md` and `worksheet-06.csv`.

**Demo:** `demo-script.md` is a three-minute recording outline, not a claim that a video was recorded. AI assistance by Codex is disclosed in the README. Add your own alias, learning goal, weekly schedule, reflection, screenshot, and any peer feedback you actually obtain before submission.
