import { describe, it, expect } from "vitest";
import type { Puzzle, Board } from "./puzzle";
import { CellState, idx } from "./puzzle";
import { conflicts, isSolved, ruledOutBy } from "./rules";

/** Build a puzzle from an explicit flat pond array. */
function puzzleFromPonds(size: number, ponds: number[]): Puzzle {
  return { size, ponds };
}

/** A puzzle where each column is its own pond (pond id == column). */
function columnLayout(size: number): Puzzle {
  const ponds = new Array<number>(size * size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      ponds[r * size + c] = c;
    }
  }
  return puzzleFromPonds(size, ponds);
}

/** A puzzle where each row is its own pond (pond id == row). */
function rowLayout(size: number): Puzzle {
  const ponds = new Array<number>(size * size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      ponds[r * size + c] = r;
    }
  }
  return puzzleFromPonds(size, ponds);
}

/** A board with fish on exactly the given cell indices. */
function boardWithFish(size: number, cells: number[]): Board {
  const arr = new Array<CellState>(size * size).fill(CellState.EMPTY);
  for (const i of cells) arr[i] = CellState.FISH;
  return { size, cells: arr };
}

describe("conflicts()", () => {
  it("flags two fish in the same row", () => {
    const p = columnLayout(7);
    const b = boardWithFish(7, [idx(0, 0, 7), idx(0, 5, 7)]);
    const c = conflicts(p, b);
    expect(c.has(idx(0, 0, 7))).toBe(true);
    expect(c.has(idx(0, 5, 7))).toBe(true);
  });

  it("flags two fish in the same column", () => {
    const p = rowLayout(7);
    const b = boardWithFish(7, [idx(0, 2, 7), idx(6, 2, 7)]);
    const c = conflicts(p, b);
    expect(c.has(idx(0, 2, 7))).toBe(true);
    expect(c.has(idx(6, 2, 7))).toBe(true);
  });

  it("flags two fish in the same pond", () => {
    // Different rows and columns, not adjacent, but share a pond.
    const size = 5;
    const ponds = new Array<number>(size * size).fill(1);
    ponds[idx(0, 0, size)] = 0;
    ponds[idx(2, 2, size)] = 0;
    const p = puzzleFromPonds(size, ponds);
    const b = boardWithFish(size, [idx(0, 0, size), idx(2, 2, size)]);
    const c = conflicts(p, b);
    expect(c.has(idx(0, 0, size))).toBe(true);
    expect(c.has(idx(2, 2, size))).toBe(true);
  });

  it("flags two diagonally touching fish", () => {
    // Different row/col/pond but orthogonally+diagonally adjacent.
    const p = columnLayout(7);
    const b = boardWithFish(7, [idx(2, 3, 7), idx(3, 4, 7)]);
    const c = conflicts(p, b);
    expect(c.has(idx(2, 3, 7))).toBe(true);
    expect(c.has(idx(3, 4, 7))).toBe(true);
  });

  it("does not flag fish that share nothing and never touch", () => {
    // One fish per row/col/pond (column layout), spaced so no adjacency.
    const size = 7;
    const p = columnLayout(size);
    const perm = [0, 2, 4, 6, 3, 5, 1]; // consecutive columns differ by > 1
    const cells = [];
    for (let r = 0; r < size; r++) cells.push(idx(r, perm[r], size));
    const b = boardWithFish(size, cells);
    expect(conflicts(p, b).size).toBe(0);
  });
});

describe("isSolved()", () => {
  it("reports a complete valid board as solved", () => {
    const size = 7;
    const p = columnLayout(size);
    const perm = [0, 2, 4, 6, 3, 5, 1];
    const cells = [];
    for (let r = 0; r < size; r++) cells.push(idx(r, perm[r], size));
    const b = boardWithFish(size, cells);
    expect(isSolved(p, b)).toBe(true);
  });

  it("reports an incomplete board as not solved", () => {
    const p = columnLayout(7);
    const b = boardWithFish(7, [idx(0, 0, 7), idx(1, 1, 7)]); // only 2 fish
    expect(isSolved(p, b)).toBe(false);
  });

  it("ignores ruled-out marks when a board is solved", () => {
    const size = 7;
    const p = columnLayout(size);
    const perm = [0, 2, 4, 6, 3, 5, 1];
    const cells = [];
    for (let r = 0; r < size; r++) cells.push(idx(r, perm[r], size));
    // Add some ruled-out marks on unrelated cells.
    cells.push(idx(2, 0, size), idx(4, 6, size), idx(6, 3, size));
    const arr = new Array<CellState>(size * size).fill(CellState.EMPTY);
    for (const i of cells.slice(0, size)) arr[i] = CellState.FISH;
    for (const i of cells.slice(size)) arr[i] = CellState.RULED_OUT;
    const b: Board = { size, cells: arr };
    expect(isSolved(p, b)).toBe(true);
  });

  it("is not solved with N fish when the row/column rule is broken", () => {
    const size = 6;
    const p = columnLayout(size);
    // Exactly N fish, all in distinct columns and ponds, but two share row 0 and
    // row 5 is empty: having N non-touching fish is not enough unless every row
    // and every column holds exactly one.
    const cells = [
      idx(0, 0, size),
      idx(0, 4, size),
      idx(1, 1, size),
      idx(2, 2, size),
      idx(3, 3, size),
      idx(4, 5, size),
    ];
    const b = boardWithFish(size, cells); // exactly N fish
    expect(cells.length).toBe(size);
    expect(isSolved(p, b)).toBe(false);
  });
});

describe("ruledOutBy()", () => {
  /** A 7x7 puzzle where the top-left 3x3 block is pond 0 and every other cell is pond 1. */
  function blockPuzzle(): Puzzle {
    const size = 7;
    const ponds = new Array<number>(size * size).fill(1);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ponds[idx(r, c, size)] = 0;
    return { size, ponds };
  }

  it("returns the row, column, pond and neighbours of a fish at (3,3)", () => {
    const size = 7;
    // Pond 0 is a 2x2 block in the far corner, so it is reached only through it.
    const ponds = new Array<number>(size * size).fill(1);
    for (const [r, c] of [[5, 5], [5, 6], [6, 5], [6, 6], [3, 3]]) ponds[idx(r, c, size)] = 0;
    const p: Puzzle = { size, ponds };
    const got = ruledOutBy(p, boardWithFish(size, [idx(3, 3, size)]));
    const expected = new Set<number>();
    for (let i = 0; i < size; i++) {
      expected.add(idx(3, i, size));
      expected.add(idx(i, 3, size));
    }
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) expected.add(idx(3 + dr, 3 + dc, size));
    for (const [r, c] of [[5, 5], [5, 6], [6, 5], [6, 6]]) expected.add(idx(r, c, size));
    expected.delete(idx(3, 3, size)); // the fish itself
    expect(got).toEqual(expected);
  });

  it("keeps a cell ruled out by two fish until both are gone", () => {
    const size = 7;
    const p = blockPuzzle();
    // (0,6) and (6,0) both rule out (0,0): row 0 and column 0.
    const shared = idx(0, 0, size);
    const both = ruledOutBy(p, boardWithFish(size, [idx(0, 6, size), idx(6, 0, size)]));
    expect(both.has(shared)).toBe(true);
    expect(ruledOutBy(p, boardWithFish(size, [idx(0, 6, size)])).has(shared)).toBe(true);
    expect(ruledOutBy(p, boardWithFish(size, [idx(6, 0, size)])).has(shared)).toBe(true);
    expect(ruledOutBy(p, boardWithFish(size, [])).size).toBe(0);
  });

  it("never returns fish cells or cells ruled out by hand", () => {
    const size = 7;
    const p = blockPuzzle();
    const b = boardWithFish(size, [idx(3, 3, size), idx(0, 6, size)]);
    b.cells[idx(3, 0, size)] = CellState.RULED_OUT;
    const got = ruledOutBy(p, b);
    expect(got.has(idx(3, 3, size))).toBe(false);
    expect(got.has(idx(0, 6, size))).toBe(false);
    expect(got.has(idx(3, 0, size))).toBe(false);
    // Its neighbour in the same row is still an automatic mark.
    expect(got.has(idx(3, 1, size))).toBe(true);
  });
});
