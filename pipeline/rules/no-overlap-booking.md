# Rule — No Overlapping Bookings

**Active from:** 2026-12-01
**Triggered by:** any change that modifies technician scheduling or job-booking logic.

## The rule

A technician must not be assigned two jobs whose time intervals overlap.

## Enforcement details

1. **Check full intervals, not just start times.** A conflict exists when:
   `newJob.start < existingJob.end && newJob.end > existingJob.start`
   Comparing only start times misses cases where a new job starts after an existing job starts but before it finishes.

2. **Preserve the 45-minute travel buffer.** The effective end time of any job is `job.end + 45 minutes`. Both the overlap check and any UI display must account for this buffer.

3. **Return a clear error.** When a conflict is detected the API must return `400` with an `ApiError` body that names the conflicting job, so the caller can surface it to the user.

## When this rule applies

Apply this rule whenever you:
- Add or modify a booking / scheduling endpoint.
- Change the `Job`, `Booking`, or `TechnicianAvailability` model fields that represent time.
- Refactor the availability-check service or any helper it calls.

## Origin

Introduced after Feature 1 (Technician Availability Calendar) shipped without end-time overlap detection. See `pipeline/decisions/feature-1-decisions.md` for context.
