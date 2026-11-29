/**
 * Where a fish sits in the tank and how it wanders around it.
 *
 * The tank is a box of water, not a list: every fish has its own spot somewhere
 * in the open water and drifts a slow, wandering path around it, so the
 * collection reads as alive rather than as a row of icons. Choosing an
 * arrangement moves those same fish into ordered seats instead (see `order.ts`).
 *
 * Positions are percentages of the tank's water area, so the layout survives a
 * resize from desktop to phone; drift offsets are pixels, because a fish should
 * wander a fish-length or two wherever it happens to be.
 *
 * Everything is derived from the fish's mode and date with the same seeded PRNG
 * the generators use, so the same fish keeps the same spot and the same wander
 * on every redraw and reload. Pure logic with no DOM access.
 */

import type { Mode } from "./daily";
import { Rng } from "./rng";

/** The open water fish may occupy, in percent of the tank. */
export const SWIM_BAND: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number } = {
  // The gravel bed and the surface line are decoration, not water: fish stay
  // clear of both, and the inset leaves room for a long glyph at either edge.
  x0: 10,
  x1: 82,
  y0: 12,
  y1: 70,
};

/** How far a fish may wander from its own spot, in px. */
export const DRIFT_RANGE: { readonly x: number; readonly y: number } = { x: 22, y: 16 };

/**
 * The band the ordered seats fill. Slightly tighter than the open water so a
 * ranked row reads as a row rather than as a crowd pressed against the glass.
 */
export const RANK_BAND: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number } = {
  x0: 12,
  x1: 80,
  y0: 14,
  y1: 66,
};

/** One fish's spot in the tank, as a percent of the water area. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** One fish's wander: a path of offsets from its spot, plus its pose. */
export interface Drift {
  /** Waypoints in px, in the order the fish visits them. The path ends home. */
  readonly path: readonly [number, number][];
  /** One full wander loop in ms. Slow, so a fish crosses the tank at a stroll. */
  readonly wanderMs: number;
  /** One tail beat in ms. */
  readonly beatMs: number;
  /** How long before this fish starts moving, in ms. */
  readonly delayMs: number;
  /** Body tilt in degrees. */
  readonly tilt: number;
  /** 1 = the glyph as drawn (facing right), -1 = mirrored to face left. */
  readonly face: 1 | -1;
}

/** The fields a fish needs to be placed in the tank. */
interface Fish {
  readonly mode: Mode;
  readonly date: string;
}

/** Round to two decimals so the values read cleanly in a style attribute. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Where each fish sits, in the order the fish are given.
 *
 * The tank is cut into a jittered grid and each fish is dealt a cell, so fish
 * spread out over the whole tank instead of piling up somewhere in it, and no
 * two fish can land on the same spot. Which cell a fish is dealt depends only
 * on the collection, so a redraw of the same collection puts every fish back
 * where it was.
 */
export function floatFor<T extends Fish>(fish: readonly T[]): Spot[] {
  const n = fish.length;
  if (n === 0) return [];

  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const cells = Rng.fromString(`float:${n}`).shuffle([...Array.from({ length: n }, (_, i) => i)]);

  const band = SWIM_BAND;
  const cellW = (band.x1 - band.x0) / cols;
  const cellH = (band.y1 - band.y0) / rows;

  return fish.map((entry, i) => {
    const cell = cells[i];
    const col = cell % cols;
    const row = Math.floor(cell / cols);
    // Seeded per fish, so one fish's nudge does not depend on how many others
    // are in the tank.
    const rng = Rng.fromString(`${entry.mode}:${entry.date}:spot`);
    return {
      x: round2(band.x0 + cellW * (col + 0.2 + 0.6 * rng.next())),
      y: round2(band.y0 + cellH * (row + 0.2 + 0.6 * rng.next())),
    };
  });
}

/**
 * The wander for one fish. Draw order is fixed so tuning one field cannot
 * shift every other fish's pose, and the path starts and ends at the fish's
 * own spot so the loop never jumps when it repeats.
 */
export function driftFor(mode: Mode, date: string): Drift {
  const rng = Rng.fromString(`${mode}:${date}:drift`);
  const range = DRIFT_RANGE;
  const point = (): [number, number] => [
    Math.round((rng.next() * 2 - 1) * range.x),
    Math.round((rng.next() * 2 - 1) * range.y),
  ];
  return {
    path: [point(), point(), point()],
    wanderMs: 12_000 + Math.round(rng.next() * 12_000),
    beatMs: 900 + Math.round(rng.next() * 900),
    delayMs: Math.round(rng.next() * 6_000),
    tilt: Math.round((rng.next() * 2 - 1) * 6),
    face: rng.nextInt(2) === 0 ? 1 : -1,
  };
}

/**
 * The ordered seats fish swim into, in the order they are arranged.
 *
 * Seats run left to right, top to bottom, across `cols` columns, so the first
 * fish in an arrangement sits top-left and the reading order matches the DOM
 * order a screen reader or a keyboard would follow. The rows are spread over
 * the whole rank band rather than stacked at the top, which keeps a ranked
 * tank from looking like a list that happens to be floating in water.
 */
export function seatsFor(count: number, cols: number): Spot[] {
  if (count <= 0) return [];
  const columns = Math.max(1, Math.min(cols, count));
  const rows = Math.ceil(count / columns);
  const band = RANK_BAND;
  const stepX = columns > 1 ? (band.x1 - band.x0) / (columns - 1) : 0;
  const stepY = rows > 1 ? (band.y1 - band.y0) / (rows - 1) : 0;

  return Array.from({ length: count }, (_, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    // A lone row or a lone fish sits in the middle of the band rather than
    // pinned to its top-left corner, so a ranked tank still reads as water.
    return {
      x: round2(columns > 1 ? band.x0 + col * stepX : (band.x0 + band.x1) / 2),
      y: round2(rows > 1 ? band.y0 + row * stepY : (band.y0 + band.y1) / 2),
    };
  });
}
