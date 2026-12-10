# FR-5 — View Parts

## AC reference
TARGET-AC-010.

## Given
Seeded parts exist in the adapter and an unknown part ID is supplied.

## When
GET `/api/parts` and GET `/api/parts/{partId}`.

## Then
Known list/detail return 200; unknown ID returns 404.

## E1 parity anchor
Locked Angular build; no dedicated PartController test in baseline. `PartController.java:15-30`, `MockDataStore.java:53-57`.

## Legacy probe
Direct store and future HTTP contract probe.
