/**
 * Board persistence for Fishdoku.
 *
 * Each day's board is stored as a JSON object `{ cells, solved, elapsedMs,
 * solvedMs }` under the key `fishdoku:v1:board:<YYYY-MM-DD>` (Classic) or
 * `fishdoku:v1:deep:<YYYY-MM-DD>` (Deep Water, 2*N*N cells), where `cells` is a
 * digit string of length N*N ("0" empty, "1" ruled out, "2" fish), `solved`
 * marks completion, `elapsedMs` is the time spent on the board so far, and
 * `solvedMs` is the time of the first solve (kept even if the board is cleared
 * and replayed, so a shared time can't be improved by replaying). The timing
 * fields are optional on read so boards saved before the timer still load.
 * Two more optional booleans belong to Mlee Mode: `forfeit` marks a puzzle
 * where Mlee was turned on before its first solve (it can never earn a fish),
 * and `assist` records whether Mlee is on right now. Both read as `false` when
 * absent, so boards saved before Mlee Mode load unchanged.
 *
 * Every localStorage access is wrapped in try/catch. If storage throws (blocked
 * cookies, private window quota errors, missing API), the wrapper falls back to
 * an in-memory map so the game still works. The fallback never persists across
 * reloads, but keeps a session consistent within one page load.
 *
 * The personal aquarium is one more key, `fishdoku:v1:aquarium`: a JSON array of
 * the fish the player has earned, `{ mode, date, tier, timeMs, parMs }`. It is
 * append-only and deduped on `(mode, date)`, and it shares the same try/catch
 * fallback as the board keys, so a blocked storage still shows the fish earned
 * during the current visit. One last key, `fishdoku:v1:tank-order`, remembers
 * how the player left their fish arranged; it holds a single arrangement name
 * and can never affect the aquarium or any board.
 */

import type { CellState } from "./core/puzzle";
import type { Mode } from "./core/daily";
import { encodeCells, decodeCells } from "./core/puzzle";
import { parseDate } from "./core/daily";
import { COMMON_TIER, RAREST_TIER } from "./core/par";
import type { OrderKey } from "./core/order";
import { DEFAULT_ORDER, isOrderKey } from "./core/order";

/** Namespace for all persisted keys; bump when the schema changes. */
export const STORAGE_PREFIX = "fishdoku:v1:board:";

/** Namespace for Deep Water tanks (same payload, 2*N*N cells). */
export const DEEP_STORAGE_PREFIX = "fishdoku:v1:deep:";

/** The whole aquarium lives under one key: a JSON array of earned fish. */
export const AQUARIUM_KEY = "fishdoku:v1:aquarium";

/** A board's persisted representation: a digit string of cell states plus solved flag. */
export interface StoredBoard {
  /** Digit string ("0"/"1"/"2") of length N*N, row-major. */
  readonly cells: string;
  /** Whether the puzzle has been fully and correctly solved. */
  readonly solved: boolean;
  /** Milliseconds spent on the board so far (0 if never timed). */
  readonly elapsedMs: number;
  /** Milliseconds taken by the first solve, or null if unsolved or untimed. */
  readonly solvedMs: number | null;
  /** Mlee was turned on before the first solve: this puzzle earns no fish, ever. */
  readonly forfeit: boolean;
  /** Mlee Mode is on right now (timer hidden, automatic rule-out shown). */
  readonly assist: boolean;
}

/** The localStorage key for a given `YYYY-MM-DD` date in a mode (Classic by default). */
export function storageKey(date: string, mode: Mode = "classic"): string {
  return `${mode === "deep" ? DEEP_STORAGE_PREFIX : STORAGE_PREFIX}${date}`;
}

interface StoredPayload {
  cells: string;
  solved: boolean;
  elapsedMs?: number;
  solvedMs?: number | null;
  forfeit?: boolean;
  assist?: boolean;
}

/** A finite, non-negative millisecond count, or null. */
function validMs(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

/** In-memory fallback, keyed by the same localStorage key strings. */
const memory = new Map<string, string>();

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Read a raw value, transparently falling back to the in-memory map. */
function readRaw(key: string): string | null {
  const ls = storage();
  try {
    if (ls) return ls.getItem(key);
  } catch {
    // fall through to memory
  }
  return memory.get(key) ?? null;
}

/** Write a raw value, transparently falling back to the in-memory map. */
function writeRaw(key: string, value: string): void {
  const ls = storage();
  try {
    if (ls) {
      ls.setItem(key, value);
      return;
    }
  } catch {
    // fall through to memory
  }
  memory.set(key, value);
}

/** Clear the in-memory fallback map. Exposed for tests. */
export function __clearMemoryForTests(): void {
  memory.clear();
}

/** Read today's board from storage, or null if absent/unreadable/corrupt. */
export function readBoard(date: string, mode: Mode = "classic"): StoredBoard | null {
  const raw = readRaw(storageKey(date, mode));
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPayload>;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.cells !== "string") return null;
    if (typeof parsed.solved !== "boolean") return null;
    // Decode then re-encode to validate the digit string and normalize it.
    const decoded = decodeCells(parsed.cells);
    const cells = encodeCells(decoded);
    return {
      cells,
      solved: parsed.solved,
      elapsedMs: validMs(parsed.elapsedMs) ?? 0,
      solvedMs: validMs(parsed.solvedMs),
      forfeit: parsed.forfeit === true,
      assist: parsed.assist === true,
    };
  } catch {
    return null; // corrupt payload -> treat as missing
  }
}

/** Persist a board on every change, falling back to memory if localStorage fails. */
export function writeBoard(
  date: string,
  board: {
    readonly size: number;
    readonly cells: CellState[];
    readonly solved: boolean;
    readonly elapsedMs?: number;
    readonly solvedMs?: number | null;
    readonly forfeit?: boolean;
    readonly assist?: boolean;
  },
  mode: Mode = "classic",
): void {
  const payload = JSON.stringify({
    cells: encodeCells(board.cells),
    solved: board.solved,
    elapsedMs: Math.round(board.elapsedMs ?? 0),
    solvedMs: board.solvedMs == null ? null : Math.round(board.solvedMs),
    forfeit: board.forfeit === true,
    assist: board.assist === true,
  });
  writeRaw(storageKey(date, mode), payload);
}

// ---------------------------------------------------------------------------
// The aquarium: one append-only record of earned fish, shared by both modes.
//
// Stored as a JSON array under `AQUARIUM_KEY`, each entry `{ mode, date, tier,
// timeMs, parMs }`. The tier and times are written at solve time, so retuning
// the par table later can never re-score a fish a player already earned. Entries
// are deduped on `(mode, date)`, which is what makes the write idempotent: no
// sequence of clears, replays, reloads or revisits can add a second fish.

/** One earned fish: the solve that earned it and what that solve was worth. */
export interface AquariumEntry {
  /** Which mode the puzzle was played in. */
  readonly mode: Mode;
  /** Local `YYYY-MM-DD` of the solved puzzle. */
  readonly date: string;
  /** Rarity tier the solve earned, 1 (common) .. 4 (rarest). */
  readonly tier: number;
  /** Solve time in ms, or null for a board solved before times were recorded. */
  readonly timeMs: number | null;
  /** That puzzle's par in ms, kept so the par result can be shown later. */
  readonly parMs: number;
}

/** Whether a stored entry is structurally sound; anything else is dropped. */
function validEntry(value: unknown): value is AquariumEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Record<string, unknown>;
  if (entry.mode !== "classic" && entry.mode !== "deep") return false;
  if (typeof entry.date !== "string" || parseDate(entry.date) === null) return false;
  if (typeof entry.tier !== "number" || !Number.isInteger(entry.tier)) return false;
  if (entry.tier < COMMON_TIER || entry.tier > RAREST_TIER) return false;
  if (entry.timeMs !== null && validMs(entry.timeMs) === null) return false;
  return validMs(entry.parMs) !== null;
}

/** Read the whole aquarium, or an empty collection if absent/unreadable/corrupt. */
export function readAquarium(): AquariumEntry[] {
  const raw = readRaw(AQUARIUM_KEY);
  if (raw === null) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(validEntry);
  } catch {
    return []; // corrupt payload -> treat as empty
  }
}

/** Replace the stored collection wholesale. */
export function writeAquarium(entries: readonly AquariumEntry[]): void {
  writeRaw(AQUARIUM_KEY, JSON.stringify(entries));
}

/**
 * Add one fish for a solved puzzle, deduped on `(mode, date)`. Returns the
 * resulting collection so callers can render it without a second read. Adding
 * an existing `(mode, date)` changes nothing, which is what keeps replays,
 * revisits and the legacy backfill from inflating the aquarium.
 */
export function addFish(entry: AquariumEntry): AquariumEntry[] {
  const entries = readAquarium();
  for (const existing of entries) {
    if (existing.mode === entry.mode && existing.date === entry.date) return entries;
  }
  const next = [...entries, entry];
  writeAquarium(next);
  return next;
}

// ---------------------------------------------------------------------------
// How the player left their fish arranged. One key, one arrangement name:
// `fishdoku:v1:tank-order`. It is a view preference, so an unreadable or unknown
// value falls back to the default arrangement rather than failing, and writing
// it never touches the aquarium or a board.

/** The arrangement the tank page opens in. */
export const TANK_ORDER_KEY = "fishdoku:v1:tank-order";

/** The arrangement the player left the tank in, or the default if none was kept. */
export function readTankOrder(): OrderKey {
  const raw = readRaw(TANK_ORDER_KEY);
  return isOrderKey(raw) ? raw : DEFAULT_ORDER;
}

/** Remember an arrangement so the next visit to the tank page opens that way. */
export function writeTankOrder(order: OrderKey): void {
  if (!isOrderKey(order)) return;
  writeRaw(TANK_ORDER_KEY, order);
}
