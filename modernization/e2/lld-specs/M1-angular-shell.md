# LLD M1 — Angular Shell

## Responsibility
Compose the technician and parts-reservation screens in the existing Angular bootstrap/module.

## APIs and integrations
No direct HTTP calls; bootstrap and root template integration only. Evidence: `app.module.ts:1-26`, `app.component.html:1-6`.

## Data ownership
Owns no domain data; owns only application composition state.

## Internal components
AppModule, AppComponent.

## Dependencies
M2, M3 and Angular core modules.

## Routed module trace
Automated transform. Tasks: T-MOD-009. Stories: ST-009.
