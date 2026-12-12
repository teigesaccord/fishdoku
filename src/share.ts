/**
 * Solve-time formatting and the Wordle-style share message.
 *
 * The share text never reveals fish positions: it only carries the puzzle
 * number, grid size, solve time with its result against par and the species
 * earned, and a link back to that day's puzzle, so it is safe to paste into a
 * group chat before everyone has played.
 */

import { LAYERS } from "./core/deep/puzzle";
import { describePar, parResult } from "./core/par";

/** Format milliseconds as `m:ss`, or `h:mm:ss` from one hour up. */
export function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export interface ShareModel {
  /** One-based puzzle number. */
  readonly number: number;
  /** Local `YYYY-MM-DD` of the puzzle. */
  readonly date: string;
  /** Grid side length N. */
  readonly size: number;
  /** First-solve time in ms, or null for boards solved before the timer existed. */
  readonly solvedMs: number | null;
  /** The par time that solve was scored against, in ms. */
  readonly parMs: number;
  /** Species the solve earned, named on the time line. */
  readonly species: string;
  /** Absolute URL of the page (without hash); the date is appended as `#/date`. */
  readonly baseUrl: string;
  /** Which daily puzzle was solved; Classic when omitted. */
  readonly mode?: "classic" | "deep";
  /** A Mlee puzzle: say so, and omit the time, par result and species. */
  readonly mlee?: boolean;
}

/** Build the clipboard message for a solved puzzle. */
export function shareText(model: ShareModel): string {
  const deep = model.mode === "deep";
  const lines = [
    deep
      ? `Fishdoku Deep #${model.number} 🌊 ${LAYERS}×${model.size}×${model.size}`
      : `Fishdoku #${model.number} 🐟 ${model.size}×${model.size}`,
  ];
  // The first line stays exactly as before, so posts already shared still read
  // the same. Time, par result and species ride on one line, and an untimed
  // solve omits that whole line rather than claiming a zero time.
  // A Mlee puzzle never claims a time, a par result or a fish.
  const result = model.mlee ? null : parResult(model.solvedMs, model.parMs);
  if (model.mlee) lines.push("solved in Mlee Mode");
  if (result !== null) {
    lines.push(`⏱️ ${formatTime(model.solvedMs!)} · ${describePar(result)} · ${model.species}`);
  }
  lines.push(`${model.baseUrl}#/${deep ? "deep/" : ""}${model.date}`);
  return lines.join("\n");
}

/**
 * Copy text to the clipboard. Uses the async Clipboard API when available and
 * falls back to a hidden textarea + `execCommand("copy")` for older browsers
 * and non-secure contexts. Resolves to whether the copy succeeded.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
