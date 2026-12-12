## Context

See proposal.md for why this change exists and specs/ for the behaviour. The current code paths this change has to handle:

- One board record per `(mode, date)`, `{ cells, solved, elapsedMs, solvedMs }`, under `fishdoku:v1:board:<date>` or `fishdoku:v1:deep:<date>`. Timing fields are already optional on read.
- `load()` in `src/app.ts` calls `ensureFish()` for **every** solved board. This is a backfill for boards saved before the aquarium existed, and it gives them a common fish.
- `clear()` resets `cells` and `solved` but keeps `solvedMs`, so a replay can't overwrite the official solve.
- Clear uses a two-tap "really clear?" confirmation stored in `clearBtn.dataset.confirm` with a timeout.
- `src/core/rules.ts` (`conflicts`) and `src/core/deep/rules.ts` (`deepConflicts`) are pure and have no DOM access.

## Goals / Non-Goals

**Goals:**
- No way to earn a fish for a Mlee puzzle, including through reload, backfill, clear or toggling.
- Automatic marks never change saved board cells.
- Old saves load unchanged.

**Non-Goals:**
- Making Mlee a third `Mode`. The `ModeAdapter` stays at two puzzle shapes.
- Smarter hints beyond the direct rules, such as pond-forced cells or deductions about which rows can still hold a fish.
- Any change to the generators, launch dates or the aquarium entry format.

## Decisions

### 1. Two fields: `forfeit` (permanent) and `assist` (current setting)

The board record gains two optional booleans:

```
{ cells, solved, elapsedMs, solvedMs, forfeit?, assist? }
```

- `forfeit`: this `(mode, date)` is a Mlee puzzle. It is set only when Mlee is turned on while `solvedMs === null` (never solved). After that, nothing clears it.
- `assist`: whether Mlee is on right now. When `forfeit && solvedMs === null`, it is held at `true`. Once the puzzle is solved, it can be switched freely.

Both default to `false` when absent, so old saves read as "never Mlee".

*Why not one flag?* A single `mlee` flag can't tell "a normal solve, now replayed with Mlee on" apart from "solved with Mlee". Free toggling after a solve would then either lose a real fish or give out a forfeited one. Two flags keep the earning question (`forfeit`) separate from the display question (`assist`).

*Alternative considered:* a separate save slot for Mlee progress (`fishdoku:v1:mlee:<date>`). We rejected it because the user chose a one-way lock that gives up that day's fish, so there is only one board per puzzle.

### 2. Only `forfeit` decides whether a fish is earned

`ensureFish()` returns `null` when `forfeit` is set, and it does this before the dedupe lookup and before `addFish`. Because the decision lives in that one function, `checkWin()` and the backfill in `load()` both get the rule without their own checks. Its return type becomes `AquariumEntry | null`, and callers (win model, share text, header) treat `null` with `forfeit` as "solved in Mlee Mode".

The aquarium storage format and `addFish` are unchanged. A Mlee puzzle simply never writes an entry.

### 3. `clear()` keeps `forfeit` and `assist`

`clear()` already keeps `solvedMs` on purpose. `forfeit` and `assist` go with it: the reset only touches `cells`, `solved` and the replay timer. This closes the "Mlee on, see the answer, Clear, solve normally" loophole.

### 4. Automatic marks are worked out from the fish, never saved

New pure functions sit next to the existing rule checks:

- `src/core/rules.ts`: `ruledOutBy(puzzle, board): Set<number>`. It returns every empty cell that shares a row, column or pond with a fish, or is one of a fish's 8 neighbours.
- `src/core/deep/rules.ts`: `deepRuledOutBy(puzzle, board): Set<number>`. It applies the same per-layer rule, plus the pillar cell and the four cells beside it in the other layer.

The adapter's `render(cells, date)` gets a third argument, `autoMarks: Set<number>` (empty when `assist` is off). The board views draw those cells with a separate class (for example `cell--auto`) that looks different from a hand-placed `ruled out`.

*Why derived rather than stored?* There is no fourth `CellState` and no change to the cell digit string. Removing a fish needs no bookkeeping, and when two fish rule out the same cell, it stays marked as long as either fish remains. Hand-placed marks remain exactly what the player tapped.

*Cost:* each render computes O(fish × N) work, at most 2 × 8 × 8 cells. That is negligible.

Tapping a cell with an automatic mark follows the normal cycle (empty → ruled out → fish). We don't add a special case. If the player places a fish where the rules forbid one, the existing conflict styling flags it.

### 5. The timer keeps running; only the display is hidden

The clock logic (`resumeClock`, `pauseClock`, `elapsedMs`, `solvedMs`) is unchanged. While `assist` is on, `renderTime()` and the header model hide the time and par.

*Why:* this is the smallest change to delicate timing code, and nothing reads the time of a Mlee puzzle, because `forfeit` makes every scoring, sharing and fish path skip it. *Alternative:* pause the clock while in Mlee. We rejected it because it adds clock states for no visible difference.

### 6. Toggle and confirmation in the header, reusing the two-tap pattern

The toggle sits in the header beside the timer, which it replaces visually while on. It appears on the puzzle page only, not the tank page. For an unsolved puzzle that is not yet a Mlee puzzle, the first tap shows a prompt like "Mlee on? No fish today. Tap again" and reverts after the same timeout Clear uses. The second tap sets `forfeit` and `assist` and saves. We will pull the two-tap helper out of the Clear code so both controls share it.

When the toggle is held on (`forfeit && solvedMs === null`), it is shown as on and disabled, with a title explaining why.

### 7. Win screen, share text and solved badge get a "solved in Mlee" variant

`WinModel` gains a `mlee: boolean`. When it is set, the win screen shows "Solved in Mlee Mode" with no time, par or fish. Share text uses the same flag: puzzle name, size, "solved in Mlee Mode" and link. Share text depends on `forfeit`, not `assist`, so a normal solve shares the same text whether Mlee is on now or not.

The header's solved badge gets a separate look for `forfeit` solves.

## Risks / Trade-offs

- [A future code path calls `addFish` without going through `ensureFish`] → Keep `ensureFish` as the only caller, and add a test that a reload of a solved Mlee puzzle leaves `readAquarium()` empty for that `(mode, date)`.
- [A future refactor of `clear()` resets the whole board record and loses `forfeit`] → Add a test: Mlee on, clear, solve, no fish.
- [Players turn Mlee on by accident and lose the day's fish] → The two-tap confirmation says what it costs. This is the deliberate trade-off the user chose over a separate save slot.
- [Automatic marks hide the player's own marks] → Hand-placed ruled-out cells keep their own style. Automatic marks are drawn only on *empty* cells.

## Migration Plan

No migration is needed. Both new fields are optional on read and default to `false`, so existing boards and aquarium entries behave exactly as before. To roll back, revert the change. Saved boards that contain `forfeit`/`assist` still parse, because `readBoard` ignores unknown fields. The only effect of a rollback is that the backfill would then give those boards a common fish.
