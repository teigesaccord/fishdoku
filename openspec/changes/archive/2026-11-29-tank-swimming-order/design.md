## Context

See `proposal.md` - Why. The code that already exists shapes the approach:

- `ui/tank.ts` already renders one `<button class="tank-fish">` per aquarium entry, with `data-mode` / `data-date` / `data-tier` and a click handler that writes provenance. The fish are DOM elements with identity, so a reorder can move them rather than rebuild them.
- `core/species.ts` already carries a `rarity` rank per species across all eight species, so a rarity sort needs no new table.
- `core/rng.ts` already exposes `Rng.fromString`, the same seeded PRNG the generators use, which is the natural source of a per-fish spot, wander and pose that must not change on redraw.
- `storage.ts` wraps every `localStorage` read and write in try/catch with an in-memory fallback; the new order key reuses that pattern verbatim.
- `app.ts` keeps `persist()` a no-op while `onTank` is true, so the tank page already cannot write a board. The new key is written explicitly, not through `persist()`.
- `theme.css` has no animation anywhere today, and no `prefers-reduced-motion` block, so this change introduces the first ones and their guard at the same time.
- `ui/tank.test.ts` asserts `fish.textContent` equals the species glyph. Any wrapper around the glyph must keep that true.
- The in-flight `aquarium-collection` change asks for the tank page to group fish by mode. This change supersedes that: one glass, both modes swimming in it, the modes told apart by the counts and the tier readout above the glass.

## Goals / Non-Goals

**Goals:**
- Keep the ordering rules, the placement math and the furniture tables in `core/` as pure functions, unit-testable without a DOM.
- Never let an arrangement touch the aquarium: sorting is a view of the collection, not an edit of it.
- Make every fish's spot, wander and pose deterministic per fish, so a redraw or a reload cannot move it.
- Make the tank read as a tank: gravel, surface, plants, a castle, bubbles, fish loose in the water - in ASCII, with no images.
- Respect `prefers-reduced-motion`, and keep the arrangement itself working when motion is off.
- Leave every dated puzzle, saved board, URL, puzzle number and earned fish unchanged.

**Non-Goals:**
- Filtering, searching or hiding fish. The controls are sort keys only.
- Hand-dragging fish, or animating them into a picture or shape.
- Interactive furniture: bubbles or plants that react to a fish. (Weed sways and light shafts shimmer as pure decoration, under the reduced-motion guard.)
- A general animation subsystem. This is the first animation in the project; it stays local to the tank.

## Decisions

### Sort keys live in `core/order.ts`, not in the view

```
OrderKey = "free" | "rarity" | "date"
orderFor(fish, key) -> new array, never the one it was given
```

Rarity sorts on `speciesFor(mode, tier).rarity` descending, so a Deep tier 2 outranks a Classic tier 2 the way the counts already show them. There is no time order: a fish's tier comes from its solve time against par, so sorting by time would only repeat the rarity rows. Date sorts newest-first on the ISO string. `free` returns the earned order.

`Array.prototype.sort` is stable, so ties keep the earned order and the result is fully determined by the input; arranging twice is a no-op. `orderFor` copies its input so a caller cannot reorder the stored aquarium by accident.
*Alternative:* sorting inside `ui/tank.ts` - fewer files, but the tie rules are exactly the things that need pinning, and pinning them through a DOM is slower to read and easier to break.

### `free` means "the order they were earned", not "the order they happen to sit in"

The view keeps the earned list, fixed when the fish are built, and derives the arranged list from it every time. Every arrangement is derived from `earned`, never from the current seats.
*Alternative:* re-sorting the current seats - cheaper, but `free` would then be a no-op after any other arrangement, and the test "loosens the fish again when free swim is tapped" is the one that caught this.

### One glass, everything placed by percentage

`<div class="tank-water">` holds the whole scene: the surface ripple, the gravel bed, the furniture and the fish. Every one of them is absolutely positioned with `left`/`top` in percent of the glass, so the same tank works at 320 px and at 1280 px with no media-query juggling, and `overflow: hidden` clips the deliberately over-long surface and gravel lines instead of needing a width-specific string.
*Alternative:* a flex or grid row of fish - simpler CSS, but a row is exactly the thing this change is replacing, and it cannot put a fish in the middle of the water.

### The furniture is a table in `core/decor.ts`

`DECOR_GLYPHS` names the multi-line ASCII art per kind (weed, coral, castle, chest, anchor, rock, shell and bubbles; each piece up to 7 rows by 15 columns), `decorCount(fishCount)` scales the amount of furniture with the collection up to a cap of eleven, and `decorFor(fishCount)` returns `{kind, glyph, x, y}` with the standing pieces shuffled and dealt along the bed, each given a share of the bed in proportion to its width, and the bubbles scattered through the water. Seeded from `Rng.fromString(\`decor:${fishCount}\`)`, so the same collection always gets the same tank.
Two rules are pinned by tests because they are the ones that could quietly rot: no row of decoration art may contain a species glyph (furniture that could be read as a fish is a bug, not a style choice), and the furniture must never crowd the water - hence the cap.
*Alternative:* putting the art in CSS `content:` - fewer moving parts, but then the shapes cannot be tested against `species.ts`, and the placement could not be deterministic.

### Spots, wander and seats live in `core/swim.ts`

```
floatFor(fish) -> one spot per fish, in percent of the open water
driftFor(mode, date) -> waypoints, wander tempo, tail-beat tempo, delay, tilt, facing
seatsFor(count, cols) -> the ordered seats an arrangement fills
```

`floatFor` cuts the open water into a jittered grid and deals each fish a cell, so fish spread over the whole glass and cannot land on the same spot, while a per-fish seed (`${mode}:${date}:spot`) keeps one fish's nudge independent of how many others are in the tank. `driftFor` returns a path that starts and ends at the fish's own spot, so the loop never jumps. `seatsFor` fills seats left to right, top to bottom, and centres a lone row rather than pinning it to a corner.
Draw order inside `driftFor` is fixed so tuning one field cannot reshuffle every other fish.
*Alternative:* random spots at render time - simpler, but a redraw would teleport every fish, and the existing "fish direction is stable" expectation in `visual-style` says the opposite.

### Three elements per fish, one transform each

```
<div class="tank-fish-slot"><button class="tank-fish"><span class="tank-fish-body">&gt;&gt;&lt;&gt;</span></button></div>
```

The slot owns the seat (`left`/`top`, and the FLIP transform), the button owns the wander, the body owns the tail beat and the facing. Three animations on one element would fight; three elements each animating one transform cannot. The button keeps its 44 px tap target while the glyph drifts inside it, and `textContent` is unchanged, so the existing tank assertions stay green.

### Reorder by FLIP, on the elements that already exist

`layout()` re-appends the existing slots in the new arrangement order, measures each before and after, parks the ones that moved at their old seat with `transition: none` inline, then releases them on the next frame so the CSS transition swims them across. Fish are never recreated, so a moved fish keeps its click handler, its dataset and its provenance.

The DOM is reordered deliberately: Tab order and a screen reader must follow the same order the eyes do, which is what an arrangement is for. That is also why the travel is FLIP rather than a `left`/`top` transition - a re-inserted element does not animate from where it was, so a position transition would be silently cancelled by the reorder.
*Alternative:* keep the DOM order and move only the seats - no FLIP needed, but then an arranged tank is unreadable to the very players the arrangement is meant to serve.

jsdom reports zero-size rects for every element, so the tests stub `getBoundingClientRect` to give each fish slot a seat 60 px apart, and assert DOM order, dataset and inline custom properties rather than pixels. When every measured delta is zero the code skips the animation entirely, which is also what a reduced-motion browser ends up with.

### One new storage key, one string

`fishdoku:v1:tank-order` holds a single arrangement name. `readTankOrder()` validates through `isOrderKey` and falls back to `free`; `writeTankOrder()` refuses an unknown key. It is a view preference, so it gets the same try/catch and in-memory fallback as the board keys and is tested to leave the aquarium and every board byte-for-byte alone.
*Alternative:* storing the arrangement inside the aquarium entry list - one fewer key, but it would make a view preference part of the collection's identity, where a corrupt value could cost a player their fish.

## Risks / Trade-offs

- **Motion is new, and so is the obligation to guard it.** This change adds the project's first `@keyframes` and its first `prefers-reduced-motion` block, covering fish, bubbles, the surface ripple and the spawn. The block is part of the same change, not a follow-up.
- **A wandering fish can overlap its neighbour.** The wander is bounded to ±22 px horizontally and ±16 px vertically around a spot that is itself spread out by a jittered grid, so fish may brush each other, which reads as depth, but the grid keeps a minimum gap between spots and the fish stay inside the open water.
- **Furniture can crowd a small tank.** `decorCount` caps the pieces at eleven and deals them along the bed, so the fish keep the water and the furniture keeps the bottom.
- **Arranging is O(n²) in `indexOf` terms.** With a collection bounded by the number of days in the archive, this is irrelevant; the code stays readable instead of building an index.
- **The arrangement is global, not per mode.** Both modes swim in the same glass and share one key. Per-mode arrangements would need a second key and a second control row for a benefit nobody asked for.
- **Percentage placement means a very short glass can overlap the gravel.** The glass grows with the number of ranked rows (`--rank-rows`) and the fish band stops at 70% of the height, so the bed stays clear at every width; a phone gets a shorter glass, not a crowded one.
