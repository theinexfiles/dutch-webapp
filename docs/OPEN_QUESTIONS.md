> Foundation reference (v0.0.1). This document preserves the original rules discussion and planning status. See [Current implementation](IMPLEMENTATION.md) for what is now built, first-build decisions and remaining work.

# Open questions

These are explicitly unresolved and must not be presented as official rules.

| Area | Decision needed |
|---|---|
| Optional timer | Allowed durations, which phases are timed, expiry action, interactions with matching/peek and reconnect |
| Disconnect | Grace period, seat recovery, permanent departure, abandoned room, fewer than two players and score treatment |
| Admin transfer | Successor selection and temporary disconnect behavior |
| Pending draw at round end | Zero-hand player scores zero as confirmed; where their pending card goes and how another player's pending draw is counted/disposed of are not settled |
| Exhaustion timing | Refill immediately on empty pile or on next draw demand? What if the last draw is pending? |
| Penalty exhaustion | If no penalty card can be supplied, exact ordering of reveal, turn termination, round ending and scoring |
| Event ordering | Atomic action boundaries for replacement, discard, penalty draw and exhaustion; accepted server order is confirmed, wire protocol is not |
| Turn order | Initial seating/direction and starter rotation when seats depart |
| Reconnect privacy | Recovering an active peek and the configured time remaining |
| Spectators | Eligibility to take a seat in a later round versus only a later game |
| Custom mode | Approved controls, ranges, validation and supported combinations |
| Cosmetics | Final themes/skins, launch quantity, local versus shared selection and artwork pipeline |
| Technology | Frontend, server, transport, persistence, identity, deployment and operational requirements |

Record decisions with user approval and update the relevant document. Preserve Classic rules unless an explicit rule revision is approved.

