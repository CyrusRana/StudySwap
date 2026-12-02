# Bug and risk log

| ID | Priority | Finding | Resolution or status |
|---|---|---|---|
| R01 | High | Duplicate clicks or concurrent last-place requests could otherwise overbook | Client disables in-flight submit; server performs capacity check and write synchronously; T11 verifies one winner in one process |
| R02 | High | Alias text must not become executable markup | Server rejects unsafe markup/control characters; UI uses `textContent`; T07 covers rejection |
| R03 | Medium | Repeated cancellation must not restore multiple places | Cancellation transitions active to cancelled once; T13 verifies idempotence |
| R04 | Medium | API errors should leave a recovery path | Inline validation, status notice, retry guidance; request remains available to retry |
| R05 | Known limit | Two app processes sharing one JSON store could race | Not supported; bind to loopback and use one process. A transactional database is required before multi-worker deployment |
