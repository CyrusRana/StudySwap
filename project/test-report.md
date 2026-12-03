# StudySwap test report

Run command: `npm test` (Node.js 24.13.1, npm 11.8.0). Re-run from the StudySwap repository on 2026-12-03 completed with 17 tests passed and 0 failed. The Node built-in test runner launched the actual HTTP service against an isolated temporary JSON store. The suite is repeatable and does not touch learner data. A genuine PowerShell capture from the same date, showing `/health` status 200 and the 17/17 summary, is saved at `project/evidence/test-run-2026-12-03.png`. The capture was cropped to remove the local Windows account path.

| ID | Check | Result |
|---|---|---|
| T01 | Health endpoint and app page | Pass |
| T02 | Seeded sessions and availability | Pass |
| T03 | Unknown session | Pass |
| T04 | Malformed JSON | Pass |
| T05 | Missing session ID | Pass |
| T06 | Blank alias | Pass |
| T07 | Unsafe markup alias | Pass |
| T08 | Unknown session at booking | Pass |
| T09 | Duplicate active alias, case/space variation | Pass |
| T10 | Zero capacity | Pass |
| T11 | Two simultaneous requests for final place | Pass, exactly one accepted |
| T12 | Restart persistence | Pass |
| T13 | Repeated cancellation and released capacity | Pass |
| T14 | Unknown cancellation | Pass |
| T15 | S1 accepts three, rejects the fourth without changing count, frees a place on cancel, then accepts the same request | Pass |
| T16 | Session details API and UI action | Pass |
| T17 | Search and availability filters | Pass |

Captured T15 exchange: three `POST /api/bookings` requests for S1 returned `201`; the fourth `POST /api/bookings` with `{"sessionId":"S1","alias":"Fourth Finch"}` returned `409 {"error":"Session is full"}` and `GET /api/sessions/S1` remained at 3 active bookings. `POST /api/bookings/{first-id}/cancel` returned `200` and remaining capacity became 1; retrying the exact fourth booking request returned `201`; active count was 3. The complete captured assertion is reproducible with `npm test`.

These are local automated integration tests, not peer testing or a browser-device matrix. Keyboard and narrow-screen behavior were implemented but have not been independently audited in assistive technology or on physical phones. A browser screenshot was not captured because the desktop browser bridge did not attach. No measured performance claim is made.
