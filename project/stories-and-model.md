# StudySwap project record

## User stories and rules

1. As a learner, I can browse the available peer sessions so I can choose a topic and time.
2. As a learner, I can view remaining places before I book.
3. As a learner using a fictional alias, I can reserve one place in an available session.
4. As a learner, I cannot create another active booking for the same session with the same alias (case-insensitive).
5. As a learner, I can cancel an active reservation; repeating cancellation does not release more capacity.
6. As a reviewer, I can restart the app and still see booking records.

## Data model

`Session(id, title, projectDay, time, capacity)` has many `Booking` records. `Booking(id, sessionId, alias, status, createdAt, cancelledAt)` references one session. Capacity is derived as `max(0, capacity - active booking count)`; it is not stored as a mutable counter. `status` is `active` or `cancelled`.

## Decisions and open questions

- Supplied times are treated as project days 8, 9, and 10 in the learner's declared local timezone. The UI labels them as project days because no calendar start date or timezone was supplied.
- Aliases are fictional and limited to 40 characters. No login or user identity is collected.
- If a later version supports multiple server processes, replace JSON storage with transactional SQLite/Postgres and enforce capacity atomically.
- Course-specific calendar date and timezone should be agreed before converting relative days to dates.
