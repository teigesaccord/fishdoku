/**
 * The aquarium's species: which ASCII fish a solve earns.
 *
 * Species are data here in `core/`; only their rendering (size, color, layout)
 * lives in `ui/`. Each mode holds four species ordered from the common fish a
 * slow solve earns to the rarest a very fast solve earns, and Deep Water draws
 * from a rarer set than Classic at the same tier.
 *
 * Glyphs differ by shape, not only color, so the eight stay distinguishable in
 * grayscale and on a 320 px tank page. The Deep glyphs carry a `~` so the two
 * sets read apart at a glance.
 */

import type { Mode } from "./daily";
import { COMMON_TIER, RAREST_TIER, tierFor } from "./par";

/** One aquarium species: what it is called and how it is drawn. */
export interface Species {
  /** Display name, used by the win screen, share text and tank page. */
  readonly name: string;
  /** ASCII glyph, short enough to fit one tank cell at 320 px. */
  readonly glyph: string;
  /**
   * Rarity rank across all eight species, 1 = the commonest. Ranks let the
   * "Deep earns a rarer fish than Classic at the same tier" rule be checked
   * rather than asserted in prose.
   */
  readonly rarity: number;
}

/**
 * Four species per mode, index 0 = tier 1 (common) .. index 3 = tier 4 (rare).
 * Deep Water's ranks sit above Classic's at every tier, so the same tier reads
 * as a rarer fish in Deep without changing the tier math.
 */
export const SPECIES: Readonly<Record<Mode, readonly Species[]>> = {
  classic: [
    { name: "minnow", glyph: ">-<", rarity: 1 },
    { name: "guppy", glyph: "><>", rarity: 2 },
    { name: "goldfish", glyph: ">><>", rarity: 4 },
    { name: "koi", glyph: "<<>o>>", rarity: 6 },
  ],
  deep: [
    { name: "darter", glyph: "~-<", rarity: 3 },
    { name: "angelfish", glyph: "~><", rarity: 5 },
    { name: "lionfish", glyph: ">><>~", rarity: 7 },
    { name: "dragon", glyph: "<<<>o>>>", rarity: 8 },
  ],
};

/** The species a tier earns in a mode. */
export function speciesFor(mode: Mode, tier: number): Species {
  const list = SPECIES[mode];
  if (tier < COMMON_TIER || tier > RAREST_TIER) {
    throw new Error(`no species for tier ${tier}`);
  }
  return list[tier - COMMON_TIER];
}

/**
 * The fish a solve earns. An untimed solve (a board saved before solve times
 * existed) has no tier, so it earns the mode's common species rather than being
 * scored against a zero time.
 */
export function speciesForSolve(
  mode: Mode,
  solveMs: number | null,
  parMs: number,
): Species {
  const tier = tierFor(solveMs, parMs);
  return tier === null ? speciesFor(mode, COMMON_TIER) : speciesFor(mode, tier);
}
