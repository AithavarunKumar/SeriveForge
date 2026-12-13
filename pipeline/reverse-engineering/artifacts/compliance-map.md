# Compliance Map

| Requirement area | Evidence | Status |
|---|---|---|
| Source accuracy | Every artifact claim uses source paths and line ranges or NEEDS-EVIDENCE | in progress |
| Legacy immutability | No frozen `backend/src/main` or `backend/src/test` files are designated for modification | enforced |
| Data protection | PII pattern fallback; no claim of full regulatory compliance | NEEDS-EVIDENCE |
| Access control | No authentication or authorization annotations/middleware found in controllers | observed; production controls NEEDS-EVIDENCE |
| Auditability | Reservation requestId/status fields exist; no immutable audit log found | partial evidence |
| Availability/SLO | No deployment or monitoring evidence found | NEEDS-EVIDENCE |
| Dependency governance | Direct Maven/Angular manifests inventoried; external CVE database unavailable | NEEDS-EVIDENCE |
