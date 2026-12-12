/**
 * Win view: an in-page, dismissible overlay (no browser alert) showing an ASCII
 * fish, the date or puzzle number, the solve time against that puzzle's par, the
 * species the solve added to the player's aquarium (tapping it opens the tank
 * page), and a Share button that copies a Wordle-style message to the clipboard.
 * The board is locked by the owner once a board is solved; this module only owns
 * show/hide and dismissal. The owner decides whether to replay on revisit so it
 * never forces a popup when a player reopens an already-solved date (task 8.3).
 */

import { formatTime } from "../share";
import { describePar, parResult } from "../core/par";
import type { Species } from "../core/species";

export interface WinModel {
  /** Local `YYYY-MM-DD` of the solved puzzle. */
  readonly date: string;
  /** One-based puzzle number that was solved. */
  readonly number: number;
  /** Official (first-solve) time in ms, or null if the solve was never timed. */
  readonly solvedMs: number | null;
  /** This attempt's time in ms when it differs from the official one (a replay). */
  readonly replayMs?: number | null;
  /** Which daily puzzle was solved; Classic when omitted. */
  readonly mode?: "classic" | "deep";
  /** The par time that solve was scored against, in ms. */
  readonly parMs: number;
  /** The species this solve earned, drawn on the overlay. */
  readonly species: Species;
  /**
   * Solved in Mlee Mode: say so, with no time, par result or fish. The par
   * result is never worked out for such a solve. Off when omitted.
   */
  readonly mlee?: boolean;
}

/** How long the "Copied!" confirmation stays on the Share button. */
const SHARE_FEEDBACK_MS = 2000;

/** ASCII fish glyph shown at the top of the overlay. */
const WIN_FISH = "<<<[~fish~]>>>";

export interface WinView {
  /** Show the overlay for a solved board. */
  show(model: WinModel): void;
  /** Hide the overlay. */
  hide(): void;
  /** Register a handler fired when the overlay is dismissed. */
  onDismiss(handler: () => void): void;
  /** Register the share action; it resolves to whether the copy succeeded. */
  onShare(handler: () => Promise<boolean>): void;
  /** Register the handler for tapping the fish this solve earned. */
  onEarnedTap(handler: () => void): void;
}

/** Wire up the win overlay element and return its controls. */
export function initWin(overlay: HTMLElement): WinView {
  const body = document.createElement("div");
  body.className = "win-box";

  const art = document.createElement("pre");
  art.textContent = WIN_FISH;

  const message = document.createElement("div");
  message.className = "fish-sub";

  const time = document.createElement("div");
  time.className = "win-time";

  // The fish this solve added, drawn with the same glyph the tank page uses. It
  // is a control: tapping it opens the aquarium, so the reward is also the way in.
  const earned = document.createElement("button");
  earned.type = "button";
  earned.className = "win-earned";
  earned.setAttribute("aria-label", "See your aquarium");

  const replay = document.createElement("div");
  replay.className = "fish-sub win-replay";

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "win-share";
  shareBtn.textContent = "Share";

  const hint = document.createElement("p");
  hint.className = "win-hint";
  hint.textContent = "tap outside to close";

  body.append(art, message, time, earned, replay, shareBtn, hint);
  overlay.appendChild(body);

  let shareHandler: (() => Promise<boolean>) | null = null;
  let earnedHandler: (() => void) | null = null;
  let feedbackTimer: ReturnType<typeof setTimeout> | undefined;
  earned.addEventListener("click", () => {
    if (earnedHandler) earnedHandler();
  });
  shareBtn.addEventListener("click", async () => {
    if (!shareHandler) return;
    const ok = await shareHandler();
    shareBtn.textContent = ok ? "Copied!" : "Copy failed";
    shareBtn.toggleAttribute("data-copied", ok);
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      shareBtn.textContent = "Share";
      shareBtn.removeAttribute("data-copied");
    }, SHARE_FEEDBACK_MS);
  });

  const view: WinView = {
    show(model: WinModel) {
      const name = model.mode === "deep" ? "Deep" : "Puzzle";
      clearTimeout(feedbackTimer);
      shareBtn.textContent = "Share";
      shareBtn.removeAttribute("data-copied");
      overlay.classList.remove("win-hidden");
      if (model.mlee) {
        message.textContent = `${name} #${model.number} (${model.date}) solved in Mlee Mode!`;
        for (const el of [time, earned, replay]) {
          el.textContent = "";
          el.hidden = true;
        }
        return;
      }
      message.textContent = `${name} #${model.number} (${model.date}) solved!`;
      // Par rides on the time line, so an untimed solve claims neither a time
      // nor a par result rather than reading the missing time as zero.
      const result = parResult(model.solvedMs, model.parMs);
      time.textContent = result === null ? "" : `⏱️ ${formatTime(model.solvedMs!)} · ${describePar(result)}`;
      time.hidden = result === null;
      // The rarity claim goes with the fish, so it is hidden for an untimed solve
      // too, even though that board still holds a backfilled common fish.
      earned.textContent = result === null ? "" : `+ ${model.species.glyph} ${model.species.name}`;
      earned.hidden = result === null;
      const isReplay = model.replayMs != null && model.replayMs !== model.solvedMs;
      replay.textContent = isReplay ? `this replay: ${formatTime(model.replayMs!)}` : "";
      replay.hidden = !isReplay;
    },
    hide() {
      overlay.classList.add("win-hidden");
    },
    onDismiss(handler: () => void) {
      // Tap anywhere on the backdrop (not the box itself) to dismiss.
      overlay.addEventListener("click", (event: MouseEvent) => {
        if (event.target === overlay) handler();
      });
    },
    onShare(handler: () => Promise<boolean>) {
      shareHandler = handler;
    },
    onEarnedTap(handler: () => void) {
      earnedHandler = handler;
    },
  };

  return view;
}
