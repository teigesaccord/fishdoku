# Fishdoku

An ad-free, fish-themed daily logic puzzle. Every day the site serves one
puzzle to everyone: a grid of ponds with fish hidden in it.

**Play:** https://teige.dev/fishdoku/

## How to play

Place exactly one fish `><>` in:

- every row
- every column
- every pond (each tinted region)

Fish can't touch each other, **not even diagonally**. Every puzzle has
exactly one solution.

Tap a cell to cycle it: empty → x (no fish here) → fish → empty. Drag from
an empty cell to cross off a run of cells; drag from an x to erase them. A
fish shown as `>x>` is breaking a rule.

The week starts easy and peaks on Friday:

| Mon | Tue | Wed | Thu  | Fri  | Sat | Sun |
| --- | ---- | ---- | ---- | ---- | --- | --- |
| 7×7 | 8×8  | 9×9  | 10×10 | 11×11 | 9×9 | 8×8 |

**Deep Water** is the harder daily: a tank of two stacked 8×8 layers,
surface and deep. Each layer follows the rules above, plus two more: no two
fish on the same pillar (one fish per spot across layers), and no
edge-to-edge touching between layers — a fish rules out a `+` shape in the
other layer. Neither layer can be solved on its own.

## Scoring and the aquarium

The clock runs while a puzzle is open. Each grid size has a par time; the
faster a solve beats par, the rarer the fish it earns — at or under half par
is the rarest. Every solve adds one fish to your aquarium (the tank page),
where they swim around until you arrange them. The share button copies a
Wordle-style result that never reveals fish positions.

## Development

Node 22, the version CI uses.

```sh
npm ci
npm run dev     # vite dev server
npm test        # vitest: pure-logic unit tests + jsdom app tests
npm run build   # typecheck + production build into dist/
```

## Layout

- `src/core/` — pure puzzle logic, no DOM: generators, solvers, rules, daily
  mapping, par times, species.
- `src/ui/` — rendering and input: board, deep board, aquarium, win and help
  overlays, theme.
- `src/app.ts` — wires core to ui behind a `ModeAdapter`.
- `src/storage.ts` — localStorage persistence with an in-memory fallback.
- `src/router.ts` — hash routing: `#/<date>`, `#/deep/<date>`, `#/tank`.
- `openspec/` — the specs and the change history (spec-driven workflow).

## Frozen contracts

Determinism is a compatibility contract. The v1 and deep-v1 generator
output, `LAUNCH_DATE` and `DEEP_LAUNCH_DATE` never change: a date must keep
serving the puzzle it always served. New generator behavior goes into a new
version with a later `from` date in `src/core/daily.ts`.

## Assets

`public/favicon.svg`, `public/icon-512.png` and `public/og-image.png` are
static, committed assets — no image pipeline, no build step. Regenerate the
PNGs by hand if the design changes.

## Deploy

Pushing to `main` runs the tests and publishes `dist/` to GitHub Pages
(`.github/workflows/deploy.yml`), served at https://teige.dev/fishdoku/.