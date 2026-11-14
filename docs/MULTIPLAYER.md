> Foundation reference (v0.0.1). This document preserves the original rules discussion and planning status. See [Current implementation](IMPLEMENTATION.md) for what is now built, first-build decisions and remaining work.

# Multiplayer requirements

## Confirmed

- 2–6 players, private rooms and join codes.
- Custom nicknames; no mandatory account registration.
- Optional turn timer; off by default in the accepted lobby recommendations.
- Disconnected players may reconnect.
- Mid-game arrivals spectate only.
- Admin transfers if admin leaves.
- Rules lock after game starts. Admin starts later rounds and ends the game between rounds.
- First valid server-accepted action wins competing interactions; stale requests are cancelled without penalty.

## Proposed technical direction

An authoritative room server should own hidden cards, draws, validation, timers, event order and scoring. Send each player only permitted private information; spectators receive public information. Reconnect should restore an authorized seat and current state without leaking hands. These recommendations do not select a framework, transport, backend, database, deployment provider or authentication implementation.

## Unresolved before implementation

Timeout behavior and timer coverage; reconnect grace period and seat ownership; permanent departures; pause versus continue; abandoned rooms; admin succession order; whether temporary disconnect transfers admin; room-code lifetime and collision handling; spectator admission in subsequent rounds; persistence/recovery after server failure; abuse controls and hosting costs. See OPEN_QUESTIONS.md. Do not silently invent a bot, forfeiture, auto-discard or skipped-turn policy.

