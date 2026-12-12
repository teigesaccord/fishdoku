/**
 * Rules for Fishdoku boards: conflict detection and solved detection.
 *
 * Pure logic with no DOM access, so it can be unit-tested headlessly. A board
 * is judged against a puzzle's pond layout using the placement rules from the
 * `puzzle-rules` spec: exactly one fish per row, column and pond, plus no two
 * fish touching (orthogonally or diagonally).
 */

import type { Puzzle, Board } from "./puzzle";
import { CellState, rowOf, colOf } from "./puzzle";

/** Indices of every cell currently marked with a fish. */
function fishIndices(board: Board): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.cells.length; i++) {
    if (board.cells[i] === CellState.FISH) out.push(i);
  }
  return out;
}

/** Whether two marked fish participate in a rule violation together. */
function fishConflict(
  i: number,
  j: number,
  size: number,
  puzzle: Puzzle,
): boolean {
  const ri = rowOf(i, size);
  const ci = colOf(i, size);
  const rj = rowOf(j, size);
  const cj = colOf(j, size);
  // Two fish in the same row.
  if (ri === rj) return true;
  // Two fish in the same column.
  if (ci === cj) return true;
  // Two fish in the same pond.
  if (puzzle.ponds[i] === puzzle.ponds[j]) return true;
  // Two fish touching orthogonally or diagonally.
  const dr = Math.abs(ri - rj);
  const dc = Math.abs(ci - cj);
  if (dr <= 1 && dc <= 1) return true;
  return false;
}

/** The set of fish indices that participate in a rule violation. */
export function conflicts(puzzle: Puzzle, board: Board): Set<number> {
  const size = puzzle.size;
  const result = new Set<number>();
  const fishes = fishIndices(board);
  for (let a = 0; a < fishes.length; a++) {
    for (let b = a + 1; b < fishes.length; b++) {
      const i = fishes[a];
      const j = fishes[b];
      if (fishConflict(i, j, size, puzzle)) {
        result.add(i);
        result.add(j);
      }
    }
  }
  return result;
}

/**
 * The empty cells a fish on the board rules out (Mlee Mode's automatic marks):
 * every empty cell sharing a row, column or pond with a fish, or touching one
 * (including diagonally). Fish cells and cells the player ruled out by hand are
 * never returned, and the result is worked out fresh from the fish on the board,
 * so removing a fish drops only the marks no other fish still causes.
 */
export function ruledOutBy(puzzle: Puzzle, board: Board): Set<number> {
  const size = puzzle.size;
  const result = new Set<number>();
  const fishes = fishIndices(board);
  if (fishes.length === 0) return result;
  for (let i = 0; i < board.cells.length; i++) {
    if (board.cells[i] !== CellState.EMPTY) continue;
    const r = rowOf(i, size);
    const c = colOf(i, size);
    for (const f of fishes) {
      const fr = rowOf(f, size);
      const fc = colOf(f, size);
      if (
        r === fr ||
        c === fc ||
        puzzle.ponds[i] === puzzle.ponds[f] ||
        (Math.abs(r - fr) <= 1 && Math.abs(c - fc) <= 1)
      ) {
        result.add(i);
        break;
      }
    }
  }
  return result;
}

/** Whether the board is solved: exactly N fish and none in conflict. */
export function isSolved(puzzle: Puzzle, board: Board): boolean {
  if (board.cells.length !== puzzle.size * puzzle.size) return false;
  let count = 0;
  for (let i = 0; i < board.cells.length; i++) {
    if (board.cells[i] === CellState.FISH) count++;
  }
  if (count !== puzzle.size) return false;
  return conflicts(puzzle, board).size === 0;
}
