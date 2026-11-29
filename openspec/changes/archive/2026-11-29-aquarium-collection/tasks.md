## 1. Guard what already works

- [x] 1.1 Confirm the pinned `v1` and `deep-v1` pond-layout snapshot tests exist and pass on the current code, adding any missing pinned literals for sizes 7-11; verify with `npx vitest run src/core/generator src/core/deep` before touching shared code
- [x] 1.2 Add a test pinning `sizeFor`, `numberFor` and `seedFor` for a fixed list of dates in both modes, so par work cannot shift the daily mapping; verify it passes on current code and stays green through every later task

## 2. Par and rarity tiers (pure core)

- [x] 2.1 Add `src/core/par.ts` with the `PAR_MS` table and `parFor(mode, date)` composed from `sizeFor`; verify unit tests assert each Classic size's par, that every Deep Water puzzle is 6:00, and that two dates of the same weekday share a par
- [x] 2.2 Add `tierFor(solveMs, parMs)` returning tiers 1-4; verify unit tests cover each band, the inclusive boundaries at 0.50, 0.75 and 1.00 of par, that equal ratios at different sizes give the same tier, that over par gives tier 1, and that an untimed solve yields no tier
- [x] 2.3 Add the `SPECIES` table mapping `(mode, tier)` to a name and ASCII glyph; verify unit tests assert all eight glyphs are distinct, that the Deep species differ from the Classic species at the same tier, and that tier order runs common to rare
- [x] 2.4 Verify par is scoring only: a test asserting `seedFor`, `versionFor`, `sizeFor` and both launch dates are unchanged, and that the pinned generator snapshots from 1.1 still pass

## 3. Aquarium storage

- [x] 3.1 Add the `fishdoku:v1:aquarium` key to `src/storage.ts` with the same try/catch and in-memory fallback as the board keys; verify `storage.test.ts` shows entries survive a simulated reload, Classic and Deep entries coexist, and blocked storage still reads back what was written in the same visit
- [x] 3.2 Add an append helper that dedups on `(mode, date)`; verify tests show adding the same `(mode, date)` twice leaves one entry, and the same date in both modes leaves two
- [x] 3.3 Verify the aquarium key never touches the per-date board keys: a test showing clearing a board leaves the aquarium entry, and clearing the aquarium leaves boards

## 4. Earning fish in the app flow

- [x] 4.1 Write the aquarium entry inside `src/app.ts`'s `checkWin()` branch that first sets `solvedMs`, using the solve's tier and par; verify `app.test.ts` shows a solve adds exactly one fish with the right tier, a replay after a clear adds none, and clearing a solved board keeps the fish
- [x] 4.2 Backfill boards stored with `solved: true` and `solvedMs: null` as a tier-1 fish with no time; verify a test loads such a date, gets one fish, loads it again, and still has one
- [x] 4.3 Add par to the loaded state and `HeaderModel` through the existing `ModeAdapter`; verify tests show the correct par for a Classic date and for a Deep date

## 5. Routing and the tank view

- [x] 5.1 Teach `src/router.ts` to match `#/tank` before date parsing and return a view alongside `{ mode, date }`; verify `router.test.ts` covers `#/tank`, that `#/<date>` and `#/deep/<date>` still resolve as before, that a malformed date still resolves to today's Classic puzzle, and that `redirectToAvailable` leaves `#/tank` intact
- [x] 5.2 Add the view branch in `app.ts`: on the tank route hide both board containers, disable prev/next, and offer a play-today control; verify app tests show no board is rendered, both controls are disabled, and returning to play restores today's puzzle with its saved progress untouched
- [x] 5.3 Verify opening `#/tank` never writes a board record: a test asserting the saved board for the previously viewed date is unchanged after visiting the tank page

## 6. UI

- [x] 6.1 Add `src/ui/tank.ts` rendering the collection in one tank with counts per mode and per tier, an empty-tank state, and provenance when a fish is tapped; verify tests assert counts match stored entries, tapping shows mode, date, puzzle number, solve time and par result, and an empty aquarium shows the play prompt
- [x] 6.2 Extend the win overlay to report the par result and the fish species earned; verify `win.test.ts` covers an under-par solve, an over-par solve, and an untimed solve that shows neither claim
- [x] 6.3 Add the par readout to `src/ui/header.ts`, rendered once per load rather than on each timer tick; verify `header.test.ts` shows par for both modes and that `setTime` still touches only the timer
- [x] 6.4 Extend `src/share.ts` with the par result and species on the time line, omitted entirely when `solvedMs` is null; verify `share.test.ts` covers Classic and Deep, keeps the existing first line and link format unchanged, and reveals no fish positions
- [x] 6.5 Add an aquarium and par section to `src/ui/help.ts`; verify `help.test.ts` asserts the section names par, the four tiers and one-fish-per-solve
- [x] 6.6 Add species art and the tank layout to `src/ui/theme.css`, legible in light and dark themes; verify by running `npm run dev` at 320 px, 360 px and 1280 px with a full aquarium that fish wrap without horizontal scrolling, every fish is tappable, and all eight species are distinguishable in grayscale
- [x] 6.7 Add the entry points the spec now requires: a tank control in the controls row and a tappable fish on the win screen; verify app tests show both open `#/tank` without changing the saved board, that tapping the win screen's fish closes the overlay, and that the tank control is disabled while the tank page is open

## 7. Release

- [x] 7.1 Run the full suite (`npx vitest run`), a production build (`npm run build`) and `openspec validate aquarium-collection --strict`; verify all three succeed and confirm `dist/` still contains no raster or illustration assets
- [x] 7.2 Verify by hand on a phone and a desktop: solve a puzzle under half par and see the rarest species, replay it after a clear and confirm no second fish, reopen a previously solved date and confirm no extra fish, and open `#/tank` to see the collection with correct counts
