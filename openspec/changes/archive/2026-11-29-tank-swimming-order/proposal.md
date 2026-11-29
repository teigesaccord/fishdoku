## Why

The tank page is a spreadsheet of icons: static glyphs in two boxes, in the order they were earned, with no way to read the collection as a collection. A fish that never moves reads as decoration rather than as a reward that was earned, and a player who wants to see "what are my rarest fish?" or "which of my solves were the fastest?" has to count rows by hand. Turning the page into an actual fish tank - a glass of water with gravel, plants and a castle, and the fish swimming loose in it - makes the aquarium something you look at, and giving the player controls that send the fish into ordered rows makes it something you can read.

## What Changes

- The tank page becomes **one glass of water**, not one box per mode: a surface ripple, a gravel bed, plants, a castle, a treasure chest, driftwood, rocks and rising bubbles, all drawn in ASCII and placed by percentage so the scene survives a resize.
- Fish **spawn at scattered spots** in the open water - never in a row, never on the gravel or the surface - and **wander a slow path** around their own spot, each with its own tempo, tilt and facing, derived from that fish's mode and date so the same fish always swims the same way and no two move in lockstep.
- Add **arrangement controls** to the tank page: `Free swim`, `Rarity` and `Date` (no solve-time order: rarity is earned from solve time, so it would repeat the rarity order). Tapping one makes the fish already on screen **swim into ordered rows**; tapping `Free swim` looses them again, back to their scattered spots.
- Arranging is a **sort key, not a filter**: every fish the player has earned stays visible at all times. Nothing is hidden, dimmed or removed by choosing an arrangement.
- The arrangement **persists**: the tank page opens the way the player left it, in a new `fishdoku:v1:tank-order` key that can never affect the aquarium or any saved board.
- `Free swim` is the default and returns the fish to the order they were earned, so the arrangement is always reversible.
- Motion is decoration only: species are still told apart by glyph, an arrangement is told apart by order, and a device set to reduce motion gets a still tank - furnished, scattered and arranged exactly as chosen, just not drifting.
- No breaking changes: the aquarium, its key, every dated puzzle, every URL, saved boards, puzzle numbering and the fish a solve earns are unchanged.

Out of scope, planned as later changes: filtering or searching the collection, a stats or streak page, dragging fish by hand, animated water colour or caustics, living plants or fish that react to the cursor, and any per-fish personality beyond the deterministic pose.

## Capabilities

### New Capabilities
- `tank-arrangement`: The tank as one glass of water the fish float loose in, the decorations it holds, the arrangements the page offers, what each one orders by, that arranging never hides or alters a fish, and that the chosen arrangement is remembered across reloads.

### Modified Capabilities
- `visual-style`: Tank motion - the fish, the bubbles and the surface ripple - is decoration, so it must respect a reduced-motion preference and must not be the only thing carrying information.

## Impact

- `src/core/order.ts` and `src/core/swim.ts`: new pure modules - the sort keys and their tie rules, and each fish's spot, wander and ordered seat. No DOM, no storage.
- `src/core/decor.ts`: a new pure module naming the tank's furniture - the ASCII art per kind and where it stands - so the shapes can be tested against the species glyphs and never mistaken for a fish.
- None of `generator/v1.ts`, `deep/generator.ts`, `rng.ts`, `solver.ts`, `par.ts` or `species.ts` changes, so every dated puzzle and every earned fish stays byte-for-byte identical.
- `src/storage.ts`: a new `fishdoku:v1:tank-order` key holding one arrangement name, with the same try/catch and in-memory fallback as the other keys.
- `src/ui/tank.ts`: the glass, the furniture, the arrangement controls, and a reorder that moves the existing fish elements instead of rebuilding them, so a fish keeps its tap target and its provenance.
- `src/app.ts`: reads the remembered arrangement when the tank page opens and writes it when a control is tapped; the tank page still writes no board.
- `src/ui/theme.css`: the glass, the furniture, the wander, the tail beat, the spawn and the swim-into-order transition, plus a reduced-motion block covering all of them.
- `src/ui/help.ts`: one paragraph on the swimming fish and the arrangement controls.
- No new dependencies, no backend, no network calls, no images. Still ASCII-only.
