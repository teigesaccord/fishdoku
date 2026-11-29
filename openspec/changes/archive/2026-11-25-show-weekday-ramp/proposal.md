## Why

Every calendar day already has a puzzle — `WEEKDAY_SIZE` in `src/core/daily.ts` covers Sunday through Saturday, so Saturday is a 9x9 and Sunday is an 8x8. Nothing is missing, but nothing says so. The header label reads `Puzzle #6 · 2026-11-21` with no weekday, and "How to play" says only "There's a new puzzle every day" without ever mentioning that sizes change by day of the week. A player who hits an 11x11 on Friday and then a 9x9 on Saturday reasonably reads the weekend as a lesser, optional puzzle and may skip it — which loses days from the archive and, once the aquarium exists, loses fish.

This change makes the existing ramp visible instead of adding puzzles that already exist.

## What Changes

- The puzzle label now names the weekday alongside the date and puzzle number, so the day's identity is visible while playing.
- "How to play" gains a daily-puzzle section stating that **every** day of the week has a puzzle, including Saturday and Sunday, and showing the weekday size ramp as a table.
- The Deep Water label gains the same weekday for consistency, even though its size never varies.
- No puzzle generation, sizing, numbering, URLs or saved boards change. `WEEKDAY_SIZE` is left exactly as it is, so every dated puzzle stays byte-for-byte identical and the pinned snapshot tests must stay green.
- No new capability: this is a readability fix to existing behavior that `daily-puzzle` already specifies.

Out of scope, planned as later changes: retuning the weekend sizes (would need a versioned size table with a `from` date so past puzzles never change size), and any second or bonus puzzle per day.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `daily-puzzle`: the puzzle label now names the weekday, and the help screen must explain that every day has a puzzle and what the weekday size ramp is.
- `deep-water-play`: the Deep puzzle label now names the weekday too.

## Impact

- `src/ui/header.ts`: the `sub` line gains the weekday; `HeaderModel` gains no new field, since the weekday derives from the date already in the model.
- `src/ui/help.ts`: a new paragraph and table in the existing "Daily puzzle" section.
- `src/core/daily.ts`: read-only reuse of `weekdayOf`. A weekday *name* helper may be added here or kept in `src/ui/`; the size table is untouched.
- Tests: `src/ui/header.test.ts` and `src/app.test.ts` assert the new label text; `src/ui/help.test.ts` asserts the ramp section exists. The pinned generator and `daily.test.ts` size-table tests must pass unchanged.
- **Sequencing:** `aquarium-collection` also modifies the `daily-puzzle` "Puzzle label" requirement to add a par time. Whichever of the two changes archives second must write its delta against the other's result, so the final label carries the date, puzzle number, weekday and par. See `design.md` for the reconciliation.
