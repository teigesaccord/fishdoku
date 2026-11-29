/**
 * Par times and the rarity tier they award.
 *
 * Par is a fixed table keyed by mode and grid size, so it is scoring only: it
 * never enters a seed, never changes which puzzle a date plays, and never moves
 * a puzzle's size or number. Each solve's tier is stored with the fish it earned
 * (see `aquarium-collection`), so retuning this table can never retro-change a
 * collection a player already has.
 *
 * Pure logic with no DOM access. Times are whole milliseconds throughout.
 */

import type { Mode } from "./daily";
import { parseDate, sizeFor } from "./daily";

/**
 * Par in milliseconds, keyed by mode then grid side length. Classic sizes are
 * 7..11; Deep Water is always two 8 x 8 layers.
 */
export const PAR_MS: Readonly<Record<Mode, Readonly<Record<number, number>>>> = {
  classic: {
    7: 60_000, // 1:00
    8: 90_000, // 1:30
    9: 120_000, // 2:00
    10: 180_000, // 3:00
    11: 240_000, // 4:00
  },
  deep: {
    8: 360_000, // 6:00
  },
};

/**
 * Par for a mode and date, composed from that date's grid size. The date is
 * validated first so both modes reject a bad date the same way `weekdayOf` and
 * `puzzleSize` do, rather than handing Deep Water a par for a date that has no
 * puzzle.
 */
export function parFor(mode: Mode, date: string): number {
  if (parseDate(date) === null) throw new Error(`invalid date: ${date}`);
  const size = sizeFor(mode, date);
  const par = PAR_MS[mode][size];
  if (par === undefined) {
    // A size with no par entry is a table bug, not a runtime condition: fail loudly
    // rather than silently award a par that misrepresents the puzzle.
    throw new Error(`no par time for ${mode} ${size} x ${size}`);
  }
  return par;
}

/** How far a timed solve landed from par, in whole seconds. */
export interface ParResult {
  /** Solve time in ms. */
  readonly solveMs: number;
  /** That puzzle's par in ms. */
  readonly parMs: number;
  /** Whether the solve beat par. Exactly par counts as not over par. */
  readonly underPar: boolean;
  /** Whole seconds between the solve and par, ignoring direction. */
  readonly seconds: number;
  /** Whether the solve landed exactly on par. */
  readonly onPar: boolean;
}

/**
 * Compare a solve to its par. Returns null for an untimed solve (a board saved
 * before solve times were recorded), so no par claim is made rather than reading
 * the missing time as zero.
 */
export function parResult(solveMs: number | null, parMs: number): ParResult | null {
  if (solveMs === null) return null;
  const deltaMs = solveMs - parMs;
  return {
    solveMs,
    parMs,
    underPar: deltaMs < 0,
    onPar: deltaMs === 0,
    seconds: Math.round(Math.abs(deltaMs) / 1000),
  };
}

/** Read a par result as the short phrase the win screen and share text use. */
export function describePar(result: ParResult | null): string {
  if (result === null) return "";
  if (result.onPar) return "on par";
  return `${result.seconds}s ${result.underPar ? "under par" : "over par"}`;
}

/** Rarity tiers, 1 = the common fish up to 4 = the rarest. */
export const COMMON_TIER = 1;
export const RAREST_TIER = 4;

/**
 * The rarity tier a solve earns, from how it compares to par. The thresholds are
 * ratios of par, so they are the same for every grid size: saving 20 seconds on
 * a 7x7 is nothing, saving 20 seconds on an 11x11 is good.
 *
 * Boundaries are inclusive at the top of each band, and the comparisons stay in
 * integers (`solveMs * 2 <= parMs`) so no float rounding can move a solve a tier.
 * An untimed solve earns no tier: it is scored later as the common fish.
 */
export function tierFor(solveMs: number | null, parMs: number): number | null {
  if (solveMs === null) return null;
  if (solveMs * 2 <= parMs) return 4; // at or under half par
  if (solveMs * 4 <= parMs * 3) return 3; // at or under three quarters
  if (solveMs <= parMs) return 2; // at or under par
  return COMMON_TIER; // over par
}
