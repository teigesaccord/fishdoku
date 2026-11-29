import { describe, expect, it } from "vitest";
import { DRIFT_RANGE, RANK_BAND, SWIM_BAND, driftFor, floatFor, seatsFor } from "./swim";

/** The same fish, asked for twice, as `ui/` would ask for it. */
function drift(mode: "classic" | "deep", date: string) {
  return driftFor(mode, date);
}

/** A collection of fish, as `ui/` would hand it over: mode and date only. */
function shoal(n: number, mode: "classic" | "deep" = "classic") {
  return Array.from({ length: n }, (_, i) => ({ mode, date: `2026-11-${String(i + 1).padStart(2, "0")}` }));
}

describe("core/swim: one fish's wander", () => {
  it("gives the same fish the same wander every time", () => {
    // Determinism is the point: a redraw or a reload must not move a fish to a
    // new pose, the way a fish's direction never flips on re-render.
    expect(drift("classic", "2026-11-20")).toEqual(drift("classic", "2026-11-20"));
    expect(drift("deep", "2026-12-04")).toEqual(drift("deep", "2026-12-04"));
  });

  it("keeps every fish inside its own stretch of water", () => {
    for (let day = 1; day <= 40; day++) {
      for (const mode of ["classic", "deep"] as const) {
        const swim = drift(mode, `2026-11-${String(day).padStart(2, "0")}`);
        for (const [dx, dy] of swim.path) {
          expect(Math.abs(dx)).toBeLessThanOrEqual(DRIFT_RANGE.x);
          expect(Math.abs(dy)).toBeLessThanOrEqual(DRIFT_RANGE.y);
        }
        expect(Math.abs(swim.tilt)).toBeLessThanOrEqual(6);
        // A stroll across the tank, not a dash: slow enough that the fish stays
        // recognisably in one place.
        expect(swim.wanderMs).toBeGreaterThanOrEqual(12_000);
        expect(swim.wanderMs).toBeLessThanOrEqual(24_000);
        expect(swim.beatMs).toBeGreaterThanOrEqual(900);
        expect(swim.beatMs).toBeLessThanOrEqual(1_800);
        expect(swim.delayMs).toBeGreaterThanOrEqual(0);
        expect(swim.delayMs).toBeLessThan(6_000);
        expect([1, -1]).toContain(swim.face);
      }
    }
  });

  it("wanders some fish left, so the tank does not all swim one way", () => {
    const faces = new Set<number>();
    for (let day = 1; day <= 30; day++) faces.add(drift("classic", `2026-11-${String(day).padStart(2, "0")}`).face);
    expect(faces.has(-1)).toBe(true);
    expect(faces.has(1)).toBe(true);
  });

  it("gives different fish different wanders", () => {
    const seen = new Set<string>();
    for (let day = 1; day <= 20; day++) {
      seen.add(JSON.stringify(drift("classic", `2026-11-${String(day).padStart(2, "0")}`)));
    }
    // A shoal moving in lockstep would read as a still image.
    expect(seen.size).toBe(20);
  });

  it("wanders a Deep fish differently from the Classic fish of the same date", () => {
    expect(JSON.stringify(drift("classic", "2026-12-04"))).not.toBe(JSON.stringify(drift("deep", "2026-12-04")));
  });
});

describe("core/swim: where the fish sit in the tank", () => {
  it("puts every fish in the open water, clear of the bed and the surface", () => {
    for (const entry of shoal(12)) {
      const spot = floatFor([entry])[0];
      expect(spot.x).toBeGreaterThanOrEqual(SWIM_BAND.x0);
      expect(spot.x).toBeLessThanOrEqual(SWIM_BAND.x1);
      expect(spot.y).toBeGreaterThanOrEqual(SWIM_BAND.y0);
      expect(spot.y).toBeLessThanOrEqual(SWIM_BAND.y1);
    }
  });

  it("spreads the fish over the whole tank instead of piling them up", () => {
    const spots = floatFor(shoal(9));
    expect(spots.length).toBe(9);
    // A jittered grid of cells, so the closest pair still has room between them.
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const gap = Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y);
        expect(gap).toBeGreaterThan(8);
      }
    }
    // And the shoal reaches both ends of the glass.
    const xs = spots.map((spot) => spot.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(40);
  });

  it("puts the same collection back where it was", () => {
    // A redraw of the same aquarium must not reshuffle the tank.
    expect(floatFor(shoal(6))).toEqual(floatFor(shoal(6)));
    expect(floatFor(shoal(4, "deep"))).toEqual(floatFor(shoal(4, "deep")));
  });

  it("gives the two modes' fish different spots on the same date", () => {
    const classic = floatFor([{ mode: "classic" as const, date: "2026-12-04" }])[0];
    const deep = floatFor([{ mode: "deep" as const, date: "2026-12-04" }])[0];
    expect(classic).not.toEqual(deep);
  });

  it("draws nothing for an empty tank", () => {
    expect(floatFor([])).toEqual([]);
  });
});

describe("core/swim: the seats an arrangement fills", () => {
  it("fills the seats left to right, top to bottom", () => {
    const seats = seatsFor(5, 3);
    expect(seats.length).toBe(5);
    // Reading order matches the DOM order a screen reader follows.
    expect(seats[0].y).toBeLessThan(seats[3].y);
    expect(seats[1].x).toBeGreaterThan(seats[0].x);
    expect(seats[2].x).toBeGreaterThan(seats[1].x);
    expect(seats[3].x).toBe(seats[0].x);
  });

  it("keeps the seats inside the rank band", () => {
    for (const cols of [1, 2, 3, 7]) {
      for (const seat of seatsFor(11, cols)) {
        expect(seat.x).toBeGreaterThanOrEqual(RANK_BAND.x0);
        expect(seat.x).toBeLessThanOrEqual(RANK_BAND.x1);
        expect(seat.y).toBeGreaterThanOrEqual(RANK_BAND.y0);
        expect(seat.y).toBeLessThanOrEqual(RANK_BAND.y1);
      }
    }
  });

  it("never asks for more columns than there are fish", () => {
    const seats = seatsFor(2, 9);
    expect(seats.length).toBe(2);
    // Two fish, one row: side by side, and level with each other.
    expect(seats[0].y).toBe(seats[1].y);
    expect(seats[1].x).toBeGreaterThan(seats[0].x);
  });

  it("centres a lone fish rather than pinning it to a corner", () => {
    const [seat] = seatsFor(1, 3);
    expect(seat.x).toBeCloseTo((RANK_BAND.x0 + RANK_BAND.x1) / 2, 1);
    expect(seat.y).toBeCloseTo((RANK_BAND.y0 + RANK_BAND.y1) / 2, 1);
  });

  it("draws no seats for an empty tank", () => {
    expect(seatsFor(0, 3)).toEqual([]);
  });
});
