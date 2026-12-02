# Three minute demo script

1. **0:00–0:25 — Start and health.** Run `npm start`; open `/health` and show the `ok` response. Point out the app binds to loopback.
2. **0:25–0:55 — Browse.** Open the app. Show S1, S2, S3, available capacity, project-day times, and the empty saved-places state.
3. **0:55–1:35 — Book.** Choose Resume review. Enter a fictional alias such as `Blue Jay`. Confirm the booking appears and available places fall from two to one.
4. **1:35–2:00 — Restart.** Stop and restart the server. Refresh the page and show the saved booking remains.
5. **2:00–2:25 — Cancel.** Cancel the booking. Show its cancelled history state and the place count return to two. Explain cancellation can be repeated safely.
6. **2:25–3:00 — Evidence and limits.** Run `npm test` and point out zero-capacity, simultaneous final-place, malformed-input, duplicate, and restart checks. State that JSON storage supports one local server process; multi-worker use needs a transactional database. No public hosting or real user data.

This is a recording outline, not a claim that a video has been recorded.
