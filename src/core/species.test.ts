import { describe, expect, it } from "vitest";
import { SPECIES, speciesFor, speciesForSolve } from "./species";
import { COMMON_TIER, RAREST_TIER } from "./par";

const MODES = ["classic", "deep"] as const;

describe("core/species: the species table", () => {
  it("holds four species per mode", () => {
    for (const mode of MODES) {
      expect(SPECIES[mode].length).toBe(RAREST_TIER - COMMON_TIER + 1);
      for (const species of SPECIES[mode]) {
        expect(species.name.length).toBeGreaterThan(0);
        expect(species.glyph.length).toBeGreaterThan(0);
      }
    }
  });

  it("gives all eight species a distinct glyph", () => {
    const glyphs = MODES.flatMap((mode) => SPECIES[mode].map((s) => s.glyph));
    expect(new Set(glyphs).size).toBe(8);
  });

  it("distinguishes species by shape, not by color", () => {
    // No glyph relies on a color-only marker: every one is built from ASCII fish
    // parts, and every pair differs in shape.
    const glyphs = MODES.flatMap((mode) => SPECIES[mode].map((s) => s.glyph));
    for (const glyph of glyphs) {
      expect(glyph).toMatch(/^[<>o\-~]+$/);
      expect(glyph).toContain("<");
    }
    // The two modes' sets never share a glyph, so a Deep fish reads as a different
    // animal rather than a recolored Classic one.
    const classicGlyphs = new Set(SPECIES.classic.map((s) => s.glyph));
    for (const species of SPECIES.deep) expect(classicGlyphs.has(species.glyph)).toBe(false);
    // Three of the four Deep glyphs carry a `~` so the sets read apart at a glance,
    // and no Classic glyph does.
    const tildes = SPECIES.deep.filter((s) => s.glyph.includes("~")).length;
    expect(tildes).toBe(3);
    for (const species of SPECIES.classic) expect(species.glyph).not.toContain("~");
  });

  it("differs between modes at the same tier", () => {
    for (let tier = COMMON_TIER; tier <= RAREST_TIER; tier++) {
      const classic = speciesFor("classic", tier);
      const deep = speciesFor("deep", tier);
      expect(deep.glyph).not.toBe(classic.glyph);
      expect(deep.name).not.toBe(classic.name);
    }
  });

  it("runs common to rare within a mode, and Deep rarer than Classic", () => {
    for (const mode of MODES) {
      const ranks = SPECIES[mode].map((s) => s.rarity);
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b)); // tier order = rarity order
      expect(new Set(ranks).size).toBe(ranks.length);
    }
    for (let tier = COMMON_TIER; tier <= RAREST_TIER; tier++) {
      expect(speciesFor("deep", tier).rarity).toBeGreaterThan(speciesFor("classic", tier).rarity);
    }
    // Ranks cover all eight species exactly once.
    const ranks = MODES.flatMap((mode) => SPECIES[mode].map((s) => s.rarity)).sort((a, b) => a - b);
    expect(ranks).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("earns the rarest species for a solve under half par", () => {
    for (const mode of MODES) {
      const rarest = speciesFor(mode, RAREST_TIER);
      expect(speciesForSolve(mode, 10_000, 60_000)).toEqual(rarest);
    }
  });

  it("earns the common species for an untimed solve", () => {
    for (const mode of MODES) {
      expect(speciesForSolve(mode, null, 60_000)).toEqual(speciesFor(mode, COMMON_TIER));
    }
  });

  it("earns a rarer fish for a Deep solve at the same tier", () => {
    // Both solves tier 2: 55s against a 1:00 classic par, 3:20 against 6:00 deep.
    const classic = speciesForSolve("classic", 55_000, 60_000);
    const deep = speciesForSolve("deep", 200_000, 360_000);
    expect(deep.rarity).toBeGreaterThan(classic.rarity);
    expect(deep.glyph).not.toBe(classic.glyph);
  });

  it("rejects a tier outside the four", () => {
    expect(() => speciesFor("classic", 0)).toThrow(/no species/);
    expect(() => speciesFor("deep", RAREST_TIER + 1)).toThrow(/no species/);
  });
});
