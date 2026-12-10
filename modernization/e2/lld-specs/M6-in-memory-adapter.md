# LLD M6 — In-memory Data Adapter

## Responsibility
Seed and isolate process-local Technician, Job, Part and PartReservation collections and identifiers.

## APIs and integrations
Java methods consumed by M4/M5 only; no external system.

## Data ownership
Technical process state for all legacy entities. Restart reset remains intentional.

## Internal components
MockDataStore collections and AtomicLong sequences.

## Dependencies
Spring component lifecycle/PostConstruct. Evidence: `MockDataStore.java:21-101`.

## Routed module trace
Strangler; tasks T-MOD-002; stories ST-002–ST-008.
