## Context

See `proposal.md` - Why. The relevant current state:

- `core/daily.ts` already has `weekdayOf(date)` (0=Sun..6=Sat) and `WEEKDAY_SIZE = [8, 7, 8, 9, 10, 11, 9]`, and `puzzleSize(date)` composes them. The sizing behavior is already correct and already specified in `daily-puzzle`; only its visibility is missing.
- `ui/header.ts` renders `sub.textContent = "Puzzle #N · YYYY-MM-DD"` (or `Deep #K · ...`) from a `HeaderModel` that carries `date`, `number`, `solved`, `canPrev`, `canNext`, `mode`. `setTime` is the only per-tick write, so label work stays off the tick path.
- `ui/help.ts` has a "Daily puzzle" section with a single paragraph and no mention of sizes. It already has precedent for an ASCII block: `shadowExample()` builds a `<pre>` with a `figcaption`.
- `app.test.ts:89` and `app.test.ts:385` assert the label text exactly, so both must be updated in this change.

## Goals / Non-Goals

**Goals:**
- Make the weekday ramp observable in two places: the label while playing, and the help screen.
- Keep one source of truth for the ramp, so the help text can never drift from what `puzzleSize` actually returns.
- Prove nothing behavioral changed: the pinned generator snapshots and the `daily.test.ts` size-table test must pass untouched.

**Non-Goals:**
- Retuning `WEEKDAY_SIZE`. Changing weekend sizes would resize past puzzles and break the frozen-output contract; it needs a versioned size table with a `from` date, which is its own change.
- Adding a second or bonus puzzle per day.
- Any change to puzzle numbering, URLs, saved boards or share text.

## Decisions

### Weekday names come from a core helper, not a UI string table

Add `weekdayName(date): string` next to `weekdayOf` in `core/daily.ts`, returning the English weekday for the same value `puzzleSize` already uses. `ui/header.ts` calls it with `model.date`.

*Alternatives:* a `weekday` field on `HeaderModel` — rejected, because it can disagree with `date` and adds a field to thread through `app.ts`. A string array local to `header.ts` — rejected, because `help.ts` needs the same names and two copies drift.

Deriving both the label's weekday and the board's size from one `weekdayOf` call means they can never disagree, which is what the "Ramp matches the puzzles actually played" scenario tests.

### The label gains the full weekday name, appended

`Puzzle #6 · 2026-11-21 · Saturday`, `Deep #2 · 2026-11-24 · Tuesday`. Full names, not `Sat`, so the help ramp and the label use identical wording and a player can match them by eye. The date format is unchanged so existing shared links and the share text keep working.

*Alternative:* abbreviate to three letters to save width — rejected for the matching reason above, and the label is allowed to wrap.

### The help ramp is rendered from `WEEKDAY_SIZE`, as an ASCII block

`help.ts` builds the ramp by iterating `WEEKDAY_SIZE` with `weekdayName`, producing a `<pre>` plus a `figcaption` naming Saturday and Sunday as ordinary days — the same shape as the existing `shadowExample()`. Nothing about the ramp is hardcoded prose.

*Alternative:* a hardcoded table in the help text — cheaper, but it silently goes stale the moment the ramp is retuned in a future versioned table, and the "matches the puzzles actually played" scenario would then be false.

### Archive this change before `aquarium-collection`

Both changes carry a MODIFIED `daily-puzzle` "Puzzle label" requirement, and a MODIFIED requirement replaces its target wholesale. If this change archives second, it would drop the par time that `aquarium-collection` added.

Order: `show-weekday-ramp` first (smaller, no new capability), then update `aquarium-collection`'s delta to carry the weekday too, so the final label is `Puzzle #N · date · weekday · par`. If the order is reversed instead, the reconciliation flips: this change's delta must add par to its own label requirement before it archives.

## Risks / Trade-offs

- **[Label overflows at 320 px]** → The label is a wrapping text node, not a fixed-width row; verify at 320 px, 360 px and 1280 px during implementation. If it proves too long, shorten by dropping the year in the *displayed* label only, never in URLs or share text.
- **[Existing exact-match label tests break]** → Expected and desired: `app.test.ts:89` and `:385` are updated in the same commit. The pinned generator snapshots and `daily.test.ts`'s size table must stay green and unedited — if they change, sizing was touched by mistake.
- **[Help ramp drifts from real sizes]** → The table is generated from `WEEKDAY_SIZE`; a test asserts each rendered row equals `puzzleSize` for a date on that weekday.
- **[A reader takes the ramp as a promise it can retune]** → The help text states sizes for the current ramp without implying future stability; the versioned-table mechanism in `daily.ts` already handles retuning without touching past dates.
- **[Weekday in the Deep label implies Deep sizes vary by weekday]** → The Deep label shows the weekday for calendar orientation only; `deep-water-play` keeps its "two 8 x 8 layers, whatever the day of the week" requirement, and a scenario pins that explicitly.

## Migration Plan

Purely additive UI text. No storage keys, no routes, no data shape changes, nothing to migrate. Deploy through the GitHub Pages workflow as usual. Roll back by reverting the commit; no user data is affected, and no puzzle changes size or number at any point.

## Open Questions

- Whether the label also shows the size (`· 9x9`). The board already shows it, and the label is the tightest space on the page; decide during implementation.
- Whether the help ramp is a `<pre>` block or a real `<table>`. The `<pre>` matches the site's ASCII style and the existing `shadowExample()` precedent; a `<pre>` is assumed here.
- Whether to name the ramp's shape in prose ("hardest on Fridays, easier at the weekend") or leave the table to speak for itself.
