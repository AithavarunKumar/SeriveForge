# Technology Context

| Dimension | Observed context | Evidence |
|---|---|---|
| Backend language/runtime | Java 17 | `backend/pom.xml:12-18` |
| Backend framework | Spring Boot 3.2.5 | `backend/pom.xml:7-11` |
| Web/API | Spring MVC REST with Jakarta validation | `backend/src/main/java/com/serviceforge/controller/**`, `backend/src/main/java/com/serviceforge/dto/**` |
| Frontend | Angular 17.3 and TypeScript 5.4 | `frontend/package.json:10-27` |
| Persistence | In-memory `MockDataStore`; no real database/JPA dependency | `backend/src/main/java/com/serviceforge/data/MockDataStore.java:12-28`, `backend/pom.xml:20-32` |
| Runtime configuration | Spring application name and port 8080; CORS origin localhost:4200 | `backend/src/main/resources/application.properties:1-4` |
| Deployment evidence | No container, Kubernetes, or CI manifest found in source roots | NEEDS-EVIDENCE |
