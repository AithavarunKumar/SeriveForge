# FR-9 — Reservation UI

## AC reference
TARGET-AC-006 and TARGET-AC-012.

## Given
The Parts Reservation component is initialized and a job/part/quantity is selected.

## When
A valid or invalid quantity is entered, reserve/release is clicked, or API errors occur.

## Then
Invalid quantity disables reserve; successful reserve/reset and retry requestId reuse work; loading, success, 404 and API error states remain visible.

## E1 parity anchor
23 Angular tests include Parts Reservation component/service specs. `parts-reservation.component.ts:20-145`, `parts-reservation.component.html:1-83`.

## Legacy probe
Existing Jasmine specs plus locked Angular build.
