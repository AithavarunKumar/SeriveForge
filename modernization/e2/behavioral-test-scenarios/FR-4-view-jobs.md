# FR-4 — View Jobs

## AC reference
TARGET-AC-009.

## Given
Jobs exist in the in-memory store and an unknown ID is supplied.

## When
GET `/api/jobs` and GET `/api/jobs/{id}`.

## Then
Collection/existing ID return 200; unknown ID returns 404.

## E1 parity anchor
Locked regression baseline; no Spring HTTP test currently in baseline. `JobController.java:20-27`.

## Legacy probe
Direct `MockDataStore.findJob` and future controller HTTP probe.
