# DUTCH v0.1 — Playable first build

Classic Dutch with practice opponents, private rooms, spectators, reconnecting seats, three table moods and two deck styles.

Run `npm run install:ci`, then `node scripts/local-game.mjs` for a local preview at http://127.0.0.1:5173. Local preview rooms are memory-only. Hosted rooms use D1. Run `node --test tests/*.test.js` for the rules and room tests.

First-build choices: timer off by default; optional 15/30/60-second turns auto-resolve safely; pending draws are discarded unscored at round end; draw exhaustion is checked when a card is requested. Temporary disconnects preserve seats. Explicit Leave assigns a bot and transfers host to the next remaining player. Rooms expire after 24 hours. These implementation choices remain open to revision.

The hosted preview is owner-private. Other people need Site access before they can use its room codes. Bots use only seen card information. Source rules are preserved in the parent GitHub repository docs.
