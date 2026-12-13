# LLD M7 — API Contracts

## Responsibility
Preserve DTO fields, validation, response status and ApiError shapes across frontend/backend boundaries.

## APIs and integrations
BookJobRequest, CreateReservationRequest and ApiError; all REST endpoints consume these contracts.

## Data ownership
Transfer-only shapes; no domain persistence.

## Internal components
DTO classes and HTTP response mappings.

## Dependencies
M2-M5. Evidence: `dto/BookJobRequest.java:5-43`, `dto/CreateReservationRequest.java:5-31`, `dto/ApiError.java:3-12`.

## Routed module trace
Automated transform; task T-MOD-001; stories ST-001–ST-009.
