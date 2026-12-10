# C4 Target-State Views

## Level 1 — System context

```mermaid
C4Context
    title ServiceForge target context
    Person(dispatcher, "Dispatcher", "Schedules jobs and reserves parts")
    System(serviceforge, "ServiceForge", "Field-service scheduling and parts reservation")
    Rel(dispatcher, serviceforge, "Uses")
```

Evidence: `pipeline/reverse-engineering/artifacts/functional-requirements.md` FR-1 through FR-9.

## Level 2 — Containers

```mermaid
C4Container
    title ServiceForge target containers
    Person(dispatcher, "Dispatcher")
    System_Boundary(sf, "ServiceForge") {
        Container(spa, "Angular SPA", "Angular 17", "Technician and reservation screens")
        Container(api, "Spring Boot API", "Java 17", "Scheduling and reservation bounded contexts")
        Container(store, "In-memory adapter", "MockDataStore", "Process-local legacy parity data")
    }
    Rel(dispatcher, spa, "Uses", "Browser")
    Rel(spa, api, "REST/JSON", "HTTP")
    Rel(api, store, "Read/write", "In-process")
```

## Level 3 — Components

```mermaid
C4Component
    title Target backend and frontend components
    Container(spa, "Angular SPA") {
        Component(shell, "M1 Angular Shell")
        Component(tech, "M2 Technician UX")
        Component(reserve, "M3 Reservation UX")
        Component(http, "M7 API Contracts")
    }
    Container(api, "Spring Boot API") {
        Component(scheduling, "M4 Scheduling API")
        Component(inventory, "M5 Inventory Reservation API")
        Component(store, "M6 In-memory Adapter")
        Component(contract, "M7 API Contracts")
    }
    Rel(shell, tech, "Composes")
    Rel(shell, reserve, "Composes")
    Rel(tech, http, "Uses")
    Rel(reserve, http, "Uses")
    Rel(http, scheduling, "Calls")
    Rel(http, inventory, "Calls")
    Rel(scheduling, store, "Owns Technician/Job views")
    Rel(inventory, store, "Owns Part/Reservation views")
```

C4 component names match the module IDs in `complexity-routing-table.md` and `lld-specs/`.
