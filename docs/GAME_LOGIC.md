> Foundation reference (v0.0.1). This document preserves the original rules discussion and planning status. See [Current implementation](IMPLEMENTATION.md) for what is now built, first-build decisions and remaining work.

# Game logic and edge cases

## Confirmed behavior

Use RULEBOOK.md as the gameplay authority. Cards are identified by rank and suit, while only rank matters for matching. A frozen card is public, immovable for the round and included in scoring. Hidden cards start unknown; there is no starting peek.

### Turn flow

1. Begin turn and restore this player's matching privilege.
2. Before drawing, permit Dutch or one draw from an eligible pile. Matching is independent and does not remove the pre-draw Dutch option.
3. Middle draw: choose replacement, ordinary discard, or eligible J/Q/K power. A discard-pile draw must replace an unfrozen card and never grants a power.
4. Replacement moves the old card to the discard pile. Power activation puts its card on the discard pile before target resolution; matching stays available.
5. Resolve the chosen action and advance the turn unless the round has ended or an incorrect match already ended the turn.

### Matching validation

Confirm selected own unfrozen cards against the current top discard rank. Accept valid requests in server order. A successful multi-card match removes all selected cards. Any wrong rank makes the entire attempt fail: reveal all selected cards publicly, return them to their original positions, add exactly one unknown penalty card, and block matching until the player's next turn. During their own turn, discard their pending draw, cancel their unfinished ability and end their turn. Outside their turn, their next turn is not skipped.

Distinguish stale requests from wrong guesses. A changed discard or swapped/removed target invalidates an outdated request without penalty. Empty selections and illegal targets must not become card-revealing probes; exact rejection protocol remains a technical design task.

### Ability races

- Queen activation: discard Queen, keep swap pending, allow matching, then atomically exchange two eligible cards belonging to different players.
- A selected target removed by matching requires reselection. A stale selection changed by swapping is cancelled.
- If no targets remain, end ability without effect. Matching the activating rank leaves the original ability active and never creates a new ability.
- Jack reveals one own hidden card privately for the configured duration. Matching that card ends the peek.
- King publicly reveals and freezes one eligible opponent card for the rest of the round.
- Any accepted round-ending action cancels pending abilities. Later requests are cancelled without penalty.

### End conditions and scoring

Dutch is successful when caller total is less than or equal to every other total; otherwise double only caller total. Example: caller 8, opponent 8 => caller 8; caller 8, opponent 7 => caller 16. Last-card matching ends the round immediately with that player's zero hand total, including if they hold an unresolved draw. Others score their card totals. Empty draw pile is replenished from all discards except top; impossible replenishment ends scoring without Dutch penalty. Exact exhaustion checkpoint and pending-card disposition remain open.

All scores accumulate; no fixed round count. Random first starter, rotating subsequent starter. Admin starts next round or ends game between rounds. Shuffle all 52 cards between rounds. Lowest cumulative score wins; shared victory for ties.

## Proposed implementation approach (not selected architecture)

Use authoritative server validation with serialized room actions, stable card/slot IDs, action IDs, state versions and per-player private state. Keep presentation separate from authoritative state. Store only information each client may see. Revalidate targets at commit time and make swaps indivisible. Process scoring once per round and keep a complete card inventory across hands, pending draws and piles. These are engineering recommendations, not completed features.

## Future verification scenarios

Test all-frozen hands; J/Q/K with no targets; stale versus incorrect matches; mixed valid/invalid multi-card attempt; self-match; match during peek/swap/freeze; competing Dutch and last-card actions; matching lock reset; discard draw restrictions; recycled pile; exhausted penalty draw; scoring ties and cumulative scoring; reconnect hidden-information boundaries. Resolve OPEN_QUESTIONS.md before assigning expected results to unsettled cases.

