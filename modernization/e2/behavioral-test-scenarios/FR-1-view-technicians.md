# FR-1 — View Technicians

## AC reference
TARGET-AC-003; legacy GET 200 behavior.

## Given
The in-memory store has technicians Jordan, Priya and Sam.

## When
GET `/api/technicians` is called and the Angular shell initializes.

## Then
The API returns 200 and technician id/name/region values; the UI renders and selects the first technician.

## E1 parity anchor
`pipeline/reverse-engineering/artifacts/regression-baseline.md` — Angular build only; no technician component spec currently. `TechnicianController.java:17-22`, `MockDataStore.java:31-35`.

## Legacy probe
`TechnicianController.java` list endpoint; Angular `TechnicianCalendarComponent.ngOnInit`.
