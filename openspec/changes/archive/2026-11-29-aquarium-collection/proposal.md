## Why

Solving a daily puzzle currently ends with a single win screen that is dismissed and forgotten, so nothing accumulates across days and there is no reason to return tomorrow. There is also no yardstick for a solve time: a 2:00 on a 7x7 and a 2:00 on an 11x11 read the same. A personal aquarium that gains one ASCII fish per solved puzzle, where the fish's rarity depends on beating that puzzle's par time, turns the archive into a collection and makes speed worth something without adding a leaderboard or a backend.

## What Changes

- Add a **par time** for every puzzle, taken from a fixed table keyed by grid size (Classic 7x7 through 11x11, Deep Water 2x8x8). Par is shown in the header while playing and in the win screen and share text afterwards.
- Add a **personal aquarium**: a persistent collection that gains exactly one ASCII fish per solved puzzle, identified by mode and date.
- Choose each fish's **species from a rarity tier** derived from how far the solve time was under par. Deep Water solves draw from a rarer species set than Classic solves at the same tier.
- Add a **tank page** at `#/tank` showing the whole collection, grouped by mode with counts per tier, where tapping a fish names the puzzle that earned it. It is reachable from a "Tank" control in the controls row and from the fish the win screen shows, so no player has to guess the URL.
- Add the par result and species to the **share text** for both modes.
- Add the aquarium and par rules to **"How to play"**.
- The fish is earned once, at the official first solve. Replaying a puzzle after a clear never adds a second fish, never upgrades an existing one, and never removes one.
- No breaking changes: existing Classic and Deep URLs, saved boards, puzzle generation and puzzle numbering are unchanged. `#/tank` is a new non-date route and must be exempted from the existing "malformed date shows today" rule.

Out of scope, planned as later changes: streaks and a stats page, difficulty grading by deduction technique, community or percentile-based par (needs a backend), PWA/offline install, aquarium export or shareable badge images.

## Capabilities

### New Capabilities
- `par-scoring`: The par time for a puzzle, how it is derived from grid size, how a solve time is compared to it, and the rarity tier that comparison yields.
- `aquarium-collection`: The persistent personal aquarium - which solves earn a fish, which species it gets, how it survives reloads and blocked storage, and the tank page that displays it.

### Modified Capabilities
- `board-interaction`: The win screen now also reports the par result and the fish added to the aquarium; the aquarium is part of what is persisted per date and mode.
- `daily-puzzle`: The puzzle label now shows the puzzle's par time, and the URL rules must exempt the new `#/tank` route from date parsing.
- `visual-style`: ASCII-only artwork now covers the aquarium and tank page, and the species glyphs must be distinguishable without color.
- `deep-water-play`: The Deep win screen and share text now carry the par result and the rarer Deep species.

## Impact

- `src/core/par.ts` and `src/core/species.ts`: new pure modules for the par table, the par-to-tier comparison and the species each tier awards; no change to `generator/v1.ts`, `deep/generator.ts`, `rng.ts`, `solver.ts` or the launch dates, so every dated puzzle stays byte-for-byte identical.
- `src/storage.ts`: a new `fishdoku:v1:aquarium` key holding the collection; existing per-date board keys are untouched.
- `src/router.ts`: a `#/tank` route alongside the date routes.
- `src/app.ts`: the aquarium entry is written once per official solve, through the existing `ModeAdapter`; the tank control and the win screen's fish both open the tank route.
- `index.html` and `src/main.ts`: a `#tank` container and a `#tank-btn` control in the controls row.
- `src/ui/`: win overlay additions, header par readout, a new tank view, species art in `theme.css`, help text.
- No new dependencies, no backend, no network calls. Still ASCII-only.
- Par is scoring, not generation: retuning the par table can never change a past puzzle, and because each fish's species is stored at solve time, it can never retroactively change an existing aquarium either.
