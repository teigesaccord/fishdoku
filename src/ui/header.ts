/**
 * Header view: ASCII title, a Classic / Deep mode switch, puzzle number + date +
 * weekday + par, a running timer, a solved
 * badge (tappable to reopen the win/share screen), and wired
 * prev/next buttons disabled at the available bounds. Navigation itself lives in
 * main (via the router); this module only reports tap events so it stays small
 * and testable. The clear button's two-tap confirmation lives in main too (8.2).
 *
 * The header also carries the Mlee Mode toggle. While Mlee is on, the timer and
 * the par are hidden. The toggle only reports taps: whether a tap needs the
 * "no fish" confirmation, and what it changes, is decided by the app, which
 * shows the pending confirmation through `setMleePending`.
 */

import { formatTime } from "../share";
import { weekdayName } from "../core/daily";

/** Decorative ASCII fish used as the app title. */
const TITLE_ART = "<<<[~fish~]>>>";

export interface HeaderModel {
  /** Local `YYYY-MM-DD` for the current puzzle. */
  readonly date: string;
  /** One-based puzzle number (#1 at launch). */
  readonly number: number;
  /** Whether the board is already solved (loaded from storage). */
  readonly solved: boolean;
  /** Whether an earlier playable puzzle exists. */
  readonly canPrev: boolean;
  /** Whether a later playable puzzle exists. */
  readonly canNext: boolean;
  /** Which daily puzzle is shown; Classic when omitted. */
  readonly mode?: "classic" | "deep";
  /** That puzzle's par time in ms, from the scoring table. */
  readonly parMs: number;
  /** Mlee Mode is on right now: timer and par hidden. Off when omitted. */
  readonly mlee?: boolean;
  /** Mlee is held on (turned on before the first solve) and can't be turned off. */
  readonly mleeLocked?: boolean;
  /** This is a Mlee puzzle: its solved badge says so. */
  readonly mleePuzzle?: boolean;
}

/** Label for the Mlee toggle while it waits for its confirming second tap. */
export const MLEE_CONFIRM_LABEL = "Mlee on? No fish today. Tap again";

/** Title on the toggle while it is held on. */
export const MLEE_LOCKED_TITLE = "Mlee Mode stays on until this puzzle is solved";

export interface HeaderControls {
  prevBtn: HTMLButtonElement;
  nextBtn: HTMLButtonElement;
}

export interface HeaderView {
  /** Update label, solved badge and nav-disabled state from the model. */
  render(model: HeaderModel): void;
  /** Register a handler fired when the previous-day button is tapped. */
  onPrev(handler: () => void): void;
  /** Register a handler fired when the next-day button is tapped. */
  onNext(handler: () => void): void;
  /** Update the timer readout (called every tick, so it touches only the timer). */
  setTime(ms: number | null): void;
  /** Register a handler fired when the solved badge is tapped. */
  onSolvedTap(handler: () => void): void;
  /** Register a handler fired when the player picks a mode in the mode switch. */
  onModeChange(handler: (mode: "classic" | "deep") => void): void;
  /** Register a handler fired when the Mlee toggle is tapped (never while disabled). */
  onMleeTap(handler: () => void): void;
  /** Show or clear the "no fish" confirmation prompt on the Mlee toggle. */
  setMleePending(pending: boolean): void;
}

/** The two modes in switch order, with their button labels. */
const MODES: ReadonlyArray<{ readonly mode: "classic" | "deep"; readonly label: string }> = [
  { mode: "classic", label: "Classic" },
  { mode: "deep", label: "Deep" },
];

/** Build the header once and return it for later state updates. */
export function initHeader(root: HTMLElement, controls: HeaderControls): HeaderView {
  const title = document.createElement("div");
  title.className = "fish-title";
  title.textContent = TITLE_ART;

  const sub = document.createElement("p");
  sub.className = "fish-sub";

  const timer = document.createElement("div");
  timer.className = "fish-timer";
  timer.setAttribute("aria-label", "Elapsed time");
  timer.setAttribute("role", "timer");

  const solvedBadge = document.createElement("button");
  solvedBadge.type = "button";
  solvedBadge.className = "solved-badge";
  solvedBadge.title = "Show result & share";
  solvedBadge.hidden = true;

  // Mode switch: a two-button segmented control (Classic / Deep).
  const modeSwitch = document.createElement("div");
  modeSwitch.className = "mode-switch";
  modeSwitch.setAttribute("role", "group");
  modeSwitch.setAttribute("aria-label", "Puzzle mode");
  const modeButtons = MODES.map(({ mode, label }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mode-btn";
    btn.dataset.mode = mode;
    btn.textContent = label;
    btn.setAttribute("aria-pressed", String(mode === "classic"));
    modeSwitch.append(btn);
    return btn;
  });

  // Mlee Mode toggle, sitting beside the timer (which it replaces while on).
  const mleeBtn = document.createElement("button");
  mleeBtn.type = "button";
  mleeBtn.className = "mlee-toggle";

  const status = document.createElement("div");
  status.className = "fish-status";
  status.append(timer, mleeBtn);

  root.append(title, modeSwitch, sub, status, solvedBadge);

  /** The last rendered Mlee state, so the pending prompt can revert to it. */
  let mleeOn = false;
  let pending = false;
  function renderMlee(): void {
    mleeBtn.textContent = pending ? MLEE_CONFIRM_LABEL : `Mlee ${mleeOn ? "on" : "off"}`;
    mleeBtn.setAttribute("aria-pressed", String(mleeOn));
    if (pending) mleeBtn.dataset.confirm = "";
    else delete mleeBtn.dataset.confirm;
  }

  const view: HeaderView = {
    render(model: HeaderModel) {
      const deep = model.mode === "deep";
      // The weekday is derived from the viewed date, never from the player's today,
      // so browsing to an earlier date always names the right day.
      sub.textContent =
        `${deep ? "Deep" : "Puzzle"} #${model.number} · ${model.date} · ${weekdayName(model.date)}` +
        // Par rides along with the label, so it is written once per load and never
        // on a timer tick. Mlee Mode hides it along with the timer.
        (model.mlee ? "" : ` · par ${formatTime(model.parMs)}`);
      timer.hidden = model.mlee === true;
      mleeOn = model.mlee === true;
      mleeBtn.disabled = model.mleeLocked === true;
      if (model.mleeLocked) mleeBtn.title = MLEE_LOCKED_TITLE;
      else mleeBtn.removeAttribute("title");
      mleeBtn.classList.toggle("mlee-toggle--held", model.mleeLocked === true);
      renderMlee();
      for (const btn of modeButtons) {
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === (model.mode ?? "classic")));
      }
      solvedBadge.hidden = !model.solved;
      const mleeSolve = model.solved && model.mleePuzzle === true;
      solvedBadge.textContent = !model.solved ? "" : mleeSolve ? "SOLVED IN MLEE ✓ · SHARE" : "SOLVED ✓ · SHARE";
      solvedBadge.classList.toggle("solved-badge--mlee", mleeSolve);
      controls.prevBtn.disabled = !model.canPrev;
      controls.nextBtn.disabled = !model.canNext;
    },
    onPrev(handler: () => void) {
      controls.prevBtn.addEventListener("click", handler);
    },
    onNext(handler: () => void) {
      controls.nextBtn.addEventListener("click", handler);
    },
    setTime(ms: number | null) {
      const text = ms === null ? "" : formatTime(ms);
      if (timer.textContent !== text) timer.textContent = text;
    },
    onSolvedTap(handler: () => void) {
      solvedBadge.addEventListener("click", handler);
    },
    onModeChange(handler: (mode: "classic" | "deep") => void) {
      for (const btn of modeButtons) {
        btn.addEventListener("click", () => handler(btn.dataset.mode as "classic" | "deep"));
      }
    },
    onMleeTap(handler: () => void) {
      mleeBtn.addEventListener("click", () => {
        if (!mleeBtn.disabled) handler();
      });
    },
    setMleePending(next: boolean) {
      pending = next;
      renderMlee();
    },
  };

  return view;
}
