import { describe, expect, it } from "vitest";
import { BED, DECOR_GLYPHS, GRAVEL, SURFACE, WATER, decorCount, decorFor, glyphWidth } from "./decor";
import { SPECIES } from "./species";

/** Every species glyph in the game, so nothing in the tank can be misread as a fish. */
const SPECIES_GLYPHS = new Set(
  Object.values(SPECIES)
    .flat()
    .map((species) => species.glyph),
);

describe("core/decor: the furniture of the tank", () => {
  it("furnishes even an empty tank", () => {
    // A tank with no fish is still a tank: the prompt reads better in a glass
    // that has a plant and a stone in it than in an empty box.
    expect(decorFor(0).length).toBeGreaterThanOrEqual(3);
    expect(decorCount(1)).toBe(3);
  });

  it("furnishes more as the collection grows, and stops short of a crowd", () => {
    expect(decorCount(8)).toBe(7);
    expect(decorCount(12)).toBe(9);
    // The cap is the point: furniture must never crowd the fish out of the water.
    expect(decorCount(16)).toBe(11);
    expect(decorCount(400)).toBe(11);
    expect(decorFor(400).length).toBe(11);
  });

  it("always plants something, at every collection size", () => {
    for (let n = 0; n <= 16; n++) {
      expect(decorFor(n).some((decor) => decor.kind === "plant")).toBe(true);
    }
  });

  it("furnishes the same tank for the same collection", () => {
    // Deterministic like everything else: a reload must not redecorate the tank.
    expect(decorFor(7)).toEqual(decorFor(7));
    expect(decorFor(1)).toEqual(decorFor(1));
  });

  it("stands the furniture on the bed and floats the bubbles in the water", () => {
    for (let n = 1; n <= 12; n++) {
      for (const decor of decorFor(n)) {
        const band = decor.kind === "bubble" ? WATER : BED;
        expect(decor.x).toBeGreaterThanOrEqual(band.x0);
        expect(decor.x).toBeLessThanOrEqual(band.x1);
        expect(decor.y).toBeGreaterThanOrEqual(band.y0);
        expect(decor.y).toBeLessThanOrEqual(band.y1);
      }
    }
  });

  it("puts a castle, a chest and an anchor in a full tank", () => {
    const kinds = new Set(decorFor(16).map((decor) => decor.kind));
    for (const kind of ["plant", "coral", "castle", "chest", "anchor", "rock", "shell", "bubble"] as const) {
      expect(kinds.has(kind)).toBe(true);
    }
  });

  it("spreads the furniture along the bed instead of stacking it", () => {
    const standing = decorFor(12)
      .filter((decor) => decor.kind !== "bubble")
      .sort((a, b) => a.x - b.x);
    expect(standing.length).toBeGreaterThan(4);
    for (let i = 1; i < standing.length; i++) {
      expect(standing[i].x - standing[i - 1].x).toBeGreaterThan(3);
    }
  });

  it("draws the furniture in plain ASCII, in shapes no fish wears", () => {
    for (const kind of Object.keys(DECOR_GLYPHS) as (keyof typeof DECOR_GLYPHS)[]) {
      for (const glyph of DECOR_GLYPHS[kind]) {
        const rows = glyph.split("\n");
        // Small enough to leave the water to the fish, even on a phone.
        expect(rows.length).toBeLessThanOrEqual(7);
        expect(glyphWidth(glyph)).toBeLessThanOrEqual(15);
        for (const row of rows) {
          expect(row).toMatch(/^[\x20-\x7E]+$/);
          // Not just "is not a fish": no row may even contain one.
          for (const fish of SPECIES_GLYPHS) expect(row.includes(fish)).toBe(false);
        }
      }
    }
  });

  it("draws a bed and a surface long enough to fill the glass at any width", () => {
    for (const line of [GRAVEL, SURFACE]) {
      expect(line).toMatch(/^[\x20-\x7E]+$/);
      expect(line.length).toBeGreaterThan(120);
    }
  });
});
