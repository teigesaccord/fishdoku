## Why

Some daily puzzles, especially Deep Water ones, are too hard for some players, and right now the only options are to grind or give up. Mlee Mode is an opt-in assist for one puzzle. It hides the timer and rules out impossible cells for the player. In exchange, that puzzle gives no fish, so the aquarium still only holds fish earned by solving without help.

## What Changes

- Add a **Mlee Mode toggle** that applies to one puzzle, identified by mode and date. Every puzzle starts with it off. Classic and Deep Water on the same date have separate toggles, and so does each date.
- **Before the first solve, turning it on is one-way.** Turning Mlee on asks for confirmation that this puzzle will not earn a fish. After that, it can't be turned off for that puzzle, and Clear does not undo it.
- **After the first solve, the toggle is free.** Whether the puzzle was solved normally or with Mlee, the player can switch Mlee on and off for replay, and doing so never changes the fish or the recorded solve.
- **Automatic rule-out**: while Mlee is on, every cell that a placed fish makes impossible is shown crossed off. In Classic that is the fish's row, column, pond and 8 neighbours. Deep Water also adds the pillar cell and the cells beside it, above it and below it in the other layer. These marks are worked out from the fish on the board. They are not stored, they look different from the player's own marks, and they disappear when the fish that caused them is removed.
- **Timer and par hidden** while Mlee is on.
- **A puzzle where Mlee was turned on before its first solve earns no fish.** This includes the backfill that currently gives a fish to any solved board that has none. The win screen, share text and solved marker in the date bar show a solve with Mlee as solved, with no time, par result or species.
- Help text explains Mlee Mode.

## Capabilities

### New Capabilities
- `mlee-mode`: the Mlee toggle and its rule that once turned on before a solve it stays on, keeping that setting per mode and date, the automatic rule-out (Classic and Deep Water), hiding the timer and par, the confirmation, and the help text.

### Modified Capabilities
- `board-interaction`: the win screen, share text and solved indicator get versions for a solve with Mlee, and Clear keeps the record that Mlee was turned on.
- `aquarium-collection`: a fish is earned only by a solve without Mlee, and the aquarium count matches solves without Mlee, not every solved puzzle.
- `par-scoring`: par is not shown while playing, and no par result is given, when Mlee is on.
- `daily-puzzle`: the puzzle label leaves out par when Mlee is on.
- `deep-water-play`: the Deep Water win and share text for a solve with Mlee, and the automatic rule-out's cross-layer and pillar cells.

## Impact

- `src/storage.ts`: the stored board gains two optional fields. One is a permanent "earns no fish" flag, set when Mlee is turned on before the first solve. The other records whether Mlee is on right now. Both are optional when reading, so existing saves load unchanged.
- `src/app.ts`: `ensureFish()`, the solved-board backfill in `load()`, `checkWin()` and `clear()` must respect the "earns no fish" flag. The timer display and header model must hide time and par when Mlee is on.
- `src/core/`: a new pure function per rule set that returns the cells ruled out by the fish placed so far (Classic and Deep Water).
- `src/ui/board.ts`, `src/ui/deep-board.ts`: draw the automatic marks so they look different from the player's own.
- `src/ui/header.ts`, `src/ui/win.ts`, `src/ui/help.ts`, `src/ui/theme.css`: the toggle, its confirmation, the win and share text for a solve with Mlee, and the help section.
- The puzzle generator, launch dates and the aquarium storage format are unchanged.
