> Foundation reference (v0.0.1). This document preserves the original rules discussion and planning status. See [Current implementation](IMPLEMENTATION.md) for what is now built, first-build decisions and remaining work.

# Animation brief

**Status:** proposed effects supporting confirmed gameplay. No production animations exist; durations, assets and rendering technology are undecided. The earlier freeze demo was a visual concept only.

| Trigger | Proposed treatment |
|---|---|
| Round start | Shuffle and deal cards toward each seat |
| Draw | Smooth lift and private flip toward the drawing player |
| Replacement | Old and new cards exchange positions |
| Valid match | Fast flight to discard with subtle glow |
| Incorrect match | Shake/red flash, public reveal, return, penalty card arrival |
| Jack | Golden eye cue and private timed peek |
| Queen | Two cards rise and cross the table blindly |
| King | Public flip with spreading frost and persistent ice border |
| Dutch | Dim table and dramatic DUTCH announcement |
| Failed Dutch | Red shockwave and 2x multiplier |
| Successful Dutch | Gold celebration |
| Last card removed | Distinct zero-card round-end celebration |
| Results | Reveal hands and count points onto scoreboard |

## Proposed delivery constraints

Animations follow accepted state and never determine action priority. Do not lock matching while effects play. Persistent frozen styling must remain readable and distinguishable without color alone. Never expose hidden faces on other clients. Cancel obsolete effects cleanly when a round ends, a target disappears or a reconnect snapshot arrives. Reduced motion should retain clear state changes without large travel, flashes or particles. Audio is optional and adjustable; timing and sound design require later approval.

