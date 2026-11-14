# Current implementation — Dutch v0.1

Updated 14 November 2026. The playable source is in [webapp/](../webapp/). The original Classic Dutch v1.0 rulebook remains the rules baseline.

## Playable build

[Open the private game](https://dutch-royal-table-inex.beneficialpatio4.chatgpt.site).

Implemented: Classic turn flow, drawing/replacing/discarding, matching and penalties, Jack peek, Queen blind swap, King freeze, immediate Dutch calls, round results and cumulative scores. Includes practice bots, 2–6-player code rooms, guest nicknames, host controls, mid-game spectators and seat reconnection. Hosted room state uses D1 with revision-checked writes. Browser polling updates the table; this is not a WebSocket implementation.

Royal Room, Neon District and Lagoon table appearances and Heritage/Midnight card backs are implemented as CSS styles. Card movement follows draw, discard, replacement and swap positions. Idle polling no longer rebuilds unchanged tables; hover highlights without lifting. A replacement travels face down for its entire flight, avoiding a visible face being carried to its hand slot. Reduced motion and optional card sounds are available.

## First-build choices, still open to revision

- Timer defaults off; options are 15/30/60 seconds. Expiry draws and discards when no draw is pending, discards a pending middle draw, replaces the first eligible card for a pending discard draw, or cancels an unfinished ability. An active Jack peek is allowed to finish.
- Pending drawn cards are discarded unscored at round end. The confirmed empty-hand player scores zero.
- Deck exhaustion is checked when a middle or penalty draw is requested. Refill retains the top discard; impossible refill ends the round.
- Temporary disconnects retain the seat. Explicit Leave assigns a bot and transfers host to another remaining human. With the timer off, a disconnected active seat can hold up play until it reconnects.
- Rooms expire 24 hours after creation. Mid-game arrivals remain spectators for that game.
- Appearance preferences are local to each browser. Room rules are fixed once created; Custom Dutch rule variants remain future work.

The Site is owner-private. A room code alone does not grant access to the hosted Site; friends need Site access. The game itself supports guest seats without requiring its own registration.

## Run and verify

Use Node 22.13+ and npm, from webapp/:

```sh
npm run install:ci
node scripts/local-game.mjs
```

The local preview is http://127.0.0.1:5173. Its room state is memory-only and resets when the preview process restarts. Hosted rooms use the D1 binding declared in the hosting manifest. Production build: `npm run build`. Tests: `node --test tests/*.test.js` (30 passing).

The repository includes the hosting integration, lockfile and generated database migration. Installed dependencies, local tool downloads, room data, credentials and generated build archives are excluded. Hosting source commit corresponding to the latest verified deployment: `d0454010fc3b3f220a29ffd4a10098b5943075c0`.

## Remaining work

Broader multi-device and latency testing, refinements from player feedback, approved custom-rule variants, and further visual polish. The foundation's visual concepts and unresolved questions are retained for reference; implemented behaviors above are first-build choices rather than new user-approved rules.
