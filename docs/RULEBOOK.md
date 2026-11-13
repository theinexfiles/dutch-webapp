# Classic Dutch — Official Rules v1.0

## 1. Game setup
- 2–6 players.
- One standard 52-card deck without Jokers.
- Each player receives four face-down cards.
- Nobody may view their cards before starting.
- The remaining cards form the middle pile.
- The discard pile starts empty.
- The first starting player is randomly selected.
- The starting player rotates each subsequent round.

## 2. Card values

| Card | Points |
|---|---:|
| Ace | 0 |
| 2–10 | Face value |
| Jack | 11 |
| Queen | 12 |
| King | 13 |

Suits do not affect card values or matching.

## 3. Taking a turn
At the beginning of their turn, a player may:
- Draw from the middle pile.
- Draw the top card from the discard pile.
- Call Dutch.

A card drawn from the middle pile can be used to replace an unfrozen card, discarded face up, or used as a power-up if eligible.

A card taken from the discard pile must replace an unfrozen card and cannot activate a power-up.

Drawing a card removes the opportunity to call Dutch until the player's next turn.

## 4. Power-ups

Power-ups only activate when drawn normally from the middle pile.

The power-up card enters the discard pile before its ability is performed. Using a power-up consumes the player's turn.

**Jack — Peek**
- Privately view one of your face-down cards.
- Default viewing duration: 5 seconds.
- Configurable duration: 1–10 seconds.
- The card automatically returns face down.

**Queen — Swap**
- Blindly exchange two unfrozen cards belonging to different players.
- The player activating the Queen does not need to participate in the swap.

**King — Freeze**
- Freeze one unfrozen card belonging to an opponent.
- The frozen card becomes permanently face up for everyone to see.
- It cannot be replaced, swapped or discarded through matching.
- It continues to count towards the player's score.
- There is no limit to how many cards can be frozen.

Players with all cards frozen can still draw from the middle pile and use eligible Queen and King abilities.

An ability is unavailable when there are no eligible targets.

## 5. Matching
- Players can discard any number of their own unfrozen cards matching the rank of the topmost discard card.
- Matching is allowed during anyone's turn.
- Matching does not consume a turn.
- Multiple players may match the same rank while it remains on top of the discard pile.
- Players may match cards they have discarded themselves.
- Cards belonging to opponents cannot be matched.
- Matching a power-up card does not activate its ability.
- Matching remains available while power-ups are being performed.
- The first valid action accepted by the server takes priority.

## 6. Incorrect matching
- If any selected card does not match, the entire attempt fails.
- All selected cards are revealed to everyone and returned to their original positions.
- The player receives one additional unknown card from the middle pile.
- If it is their turn, their turn immediately ends.
- Any pending drawn card is discarded and unfinished power-up cancelled.
- The player loses matching privileges until their next turn begins.
- An incorrect match outside their turn does not cause them to skip their next turn.

Outdated actions caused by simultaneous gameplay or network delays are cancelled without penalties.

## 7. Calling Dutch
- Dutch can only be called at the beginning of the player's turn, before drawing.
- Matching before drawing does not remove this opportunity.
- Calling Dutch immediately ends the round.
- All hands are revealed and scored.
- A successful caller receives their actual card total.
- An unsuccessful caller receives double their card total.
- A caller who ties for the lowest score is successful.

## 8. Automatic round ending
- A player who successfully discards their last card immediately ends the round and scores zero.
- All other players receive their respective card totals.
- A pending power-up is cancelled when the round ends.
- When the middle pile runs out, shuffle the discard pile except its top card to create a new middle pile.
- If replenishment is impossible, end and score the round without a Dutch penalty.

## 9. Scoring and rounds
- Scores accumulate across all rounds.
- The lowest cumulative score leads the game.
- There is no fixed round limit.
- The admin starts subsequent rounds.
- The entire deck is collected and shuffled between rounds.
- The admin can end the game between rounds.
- The player with the lowest cumulative score wins.
- Tied overall scores result in a shared victory.

## 10. Multiplayer
- Private rooms with join codes.
- Custom player nicknames.
- No mandatory account registration.
- Optional turn timer.
- Disconnected players may reconnect.
- Mid-game arrivals may spectate.
- Admin privileges transfer if the admin leaves.
- Game rules cannot change after the game starts.

## 11. Game modes
**Classic Dutch:** The official rules above.

**Custom Dutch:** The host can customize available rules and gameplay settings before starting.

## 12. Confirmed clarifications from the preceding discussion

- Matching requires a nonempty selection and explicit confirmation before revealing cards; one card is enough.
- Positions of remaining cards stay fixed after removal. A penalty card occupies a new position face down.
- Jack cannot target a frozen face-up card and is unavailable if all your cards are frozen.
- If a selected target disappears, select another. If no eligible targets remain, the pending ability ends without effect.
- Matching the rank of an activated power-up does not cancel that ability.
- A card matched during its Jack peek ends that peek.
- Outdated selections caused by swaps are cancelled and require reselection.
- An all-frozen hand cannot draw from the discard pile because replacement is impossible.
- Reaching zero hand cards ends the round immediately even when holding a drawn card; that player's hand score is zero.
- Multiple players with zero points each receive zero.
- An incorrect match by a non-active player does not cancel the active player's power-up or discard the active player's drawn card.

The preceding conversation confirms the zero-hand outcome but does not settle how to dispose of or score every other pending drawn card at round end. See [open questions](OPEN_QUESTIONS.md). No extra final turn occurs after Dutch.

