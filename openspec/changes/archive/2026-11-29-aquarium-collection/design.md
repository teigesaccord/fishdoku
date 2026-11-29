## Context

See `proposal.md` - Why. The current code shapes the approach:

- `core/daily.ts` already resolves `sizeFor(mode, date)` and keeps the frozen `v1` / `deep-v1` version tables and launch dates. Par must not touch any of that.
- `app.ts` already distinguishes the **official first solve** from replays: `checkWin()` sets `solvedMs` once and `clear()` never resets it. That is exactly the guard the aquarium needs.
- `storage.ts` wraps every `localStorage` access in try/catch with an in-memory fallback, and stores per-date boards as `{ cells, solved, elapsedMs, solvedMs }`. Boards solved before the timer existed load with `solved: true, solvedMs: null`.
- `router.ts`'s `parseHash` returns `{ mode, date }` and treats anything unparseable as today's Classic puzzle. `#/tank` must be carved out of that rule.
- `ui/header.ts` refreshes only the timer on each tick (`setTime`), so a par readout costs nothing per tick.
- `share.ts` builds the share text from a `ShareModel`; classic share text is not covered by any existing spec, so this change adds that requirement rather than modifying one.

## Goals / Non-Goals

**Goals:**
- Keep par and species scoring in `core/` as pure functions so the tier boundaries can be unit-tested without a DOM.
- Reuse the existing "official first solve" semantics rather than inventing a second notion of it.
- Make the aquarium append-only and idempotent, so no sequence of clears, replays, reloads or revisits can inflate or erase it.
- Leave every dated puzzle, URL, saved board and puzzle number byte-for-byte unchanged.

**Non-Goals:**
- A general "player profile" or stats/streak subsystem. The aquarium is one record; streaks stay a separate change.
- Any cross-player comparison. There is no backend, so par is a fixed table, not a percentile.
- Difficulty grading by deduction depth. Par keys off grid size only.
- A third entry in the `ModeAdapter` table for the tank page.

## Decisions

### Par is a pure table in `core/par.ts`, keyed by mode and size

```
PAR_MS: { classic: { 7: 60_000, 8: 90_000, 9: 120_000, 10: 180_000, 11: 240_000 },
          deep:    { 8: 360_000 } }
parFor(mode, date) = PAR_MS[mode][sizeFor(mode, date)]
```

`seedFor`, `versionFor`, `sizeFor`, both launch dates and both generator version tables are untouched, so `v1` and `deep-v1` output stays identical and the pinned snapshot tests must stay green.
*Alternatives:* deriving par from measured difficulty (solver depth) is a better proxy but needs a new classifier plus its own pinned snapshot, and it would make par drift whenever the classifier is tuned. A per-date par baked into the seed is pointless, since par does not vary by date.

### Tier comes from the ratio to par, not the seconds saved

```
tierFor(solveMs, parMs):
  solveMs <= 0.50 * parMs -> 4
  solveMs <= 0.75 * parMs -> 3
  solveMs <= 1.00 * parMs -> 2
  otherwise               -> 1
```

Ratios keep the reward fair across sizes: saving 20 seconds on a 7x7 is nothing, saving 20 seconds on an 11x11 is good. Absolute seconds saved would systematically reward big grids. Boundaries are inclusive at the top of each band, and the comparison is done in integer milliseconds.
*Alternative:* a per-size seconds-saved table - more tunable, but every size needs its own thresholds and the reward stops meaning "fast for this puzzle".

### Species are data in `core/`, art in `ui/`

`SPECIES: { mode, tier } -> { name, glyph }`, eight entries. Classic draws from a common set, Deep from a rarer set, so the same tier reads as a rarer fish in Deep without changing the tier math. Glyphs stay short enough to fit a tank cell at 320 px and differ by shape, not only color:

| Mode | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|------|--------|--------|--------|--------|
| Classic | `>-<` minnow | `><>` guppy | `>><>` goldfish | `<<>o>>` koi |
| Deep | `~-<` darter | `~><` angelfish | `>><>~` lionfish | `<<<>o>>>` dragon |

The Deep glyphs carry a `~` so the two sets read apart at a glance. Exact names and glyphs are a styling choice; the requirement that all eight differ by shape is pinned by a test.
*Alternative:* one shared species list with Deep fish bumped a tier - fewer glyphs, but it makes Deep's rarest tier unreachable and blurs the "Deep is harder" signal.

### The aquarium is one append-only record, written where `solvedMs` is first set

`storage.ts` gains `fishdoku:v1:aquarium`, holding `[{ mode, date, tier, timeMs, parMs }]`. The write goes in `app.ts`'s existing `checkWin()` branch that sets `solvedMs` for the first time, so "one fish per solve" is the same condition as "official first solve" and needs no new state:

```
if (solvedMs === null) { solvedMs = elapsedMs; aquarium.add(mode, current, tier, elapsedMs, parMs); }
```

Dedup is on `(mode, date)`, so the add is idempotent.
*Alternatives:* deriving the aquarium by scanning per-date board records saves storage but loses the solve's time and tier, which would re-derive species from whatever par table is current and break "Par result is stable for a solved puzzle". Separate keys per solved date would need key enumeration, which is awkward and unavailable when storage is blocked.

### Backfill for boards solved before the timer existed

Boards stored with `solved: true, solvedMs: null` never pass through `checkWin()`, so they would earn no fish. On load, if such a board has no aquarium entry for its `(mode, date)`, add one at tier 1 with `timeMs: null`. The dedup guard makes this run at most once per date.

### `#/tank` is a route kind, not a mode

`parseHash` checks for the exact segment `tank` **before** attempting date parsing, and returns a view discriminator alongside `{ mode, date }`. `redirectToAvailable()` must leave `#/tank` alone instead of rewriting it to today. `#/deep/tank` is not a route and falls through to today's Deep puzzle.
*Alternative:* treating the tank page as a third mode - rejected, because `ModeAdapter.setup` must generate a puzzle and return a cell count, and the tank page has neither; a fake zero-cell board would also collide with the storage length check.

### The tank view lives in `ui/tank.ts`, driven from `app.ts`

`app.ts` gains a view branch: on the tank route it hides the board containers, disables prev/next, and renders the collection; the "play today" control routes back to `#/<today>` or `#/deep/<today>` for the current mode. The board controllers keep their state, so returning to play does not regenerate the puzzle.

### The tank page is reached from controls, not only the URL

A player who cannot find `#/tank` cannot use the aquarium, so the puzzle page carries a permanent "Tank" control in the controls row (disabled while the tank page is open) and the win screen's earned-fish line is a button that closes the overlay and opens the collection. Both go through one `openTank()` that pushes `#/tank` with `pushState`, so the browser's back button returns to the date that was on screen, and neither writes a board record.
*Alternative:* URL-only access - rejected during implementation: the feature shipped undiscoverable, reachable only in the moment after a solve or by typing the hash.
*Alternative:* a link in the header sub line - rejected, that line already carries number, date, weekday and par and would crowd the mode switch at 320 px.

### Share text grows by extending the time line

The first line of the share text stays exactly as it is today, so already-shared posts keep resolving. The time line becomes `⏱️ 1:12 · 48s under par · koi`, and is omitted whole when `solvedMs` is null.

## Risks / Trade-offs

- **[A size-based par is a weak difficulty proxy]** → Accepted for this change: par is a single table in one file, retunable at any time. Because each fish's tier is stored at solve time, retuning never retro-changes an existing aquarium, and because par is not in the seed, it never changes a puzzle. Difficulty grading by deduction depth remains a separate change.
- **[Backfill double-adds fish for legacy solved dates on every load]** → The `(mode, date)` dedup guard makes the backfill idempotent; a test loads the same legacy date twice and asserts one fish.
- **[`#/tank` gets swallowed by the "malformed date shows today" rule]** → The exact-match check runs before date parsing, and `daily-puzzle`'s URL requirement is modified in the same change so the carve-out is specified, not just implemented.
- **[Species glyphs look alike at small sizes]** → A test asserts all eight glyphs are distinct; the tank page is checked at 320 px with a full aquarium during implementation.
- **[Storage blocked loses the aquarium between visits]** → Matches the existing `board-interaction` contract: the in-memory fallback keeps the current visit working and the game stays playable. The aquarium is a reward, not a save game.
- **[Untimed legacy solves get the common fish, which can read as punishing]** → Only affects dates solved before the timer shipped; the win screen and share text omit the par claim for them rather than showing a zero.
- **[Aquarium grows without bound]** → About 365 entries per mode per year, a few KB. No cap. If it ever matters, trim what is *displayed*, never the record.

## Migration Plan

Purely additive: one new storage key, one new route, new fields in existing models. No existing stored data is read differently, and no URL changes meaning. Deploy through the GitHub Pages workflow as usual. Roll back by hiding the tank route and the par readout - older builds simply ignore `fishdoku:v1:aquarium`, and fish earned during a rollback period are re-derivable only as tier 1, so roll back before announcing the aquarium if that matters.

## Open Questions

- Final species names and glyphs. Styling only; the specs require four distinct shapes per mode with Deep rarer than Classic.
- Whether tapping a fish navigates straight to that puzzle or shows its details and requires a second tap. The spec says "offers a link", so either satisfies it.
- ~~Whether the tank page groups Classic and Deep in two columns on desktop and stacks them on phones.~~ Settled by the `tank-swimming-order` change: one glass of water with both modes' fish swimming loose in it, the modes told apart by the counts and the tier readout above the glass.
