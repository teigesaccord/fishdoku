/**
 * The furniture of the tank: gravel, a surface line, swaying weed, coral, a
 * castle, a treasure chest, an anchor, shells, rocks and rising bubbles.
 *
 * Everything is ASCII, in keeping with the rest of the game, and the shapes are
 * chosen so none of them can be mistaken for one of the eight species glyphs
 * from `core/species.ts`. Placement is deterministic - the same collection
 * always gets the same tank - and spread over the width so the decorations do
 * not clump in one corner.
 *
 * Pure logic with no DOM access: this module says what goes where, `ui/tank.ts`
 * draws it.
 */

import { Rng } from "./rng";

/** What a decoration is, which is what decides where it sits and how it moves. */
export type DecorKind = "plant" | "coral" | "castle" | "chest" | "anchor" | "rock" | "shell" | "bubble";

/** Join the rows of a piece of ASCII art into one multi-line glyph. */
function art(...rows: string[]): string {
  return rows.join("\n");
}

/**
 * The ASCII art per kind. Bottom kinds are multi-line pieces drawn in a `pre`,
 * anchored by their base on the gravel; bubbles rise through open water.
 * Nothing here uses a character outside plain ASCII, and no row contains a
 * species glyph, so no piece of furniture can be read as a fish.
 */
export const DECOR_GLYPHS: Record<DecorKind, readonly string[]> = {
  plant: [
    art(" (", "  )", " (", "  )", " (", "  )"),
    art("  ) (", " ( ) )", "  ) (", " ( ) )", "  )|("),
    art("\\ | /", " \\|/", "\\ | /", " \\|/", "  |"),
  ],
  coral: [
    art("\\|/ \\|", " \\| |/", "  \\|/", "   |"),
    art(" _   _", "( \\_/ )", " \\   /_", "  | |/", "  | |"),
  ],
  castle: [
    art(
      "  |>        |>",
      "  |         |",
      " /^\\  ___  /^\\",
      " | |_|_|_|_| |",
      " |  []   []  |",
      " |    ___    |",
      " |___|   |___|",
    ),
    art("     |>", "    /^\\", " _  | |  _", "| |_| |_| |", "|  [] []  |", "|___| |___|"),
  ],
  chest: [
    art("  ______", " /  __  \\", "|==[__]==|", "|________|"),
    art("  ______", " /_.o.o_\\", "|==[__]==|", "|________|"),
  ],
  anchor: [art("   _", "  (_)", " --|--", "   |", "\\__|__/")],
  rock: [art("   __", " _/  \\_", "/  .   \\__"), art("  _", "_/ \\__")],
  shell: [art(" _.-._", "(_|_|_)"), art(" .-.", "(_@_)")],
  bubble: ["o", "O", "o\nO", "O\no\n o"],
};

/** The widest row of a glyph, in characters: how much of the bed it takes up. */
export function glyphWidth(glyph: string): number {
  return Math.max(...glyph.split("\n").map((row) => row.length));
}

/** The gravel bed, long enough to fill the tank at any width and clipped to it. */
export const GRAVEL = ",.;~".repeat(72);

/** The water's surface, drawn as a ripple line and clipped the same way. */
export const SURFACE = "~ ".repeat(72).trimEnd();

/** One decoration: what it is, its art, and where it sits in percent of the tank. */
export interface Decor {
  readonly kind: DecorKind;
  readonly glyph: string;
  readonly x: number;
  readonly y: number;
}

/**
 * The band bottom furniture sits in: just above the gravel, so plants and the
 * castle look like they are standing on the bed rather than floating.
 */
export const BED: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number } = {
  x0: 3,
  x1: 97,
  y0: 89,
  y1: 92,
};

/** The band bubbles rise through: open water, clear of the surface and the bed. */
export const WATER: { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number } = {
  x0: 8,
  x1: 92,
  y0: 40,
  y1: 82,
};

/**
 * How many decorations a tank gets. A single fish still gets a tank with a
 * plant and a stone; a full collection gets a furnished one, up to a cap so
 * the furniture never crowds the fish out of the water.
 */
export function decorCount(fishCount: number): number {
  return Math.min(11, 3 + Math.floor(fishCount / 2));
}

/** Round to two decimals so the values read cleanly in a style attribute. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The furniture for a collection of `fishCount` fish.
 *
 * Kinds are drawn from a fixed mix so a tank always has some greenery and at
 * least one thing with character, then stood in a line along the bed - which is
 * where furniture sits in a real tank - and dealt across it so nothing overlaps.
 * Bubbles are placed last and scattered through the water, since they belong
 * nowhere in particular.
 */
export function decorFor(fishCount: number): Decor[] {
  const n = decorCount(fishCount);
  if (n <= 0) return [];

  const rng = Rng.fromString(`decor:${fishCount}`);

  // A fixed mix, repeated as needed: greenery and a stone first, then bubbles
  // and the furniture, so even a small tank has a plant and something rising
  // through the water, and a big one has a castle, a chest and an anchor.
  const mix: DecorKind[] = [
    "plant", "rock", "bubble", "coral", "castle", "plant", "bubble", "chest", "shell", "plant", "anchor",
  ];
  const kinds = Array.from({ length: n }, (_, i) => mix[i % mix.length]);
  const glyphs = kinds.map((kind) => {
    const options = DECOR_GLYPHS[kind];
    return options[rng.nextInt(options.length)];
  });

  // The bed is a line, so the standing pieces are dealt across its width in an
  // order shuffled per collection, each given a share of the bed in proportion
  // to how wide its art is. A castle gets room for a castle, a shell gets room
  // for a shell, and nothing stands on top of anything else.
  const standing = kinds.flatMap((kind, i) => (kind === "bubble" ? [] : [i]));
  for (let i = standing.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [standing[i], standing[j]] = [standing[j], standing[i]];
  }
  const total = standing.reduce((sum, i) => sum + glyphWidth(glyphs[i]) + 2, 0);
  const at = new Map<number, { x: number; y: number }>();
  let cursor = BED.x0;
  for (const i of standing) {
    const share = ((glyphWidth(glyphs[i]) + 2) / total) * (BED.x1 - BED.x0);
    at.set(i, {
      x: round2(cursor + share * (0.4 + 0.2 * rng.next())),
      y: round2(BED.y0 + (BED.y1 - BED.y0) * rng.next()),
    });
    cursor += share;
  }

  return kinds.map((kind, i) => {
    // Bubbles take their own scattered spots rather than bed slots.
    const spot = at.get(i) ?? {
      x: round2(WATER.x0 + (WATER.x1 - WATER.x0) * rng.next()),
      y: round2(WATER.y0 + (WATER.y1 - WATER.y0) * rng.next()),
    };
    return { kind, glyph: glyphs[i], ...spot };
  });
}
