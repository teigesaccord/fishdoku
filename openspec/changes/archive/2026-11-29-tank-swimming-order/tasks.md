## 1. Guard what already works

- [x] 1.1 Confirm the existing `src/ui/tank.test.ts` assertions still describe the tank as it is today, so the fish-button structure the reorder depends on is pinned before anything changes
- [x] 1.2 Confirm the aquarium and storage suites pass on the current code (`npx vitest run src/ui/tank.test.ts src/storage.test.ts src/app.test.ts`) before adding a key or a control

## 2. Ordering, placement and furniture (pure core)

- [x] 2.1 Add `src/core/order.ts` with `OrderKey`, `ORDER_KEYS`, `DEFAULT_ORDER`, `ORDER_LABEL`, `ORDER_ARIA` and `isOrderKey`; verify `src/core/order.test.ts` shows the four keys, that free is the default, and that an unknown value is rejected
- [x] 2.2 Add `orderFor(fish, key)` returning a new array; verify tests cover rarity descending by species rank, date newest-first, free unchanged, that a Deep fish outranks a Classic fish of the same tier, that no fish is lost or duplicated, that the input array is not mutated, and that arranging twice is a no-op
- [x] 2.3 Verify ties are stable: a test with fish that share species and date shows they keep the earned order under every arrangement
- [x] 2.4 Add `src/core/swim.ts` with `driftFor(mode, date)` seeded from `Rng.fromString`; verify `src/core/swim.test.ts` shows the wander is identical when asked twice, that every waypoint stays inside `DRIFT_RANGE`, that `tilt` stays inside ±6°, that wander and beat tempos and the start delay stay in range, that `face` is ±1, that both facings occur, and that the two modes give different wanders for the same date
- [x] 2.5 Add `floatFor(fish)` to `src/core/swim.ts`: a jittered grid of cells across the open water, one per fish, each jittered by a per-fish seed; verify tests show every spot lands inside `SWIM_BAND`, that no two spots are within 8% of each other, that the shoal reaches both ends of the glass, that the same collection gets the same spots, that the two modes' fish on one date differ, and that an empty collection draws nothing
- [x] 2.6 Add `seatsFor(count, cols)` to `src/core/swim.ts`; verify tests show seats fill left to right then top to bottom, that every seat stays inside `RANK_BAND`, that columns never exceed the number of fish, that a lone fish is centred rather than pinned to a corner, and that an empty count draws no seats
- [x] 2.7 Add `src/core/decor.ts` with `DECOR_GLYPHS`, `GRAVEL`, `SURFACE`, `decorCount(fishCount)` and `decorFor(fishCount)`; verify `src/core/decor.test.ts` shows an empty tank is still furnished, that furniture grows with the collection and stops at the cap, that every collection size gets a plant, that the same collection furnishes the same tank, that standing furniture sits on the bed and bubbles in the water, that the furniture is spread along the bed rather than stacked, that a full tank holds every kind of furniture, and that every piece is plain ASCII, at most 7 rows by 15 columns, with no row containing a species glyph

## 3. Remembering the arrangement

- [x] 3.1 Add `TANK_ORDER_KEY`, `readTankOrder()` and `writeTankOrder()` to `src/storage.ts` using the existing try/catch and in-memory fallback; verify `src/storage.test.ts` shows the documented key, that it starts at the default, and that a chosen arrangement survives a simulated reload
- [x] 3.2 Verify a missing, unknown or corrupt stored value falls back to free swim, and that an unknown key is never written
- [x] 3.3 Verify the order key is isolated: tests showing arranging leaves the aquarium and every board key byte-for-byte alone, that clearing the arrangement leaves the fish and boards, and that blocked storage still reads back the arrangement written in the same visit

## 4. The tank view

- [x] 4.1 Replace the two per-mode groups with one `.tank-water` glass holding the surface line, the gravel bed and the `.tank-decor` furniture from `decorFor`, each positioned by percentage; verify `src/ui/tank.test.ts` shows one glass containing every fish of both modes, a surface and a gravel line, and at least one plant, each decoration carrying its kind and its spot
- [x] 4.2 Wrap each glyph in `<span class="tank-fish-body">` inside the `.tank-fish` button inside a `.tank-fish-slot`, and give the three layers the wander waypoints, tempos, facing and tilt from `driftFor` as CSS custom properties; verify tests show `textContent` is still the species glyph, that every fish carries its own wander and beat, and that a redrawn fish keeps the same spot and pose
- [x] 4.3 Scatter the fish with `floatFor` as `--fx`/`--fy` on each slot, with a staggered `--spawn-delay`; verify tests show every fish has a percentage spot inside the open water, that no two share one, and that no fish is parked at a seat while the tank is loose
- [x] 4.4 Add the `.tank-order` control row with one `.tank-order-btn[data-order]` per key, labelled from `ORDER_LABEL` and `ORDER_ARIA`, and mark the one in force with `aria-pressed`; verify tests show all four controls, that free is marked on a fresh tank, and that an empty tank still offers them
- [x] 4.5 Keep the earned order and derive the arranged order from it, and add `arrange(order)` plus `onOrder(handler)`; verify tests show tapping a control reorders the fish, that the handler reports the chosen key, that the same button elements are reused rather than rebuilt, that a moved fish is still tappable and still names its puzzle, and that the counts and tier counts are unchanged
- [x] 4.6 Verify `layout()` puts the DOM in the arrangement's reading order and seats each fish with `seatsFor`, marking the glass `.tank-ranked` and setting `--rank-rows`, and that free swim removes the seats, the class and the row count
- [x] 4.7 Verify free swim returns the fish to the order they were earned after any other arrangement, that choosing the same arrangement twice settles, and that a Deep fish outranks a Classic fish of the same tier in one shared ranking
- [x] 4.8 Verify `show(entries, order)` opens the tank in a remembered arrangement, marking the matching control

## 5. Wiring and copy

- [x] 5.1 Pass `readTankOrder()` into `tankView.show()` and register `tankView.onOrder(writeTankOrder)` in `src/app.ts`; verify `src/app.test.ts` shows the tank opens in the remembered arrangement, that a control tap writes the key, and that the arrangement survives leaving the tank and coming back
- [x] 5.2 Verify arranging writes no board and earns no fish: a test that solves a date, opens the tank, rearranges, advances the clock, and compares the saved board and aquarium to what they were
- [x] 5.3 Verify the arrangement controls live only in the tank page, so a puzzle page never gains one
- [x] 5.4 Add the swimming and arrangement paragraph to `src/ui/help.ts`; verify `src/ui/help.test.ts` names the four controls and says the tank opens the way it was left

## 6. Style

- [x] 6.1 Add the `.tank-water` glass, the `.tank-surface`, `.tank-gravel` and `.tank-decor` furniture styling and the `.tank-fish-slot` seat to `src/ui/theme.css`, everything positioned by percentage and clipped by the glass, with the glass growing for ranked rows via `--rank-rows`
- [x] 6.2 Add the `tank-drift` wander on the button, the `tank-beat` tail beat and facing on the body, the `tank-spawn` fade on the slot, and the `tank-ripple` and `tank-bubble` keyframes on the furniture, all driven by the per-fish custom properties
- [x] 6.3 Add the FLIP release: the `transform` transition and `--rank-delay` stagger on `.tank-fish-slot`, and `.tank-water.tank-ranked` stopping the wander so ranked fish hold their seats
- [x] 6.4 Add the `.tank-order` control styling, legible in both themes and wrapping without horizontal scroll at 320 px
- [x] 6.5 Add a `prefers-reduced-motion: reduce` block that stops the wander, the tail beat, the spawn, the bubbles, the surface ripple, the light shafts and the weed sway while keeping the facing, the furniture and the final arrangement
- [x] 6.6 Draw each `.tank-fish` as its glyph alone - no background, border or tier border - with a glow on hover and for the rarer tiers and the site-wide focus outline kept; give the glass a sand bed, light shafts and depth gradient, and colour and layer the furniture so weed and coral stand in front of the castle, chest and anchor
- [x] 6.7 Verify by eye with `npm run dev`: at 320 px, 360 px and 1280 px with a full aquarium, the tank reads as a furnished glass of water, fish are scattered through it and wander without leaving the water or covering a neighbour, no two move in lockstep, tapping an arrangement control swims the fish into ordered rows, and the whole thing is still legible in dark mode and in grayscale

## 7. Release

- [x] 7.1 Run the full suite (`npx vitest run`), a production build (`npm run build`) and `openspec validate tank-swimming-order --strict`; verify all three succeed and confirm `dist/` still contains no raster or illustration assets
- [x] 7.2 Verify by hand on a phone and a desktop: open `#/tank`, watch the fish wander the whole glass, tap Rarity then Date, reload and confirm the tank opens in the last one, tap Free swim and confirm the fish come loose, and confirm the aquarium and every saved puzzle are untouched throughout
