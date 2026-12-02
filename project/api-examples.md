# Captured API examples

Run `npm start` and issue requests against `http://127.0.0.1:3000`. These examples are also asserted by integration test T15 in `npm test`, which uses a clean isolated seed.

## Fill, reject, cancel, retry

Make three requests, each returning `201 Created`:

```http
POST /api/bookings
Content-Type: application/json

{"sessionId":"S1","alias":"First Finch"}
```

Repeat with aliases `Second Finch` and `Third Finch`. Then:

```http
POST /api/bookings
Content-Type: application/json

{"sessionId":"S1","alias":"Fourth Finch"}
```

Captured refusal:

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":"Session is full"}
```

`GET /api/sessions/S1` still reports `booked: 3` and `remaining: 0`. Cancel one of the returned booking IDs:

```http
POST /api/bookings/{first-booking-id}/cancel
Content-Type: application/json

{}
```

The response is `200 OK`, the booking status is `cancelled`, and remaining capacity is `1`. Retry the exact `Fourth Finch` booking request; it returns `201 Created`. Active booking count is again `3`.

The integration test asserts the statuses and counts from the actual service process. IDs and timestamps vary per run.
