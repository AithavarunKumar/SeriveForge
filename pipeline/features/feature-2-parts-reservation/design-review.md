# Design Review — Feature 2: Parts Reservation

**Reviewer:** AI assistant (Claude Sonnet 4.6). This review was produced by an AI
assistant, not a human peer. It represents structured self-review of the architecture
decisions in `architecture-adr.md`.

---

## Scenario Walkthrough

| # | Scenario | Expected outcome | ADR covers it? |
|---|---|---|---|
| S1 | Two valid requests compete for the last available part | Exactly one succeeds (`201`); the other returns `409`. Stock never goes negative. | Yes — `synchronized createReservation()` serializes both; loser sees stock = 0. |
| S2 | No stock available | No reservation created; caller receives `409` with an `ApiError` body. | Yes — critic check rejects before any write; stock unchanged. |
| S3 | Same `requestId` submitted twice | First call creates the reservation (`201`); second call returns the existing record (`200`). Stock decremented once only. | Yes — `requestId` lookup at entry to `createReservation()`. |
| S4 | Reservation released twice | First release succeeds (`200`, status → `RELEASED`, stock restored). Second call returns `409`; stock not restored again. | Yes — status check in `releaseReservation()` guards the transition. |
| S5 | Job notes attempt bypass, or critic rejects / is unavailable | Reservation not finalized. Critic always runs; unexpected exception treated as rejection (fail-safe). Job notes have no effect on critic outcome. | Yes — critic runs before any write; fail-safe on exception explicitly stated. |

---

## Review Findings

**Finding 1 — Critic exception path was unspecified (resolved)**

The initial ADR draft described only the case where the critic *rejects* (returns a
validation failure). It did not state what happens if the critic throws an unexpected
runtime exception. Without a defined behaviour, an implementation could silently swallow
the exception and proceed with stock decrement.

*Improvement applied to `architecture-adr.md`:* Added "If the critic throws an unexpected
exception, treat it as a rejection — do not finalize the reservation, do not decrement
stock." This closes the gap.

**Finding 2 — `userId` field has no validation contract (open question)**

The data model includes `userId` but the boilerplate has no authentication layer. The
ADR now documents this as an assumption (plain string, not validated), but the team
must decide before implementation whether `userId` is required, optional, or omitted
from this feature entirely. Leaving it unresolved risks inconsistent request shapes
across future features.

*Action:* Add to `requirements.md` open questions list before developer-agent starts.

---

## Improvement Made to architecture-adr.md

Added the following sentence to the **Reservation critic** section:

> "If the critic throws an unexpected exception → treat as rejection (fail-safe),
> reservation not created, stock not decremented."

---

## Final Review Status

**Ready** — with the two findings above acknowledged.

The five design scenarios are covered by the architecture decisions. Finding 1 has been
resolved in the ADR. Finding 2 is documented as an open question and must be resolved
before the developer-agent begins T2.
