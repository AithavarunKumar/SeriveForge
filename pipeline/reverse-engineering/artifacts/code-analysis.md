# Code Analysis

## Persistence entities and fields

There is no ORM/persistence schema. `MockDataStore` holds in-memory collections of the following model objects.

| Entity | Fields and defaults/constraints | Evidence |
|---|---|---|
| Technician | id (final), name, region | `backend/src/main/java/com/serviceforge/model/Technician.java:3-28` |
| Job | id final, technicianId final, customerName final, startTime final, endTime final, status mutable (seeded SCHEDULED) | `backend/src/main/java/com/serviceforge/model/Job.java:5-48`; `MockDataStore.java:38-51` |
| Part | partId final, name final, stockQuantity mutable; seeded positive counts | `backend/src/main/java/com/serviceforge/model/Part.java:3-29`; `MockDataStore.java:53-57` |
| PartReservation | reservationId, jobId, partId, quantity, requestId final; status mutable ACTIVE/RELEASED | `backend/src/main/java/com/serviceforge/model/PartReservation.java:3-26`; `controller...:44-67,81-97` |
| ApiError | message final | `backend/src/main/java/com/serviceforge/dto/ApiError.java:3-12` |
| BookJobRequest | technicianId @NotNull, customerName @NotBlank, start/end @NotNull | `backend/src/main/java/com/serviceforge/dto/BookJobRequest.java:5-43` |
| CreateReservationRequest | jobId @NotNull, partId @NotBlank, quantity @NotNull @Min(1), requestId @NotBlank | `backend/src/main/java/com/serviceforge/dto/CreateReservationRequest.java:5-31` |

## Aggregate and transaction boundaries

- Job booking is a service transaction synchronized on `TechnicianAvailabilityService.bookJob`; it validates technician, overlap with a 45-minute travel buffer, then creates/saves a SCHEDULED job. Evidence: `...Service.java:56-75`
- Reservation reserve/release mutations are controller-level synchronized methods and mutate stock plus reservation state. Evidence: `PartReservationController.java:34-70,81-97`
- No database transaction boundary exists; process-local collections are the only persistence boundary. Evidence: `MockDataStore.java:21-28`

## Bounded contexts

- Scheduling: Technician, Job, booking and availability. Relationships: Technician 1→N Job, Job references Technician ID.
- Inventory reservation: Part, PartReservation, Job. Relationships: Reservation references Job and Part; job and part are aggregate lookups rather than JPA relationships.
- Shared UI shell/API facade: Angular app contains both capability components and service adapters.

## Business rules recovered from branches

1. A booking conflicts if request start is before an existing effective end (existing end + 45 minutes) and request end is after existing start: `TechnicianAvailabilityService.java:63-70`
2. Unknown technician is rejected as 404 via `IllegalArgumentException`: `TechnicianAvailabilityService.java:56-60`, `JobController.java:30-40`
3. Reservation requestId reuse returns the existing reservation first: `PartReservationController.java:36-41`
4. Unknown job/part returns 404; active reservation for job returns 409: `PartReservationController.java:43-58`
5. Insufficient stock returns 409; commit decrements stock: `PartReservationController.java:60-69`
6. Release restores stock once and changes status to RELEASED; re-release returns 409: `PartReservationController.java:81-97`

## Domain glossary

| Technical identifier | Business term |
|---|---|
| Technician | Field technician |
| technicianId | Assigned technician |
| Job | Field service work order |
| customerName | Customer/account name |
| startTime/endTime | Work-window start/end |
| TRAVEL_BUFFER_MINUTES | Post-job travel/transition buffer |
| Part | Inventory item |
| stockQuantity | Available on-hand units |
| PartReservation | Held inventory allocation |
| requestId | Idempotency key for a reservation attempt |
| status ACTIVE/RELEASED | Reservation lifecycle state |

## Verification set

Ten primary claims are listed in `claim-verification.md` and must be reopened against source by the independent validator.
