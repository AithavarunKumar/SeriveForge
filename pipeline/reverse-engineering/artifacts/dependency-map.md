# Dependency Map

## Backend direct dependencies

| Group/artifact | Observed version | Evidence |
|---|---|---|
| org.springframework.boot:spring-boot-starter-parent | 3.2.5 | `backend/pom.xml:7-11` |
| org.springframework.boot:spring-boot-starter-web | inherited by parent | `backend/pom.xml:21-24` |
| org.springframework.boot:spring-boot-starter-validation | inherited by parent | `backend/pom.xml:25-28` |
| org.springframework.boot:spring-boot-starter-test | test scope, inherited version | `backend/pom.xml:29-33` |

## Frontend dependencies

| Package | Manifest range | Evidence |
|---|---|---|
| @angular/animations | ^17.3.0 | `frontend/package.json` |
| @angular/common | ^17.3.0 | `frontend/package.json` |
| @angular/compiler | ^17.3.0 | `frontend/package.json` |
| @angular/core | ^17.3.0 | `frontend/package.json` |
| @angular/forms | ^17.3.0 | `frontend/package.json` |
| @angular/platform-browser | ^17.3.0 | `frontend/package.json` |
| @angular/platform-browser-dynamic | ^17.3.0 | `frontend/package.json` |
| @angular/router | ^17.3.0 | `frontend/package.json` |
| rxjs | ~7.8.0 | `frontend/package.json` |
| tslib | ^2.3.0 | `frontend/package.json` |
| zone.js | ~0.14.4 | `frontend/package.json` |

## Component relationships

- Angular components call Spring REST APIs only through `TechnicianService` or `ReservationService`: `frontend/src/app/technician-calendar/technician-calendar.component.ts:12-62`, `frontend/src/app/parts-reservation/parts-reservation.component.ts:1-145`, `frontend/src/app/services/*.ts`
- Controllers inject service/store; no JPA repository layer exists: `backend/src/main/java/com/serviceforge/controller/**`, `backend/src/main/java/com/serviceforge/data/MockDataStore.java`
- `MockDataStore` is shared process memory and seed state resets on restart: `backend/src/main/java/com/serviceforge/data/MockDataStore.java:21-58`
