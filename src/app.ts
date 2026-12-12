/**
 * Fishdoku application orchestration: wire the pure core to the UI.
 *
 * All rule logic, puzzle generation and daily mapping live in core/. This module
 * owns only state and flow for one running app instance: pick the playable mode
 * and date, load its puzzle + board from storage, render through the UI modules,
 * save on every change, and react to navigation. It is exposed as a factory so
 * tests can construct an isolated instance against their own DOM instead of
 * hitting global state at import time. The production entry point (`main.ts`)
 * collects the real DOM elements, hands them in, and calls `start()`.
 *
 * Two modes share this one flow (timer, clear confirmation, win lock, saving):
 * Classic and Deep Water. What differs between them (generating the puzzle,
 * drawing the board, judging a solve) lives behind a small `ModeAdapter`. The
 * aquarium page (`#/tank`) shares the same instance too: it shows the collection
 * in place of a board, stops the clock and never writes a board record.
 *
 * Mlee Mode is two flags on the board record. `forfeit` is set when Mlee is
 * turned on before the puzzle's first solve and is never cleared: such a puzzle
 * can never earn a fish. `assist` is whether Mlee is on right now, which hides
 * the timer and par and draws the automatic rule-out marks. It is held on while
 * `forfeit` is set and the puzzle is unsolved, and toggles freely after a solve.
 */

import type { Puzzle } from "./core/puzzle";
import { CellState, decodeCells } from "./core/puzzle";
import { generate } from "./core/generator";
import { isSolved, ruledOutBy } from "./core/rules";
import type { DeepPuzzle } from "./core/deep/puzzle";
import { tankCellCount } from "./core/deep/puzzle";
import { generateDeep } from "./core/deep/generator";
import { deepRuledOutBy, isDeepSolved } from "./core/deep/rules";
import type { Mode } from "./core/daily";
import {
  canNextFor,
  canPrevFor,
  isPlayable,
  numberFor,
  seedFor,
  sizeFor,
  today,
  versionFor,
} from "./core/daily";
import { COMMON_TIER, parFor, tierFor } from "./core/par";
import { speciesFor } from "./core/species";
import type { AquariumEntry } from "./storage";
import { addFish, readAquarium, readBoard, readTankOrder, writeBoard, writeTankOrder } from "./storage";
import { currentRoute, goTank, navigateTo, redirectToAvailable } from "./router";
import { BoardController } from "./ui/board";
import { DeepBoardView } from "./ui/deep-board";
import { initTank } from "./ui/tank";
import type { HeaderModel } from "./ui/header";
import { initHeader } from "./ui/header";
import { initWin } from "./ui/win";
import type { WinModel } from "./ui/win";
import { copyToClipboard, shareText } from "./share";

/** How often the on-screen timer is refreshed. */
const TICK_MS = 250;

/** How long a two-tap control waits for its confirming second tap. */
const CONFIRM_WINDOW_MS = 3000;

/** A control that acts only on a second tap within a short window. */
interface TwoTap {
  /** First tap arms it; a second tap within the window confirms. */
  tap(): void;
  /** Drop a pending confirmation without acting. */
  reset(): void;
}

/**
 * The shared two-tap confirmation: the first tap arms it (`arm` shows the
 * prompt), and a second tap within the window disarms it and runs `confirm`.
 * Left alone, it disarms itself when the window ends.
 */
function twoTap(ui: { arm(): void; disarm(): void }, confirm: () => void): TwoTap {
  let deadline = 0; // 0 = no pending confirmation
  const disarm = () => {
    deadline = 0;
    ui.disarm();
  };
  return {
    tap() {
      const now = Date.now();
      if (deadline !== 0 && now <= deadline) {
        disarm();
        confirm();
        return;
      }
      deadline = now + CONFIRM_WINDOW_MS;
      ui.arm();
      setTimeout(() => {
        if (deadline !== 0 && Date.now() >= deadline) disarm();
      }, CONFIRM_WINDOW_MS);
    },
    reset() {
      if (deadline !== 0) disarm();
    },
  };
}

/** The DOM elements the app owns, collected by the entry point. */
export interface AppElements {
  readonly boardRoot: HTMLElement;
  readonly headerRoot: HTMLElement;
  readonly prevBtn: HTMLButtonElement;
  readonly nextBtn: HTMLButtonElement;
  readonly clearBtn: HTMLButtonElement;
  readonly winOverlay: HTMLElement;
  /**
   * Container for the Deep Water tank, shown instead of `boardRoot` in Deep
   * mode. Created next to `boardRoot` when the entry point does not supply one.
   */
  readonly deepRoot?: HTMLElement;
  /**
   * Container for the aquarium page (`#/tank`), hidden while a puzzle is shown.
   * Created next to `boardRoot` when the entry point does not supply one.
   */
  readonly tankRoot?: HTMLElement;
  /**
   * Control that opens the aquarium page, sitting in the controls row beside
   * Clear. Disabled while the tank page is open. Created next to `clearBtn`
   * when the entry point does not supply one.
   */
  readonly tankBtn?: HTMLButtonElement;
}

/** Handle returned to the entry point and to tests. */
export interface App {
  /** Bootstrap: ensure a valid date, load it, and follow browser back/forward. */
  start(): void;
  /** The current playable date (readable by tests). */
  currentDate: () => string;
  /** The current mode (readable by tests). */
  currentMode: () => Mode;
  /** Switch to a mode, keeping the date when it is playable there (else today). */
  switchMode(mode: Mode): void;
  /** Open the aquarium page, leaving the date that was on screen untouched. */
  openTank(): void;
  /** Reset the current date's board to empty so it can be replayed. */
  clear(): void;
  /**
   * Install the two-tap "really clear?" confirmation on today's clear button.
   * `handler` runs only on the second tap within a few-second window. Tests may
   * instead dispatch clicks directly on the button element they passed in.
   */
  onClearTap(handler: () => void): void;
}

/** What differs between Classic and Deep Water for one loaded date. */
interface ModeAdapter {
  /** Generate the puzzle for a date, configure its board view and return the cell count. */
  setup(date: string): number;
  /** Draw the player's cells, with Mlee's automatic marks (empty when Mlee is off). */
  render(cells: CellState[], date: string, autoMarks: ReadonlySet<number>): void;
  /** The empty cells the fish on the board rule out (Mlee's automatic marks). */
  ruledOut(cells: CellState[]): Set<number>;
  /** Whether the cells solve the loaded puzzle. */
  isSolved(cells: CellState[]): boolean;
  /** That date's par time in ms, from the scoring table for this mode. */
  parMs(date: string): number;
  /** Show this mode's board and hide the other one. */
  show(): void;
}

/** Build an isolated app instance from its DOM elements (does not start it). */
export function createApp(elements: AppElements): App {
  const { boardRoot, headerRoot, prevBtn, nextBtn, clearBtn, winOverlay } = elements;

  /** Deep Water container: supplied, or created right after the classic board. */
  const deepRoot =
    elements.deepRoot ??
    (() => {
      const el = document.createElement("div");
      el.id = "deep-board";
      boardRoot.insertAdjacentElement("afterend", el);
      return el;
    })();
  deepRoot.hidden = true;

  /** Aquarium container for `#/tank`: supplied, or created next to the boards. */
  const tankRoot =
    elements.tankRoot ??
    (() => {
      const el = document.createElement("div");
      el.id = "tank";
      boardRoot.insertAdjacentElement("afterend", el);
      return el;
    })();
  tankRoot.hidden = true;

  /** Aquarium control for `#/tank`: supplied, or created right after the clear button. */
  const tankBtn =
    elements.tankBtn ??
    (() => {
      const el = document.createElement("button");
      el.type = "button";
      el.id = "tank-btn";
      el.textContent = "Tank";
      clearBtn.insertAdjacentElement("afterend", el);
      return el;
    })();

  /** One controller reused across dates; it resizes its grid when the size changes. */
  const board = new BoardController(boardRoot, onTap);
  /** The Deep Water view is built on first use so Classic-only sessions never pay for it. */
  let deepView: DeepBoardView | null = null;

  const headerView = initHeader(headerRoot, { prevBtn, nextBtn });
  headerView.onPrev(() => goToRelative(-1));
  headerView.onNext(() => goToRelative(1));
  headerView.onModeChange((target) => switchMode(target));
  const winView = initWin(winOverlay);
  winView.onDismiss(() => {
    if (solved) hideAndLockSolved();
  });
  winView.onShare(() =>
    copyToClipboard(
      shareText({
        mode,
        number: numberFor(mode, current),
        date: current,
        size: sizeFor(mode, current),
        solvedMs,
        parMs: fish?.parMs ?? parMs,
        species: speciesFor(mode, fish?.tier ?? COMMON_TIER).name,
        baseUrl: window.location.origin + window.location.pathname,
        // Only whether this is a Mlee puzzle changes the text, never whether
        // Mlee happens to be on while sharing.
        mlee: forfeit,
      }),
    ),
  );
  headerView.onSolvedTap(() => {
    if (solved) showWin();
  });
  headerView.onMleeTap(() => onMleeTap());
  // Tapping the fish the win screen just showed closes it and opens the aquarium,
  // so the reward the player just earned is also the way into the collection.
  winView.onEarnedTap(() => {
    if (solved) hideAndLockSolved();
    openTank();
  });

  /** The aquarium page view, built once and shown only on the `#/tank` route. */
  const tankView = initTank(tankRoot);
  tankView.onPlayToday(() => playToday());
  // The arrangement the player last chose is theirs to keep: the tank page opens
  // the way it was left. Only the arrangement name is stored, never a board.
  tankView.onOrder((order) => writeTankOrder(order));
  // The controls row keeps a permanent way into the aquarium, so the collection
  // is reachable even in a visit where nothing gets solved.
  tankBtn.addEventListener("click", () => openTank());

  /** The player's board for the current date, plus whether it is solved. */
  let cells: CellState[] = [];
  let solved = false;
  let current = "";
  let mode: Mode = "classic";
  /** Whether the aquarium page is showing instead of a puzzle. */
  let onTank = false;
  /** This puzzle is a Mlee puzzle (Mlee turned on before its first solve): no fish, ever. */
  let forfeit = false;
  /** Mlee Mode is on right now for this puzzle. */
  let assist = false;

  /** The classic puzzle backing `current`; cached so taps never regenerate a size-11 grid. */
  let currentPuzzle: Puzzle | null = null;
  /** The Deep Water tank backing `current` in Deep mode. */
  let currentTank: DeepPuzzle | null = null;

  const adapters: Record<Mode, ModeAdapter> = {
    classic: {
      setup(date) {
        const size = sizeFor("classic", date);
        currentPuzzle = generate(versionFor("classic", date), seedFor("classic", date), size);
        board.setPuzzle(currentPuzzle);
        return size * size;
      },
      render(c, date, autoMarks) {
        const size = currentPuzzle?.size ?? sizeFor("classic", date);
        board.render({ size, cells: c }, { directionSeed: date, autoMarks });
      },
      ruledOut(c) {
        return currentPuzzle ? ruledOutBy(currentPuzzle, { size: currentPuzzle.size, cells: c }) : new Set();
      },
      isSolved(c) {
        const size = currentPuzzle?.size ?? sizeFor("classic", current);
        const pondLayout = currentPuzzle?.ponds ?? new Array(size).fill(0);
        return isSolved({ size, ponds: pondLayout }, { size, cells: c });
      },
      parMs(date) {
        return parFor("classic", date);
      },
      show() {
        boardRoot.hidden = false;
        deepRoot.hidden = true;
      },
    },
    deep: {
      setup(date) {
        const size = sizeFor("deep", date);
        currentTank = generateDeep(versionFor("deep", date), seedFor("deep", date), size);
        deepView ??= new DeepBoardView(deepRoot, onTap);
        deepView.setPuzzle(currentTank);
        return tankCellCount(size);
      },
      render(c, date, autoMarks) {
        if (!deepView || !currentTank) return;
        deepView.render({ size: currentTank.size, cells: c }, { directionSeed: date, autoMarks });
      },
      ruledOut(c) {
        return currentTank ? deepRuledOutBy(currentTank, { size: currentTank.size, cells: c }) : new Set();
      },
      isSolved(c) {
        return currentTank !== null && isDeepSolved(currentTank, { size: currentTank.size, cells: c });
      },
      parMs(date) {
        return parFor("deep", date);
      },
      show() {
        boardRoot.hidden = true;
        deepRoot.hidden = false;
      },
    },
  };

  /** The adapter for the current mode. */
  function adapter(): ModeAdapter {
    return adapters[mode];
  }

  // Solve timer. Time accrues only while the current date is on screen, unsolved
  // and the tab is visible; it is persisted with the board so reloads and
  // switching days pick up where the player left off.
  /** Time banked on this board, excluding the segment currently running. */
  let elapsedMs = 0;
  /** `Date.now()` when the running segment started, or null while paused. */
  let runningSince: number | null = null;
  /** The official first-solve time; replays after a clear never change it. */
  let solvedMs: number | null = null;
  /** That date's par in ms, from the scoring table; shown in the header label. */
  let parMs = 0;
  /** The fish the current date earned, or null while that date is unsolved. */
  let fish: AquariumEntry | null = null;

  /** Total time on this board including the running segment. */
  function totalElapsed(): number {
    return elapsedMs + (runningSince === null ? 0 : Date.now() - runningSince);
  }

  /** Bank the running segment and stop the clock. */
  function pauseClock(): void {
    elapsedMs = totalElapsed();
    runningSince = null;
  }

  /** Start the clock if the board is unsolved and the page is visible. */
  function resumeClock(): void {
    // Time only accrues on a puzzle: the tank page never runs the clock.
    if (solved || runningSince !== null || onTank) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    runningSince = Date.now();
  }

  /** Refresh the header readout: live time while playing, official time once solved. */
  function renderTime(): void {
    // Mlee hides the time; the clock itself keeps running underneath.
    headerView.setTime(assist ? null : solved ? solvedMs : totalElapsed());
  }

  /** Draw the current board, with Mlee's automatic marks while Mlee is on. */
  function renderBoard(): void {
    adapter().render(cells, current, assist ? adapter().ruledOut(cells) : new Set());
  }

  /**
   * Show the aquarium page: no board, no clock, no date navigation. The running
   * time segment is banked in memory but deliberately not persisted, so opening
   * `#/tank` never changes which date's board is saved.
   */
  function showTank(): void {
    onTank = true;
    pauseClock();
    headerRoot.hidden = true;
    tankRoot.hidden = false;
    boardRoot.hidden = true;
    deepRoot.hidden = true;
    // Date navigation is meaningless on the tank page; the clear button has no
    // board to clear, and the tank control is where the player already is.
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    clearBtn.disabled = true;
    tankBtn.disabled = true;
    tankView.show(readAquarium(), readTankOrder());
  }

  /**
   * Open the aquarium page from a puzzle. The URL gains a `#/tank` history entry
   * so the browser's back button returns to the date that was on screen, and the
   * saved board for that date is left exactly as it was.
   */
  function openTank(): void {
    if (onTank) return;
    goTank();
    showTank();
  }

  /** Leave the tank page and play today's puzzle, keeping the current mode. */
  function playToday(): void {
    navigateTo(today(), mode);
    const route = currentRoute();
    load(route.mode, route.date);
  }

  /** Build and load the puzzle + board for a playable date in a mode. */
  function load(nextMode: Mode, date: string): void {
    // Bank and save the time spent on the board we are leaving (in its own mode).
    // `persist()` is a no-op while the tank page is showing, so returning to play
    // leaves that date's saved board exactly as it was.
    if (current !== "") {
      pauseClock();
      persist();
    }
    onTank = false;
    headerRoot.hidden = false;
    tankRoot.hidden = true;
    // Back on a puzzle board, so the aquarium control works again.
    tankBtn.disabled = false;
    mode = nextMode;
    current = date;
    parMs = adapter().parMs(date);
    const count = adapter().setup(date);
    adapter().show();

    const stored = readBoard(date, mode);
    // A stored board of the wrong length (e.g. saved by the old, broken clear)
    // cannot be mapped onto the grid, so start that date fresh instead.
    if (stored && stored.cells.length === count) {
      cells = decodeCells(stored.cells);
      solved = stored.solved;
      elapsedMs = stored.elapsedMs;
      solvedMs = stored.solvedMs;
      forfeit = stored.forfeit;
      assist = stored.assist;
      // A solved date always has a fish: either the one it earned when it was
      // solved, or a backfill for a board saved before the aquarium existed.
      fish = solved ? ensureFish() : null;
    } else {
      cells = emptyCells(count);
      solved = false;
      elapsedMs = 0;
      solvedMs = null;
      fish = null;
      forfeit = false;
      assist = false;
    }
    // A Mlee puzzle that has never been solved keeps Mlee on, whatever was saved.
    if (mleeHeld()) assist = true;
    mleeConfirm.reset();
    runningSince = null;
    resumeClock();

    renderBoard();
    headerView.render(headerModel());
    renderTime();
    // A date that was already solved shows the solved board and the header
    // indicator, but does NOT replay the win overlay (spec: revisit a solved
    // puzzle without replaying the win screen; task 8.3).
  }

  /** The header model for the current date. */
  function headerModel(): HeaderModel {
    return {
      date: current,
      number: numberFor(mode, current),
      solved,
      canPrev: canPrevFor(mode, current),
      canNext: canNextFor(mode, current),
      mode,
      parMs,
      mlee: assist,
      mleeLocked: mleeHeld(),
      mleePuzzle: forfeit,
    };
  }

  /** Show the win overlay for the solved board. */
  function showWin(replayMs: number | null = null): void {
    winView.show({
      date: current,
      number: numberFor(mode, current),
      solvedMs,
      replayMs,
      mode,
      // The fish this date earned, with the par it was scored against.
      parMs: fish?.parMs ?? parMs,
      species: speciesFor(mode, fish?.tier ?? COMMON_TIER),
      // A Mlee puzzle always reads as a Mlee solve. A replay finished with Mlee
      // on does too, but reopening a normal solve shows that solve's result.
      mlee: forfeit || (replayMs !== null && assist),
    } satisfies WinModel);
  }

  /** Persist the current board to storage. */
  function persist(): void {
    // The tank page never writes a board record: opening it must leave the
    // previously viewed date exactly as it was saved.
    if (onTank) return;
    writeBoard(
      current,
      {
        size: sizeFor(mode, current),
        cells,
        solved,
        elapsedMs: totalElapsed(),
        solvedMs,
        forfeit,
        assist,
      },
      mode,
    );
  }

  /**
   * Ensure the current solved date has a fish, and return it. The entry carries
   * the tier and times of the solve that earned it, and is deduped on `(mode,
   * date)`: a replay after a clear, a reload or a revisit of an already-solved
   * date can never add a second fish or upgrade the first one. A board saved
   * before solve times existed backfills as the mode's common species with no
   * time, rather than being scored against a zero.
   *
   * A Mlee puzzle never has a fish: this returns null before looking at or
   * writing the aquarium, which also covers the backfill in `load()`.
   */
  function ensureFish(): AquariumEntry | null {
    if (forfeit) return null;
    const find = () =>
      readAquarium().find((entry) => entry.mode === mode && entry.date === current);
    const existing = find();
    if (existing) return existing;
    const entry: AquariumEntry = {
      mode,
      date: current,
      tier: tierFor(solvedMs, parMs) ?? COMMON_TIER,
      timeMs: solvedMs,
      parMs,
    };
    addFish(entry);
    // The stored entry wins over the one just built: it is the solve that counts.
    return find() ?? entry;
  }

  /** Handle a tap that advances `index` to `nextState`; only acts when unsolved. */
  function onTap(index: number, nextState: CellState): void {
    if (solved) return; // solved boards are locked for replay
    cells[index] = nextState;
    persist();
    renderBoard();
    checkWin();
  }

  /** Mark the board solved and show the win overlay when complete. */
  function checkWin(): void {
    if (solved) return;
    if (adapter().isSolved(cells)) {
      pauseClock();
      solved = true;
      if (solvedMs === null) solvedMs = elapsedMs;
      // The fish is earned exactly when the solve is first recorded.
      fish = ensureFish();
      persist();
      renderBoard();
      headerView.render(headerModel());
      renderTime();
      showWin(elapsedMs);
    }
  }

  /** Hide the overlay and keep a solved board locked so it cannot be retapped into. */
  function hideAndLockSolved(): void {
    winView.hide();
    // The lock lives in `solved`; navigation to another date rebuilds state in
    // load(), so there is nothing else to do here.
  }

  /** A fresh, untouched board: every cell empty. */
  function emptyCells(count: number): CellState[] {
    return new Array(count).fill(CellState.EMPTY);
  }

  /**
   * Reset the current board to how the player started it and allow replay
   * (used by the clear button). Every cell is reset: N*N for Classic, every
   * layer for Deep Water.
   */
  function clear(): void {
    // Nothing to clear while the aquarium page is showing.
    if (onTank) return;
    // Clearing mid-attempt keeps the clock running (no free restarts). Once the
    // puzzle has been solved, a clear starts a fresh, unofficial replay timer;
    // the official solvedMs is untouched.
    if (solvedMs !== null) {
      elapsedMs = 0;
      runningSince = null;
    }
    // Only the cells, the solved flag and the replay timer are reset: whether
    // this is a Mlee puzzle, and whether Mlee is on, stay as they were.
    solved = false;
    resumeClock();
    cells = emptyCells(cells.length);
    persist();
    renderBoard();
    headerView.render(headerModel());
    renderTime();
    winView.hide();
  }

  // Two-tap "really clear?" confirmation (task 8.2), built on the shared
  // two-tap helper below. No browser dialog is used.
  const clearConfirm = twoTap(
    {
      arm() {
        clearBtn.textContent = "really clear?";
        clearBtn.dataset.confirm = "";
      },
      disarm() {
        clearBtn.textContent = "Clear";
        delete clearBtn.dataset.confirm;
      },
    },
    () => clearHandler?.(),
  );
  let clearHandler: (() => void) | null = null;
  function onClearTap(handler: () => void): void {
    if (clearHandler === null) clearBtn.addEventListener("click", () => clearConfirm.tap());
    clearHandler = handler;
  }

  /**
   * Whether Mlee is held on: this is a Mlee puzzle that has not been solved
   * yet, so the toggle can't turn it off.
   */
  function mleeHeld(): boolean {
    return forfeit && !everSolved();
  }

  /**
   * Whether this puzzle has had its first solve. A recorded solve time says so,
   * and so does a solved board or an earned fish, which covers boards solved
   * before solve times were recorded.
   */
  function everSolved(): boolean {
    if (solved || solvedMs !== null) return true;
    return readAquarium().some((entry) => entry.mode === mode && entry.date === current);
  }

  /** Apply a Mlee change: save it and redraw the board, header and timer. */
  function applyMlee(): void {
    persist();
    renderBoard();
    headerView.render(headerModel());
    renderTime();
  }

  // Turning Mlee on before the first solve gives up the puzzle's fish, so it
  // takes two taps, the first one saying what it costs.
  const mleeConfirm = twoTap(
    {
      arm: () => headerView.setMleePending(true),
      disarm: () => headerView.setMleePending(false),
    },
    () => {
      forfeit = true;
      assist = true;
      applyMlee();
    },
  );

  /** A tap on the Mlee toggle. */
  function onMleeTap(): void {
    if (onTank || mleeHeld()) return;
    if (everSolved()) {
      // After the first solve the toggle is free: it never changes the fish,
      // the recorded solve or whether this is a Mlee puzzle.
      mleeConfirm.reset();
      assist = !assist;
      applyMlee();
      return;
    }
    mleeConfirm.tap();
  }

  /** Navigate relative to the current date by whole days, then load the target date. */
  function goToRelative(delta: number): void {
    const [y, m, d] = current.split("-").map(Number);
    if (Number.isNaN(y)) return;
    // Build in local time and move within local space so the result matches
    // `localIso`'s local getters. Constructing from `Date.UTC(...)` then reading
    // `getDate()` shifts by a whole day whenever the local zone is behind UTC,
    // which would send navigation to the wrong puzzle.
    const off = new Date(y, m - 1, d);
    off.setDate(off.getDate() + delta);
    navigateTo(localIso(off), mode);
    const route = currentRoute();
    load(route.mode, route.date);
  }

  /** Switch modes, keeping the current date when it is playable there (else today). */
  function switchMode(target: Mode): void {
    if (target === mode) return;
    const date = isPlayable(target, current) ? current : today();
    navigateTo(date, target);
    const route = currentRoute();
    load(route.mode, route.date);
  }

  /** Format a Date as `YYYY-MM-DD` in local time. */
  function localIso(date: Date): string {
    return (
      `${date.getFullYear()}-` +
      `${String(date.getMonth() + 1).padStart(2, "0")}-` +
      `${String(date.getDate()).padStart(2, "0")}`
    );
  }

  /** Reload for whatever mode and date the URL now points at (back/forward, deep links). */
  function handleUrl(): void {
    const route = currentRoute();
    if (route.view === "tank") {
      if (!onTank) showTank();
      return;
    }
    // Coming back from the tank page always reloads: that board was hidden, not
    // left on screen.
    if (onTank || route.mode !== mode || route.date !== current) load(route.mode, route.date);
  }

  const app: App = {
    currentDate: () => current,
    currentMode: () => mode,
    switchMode,
    openTank,
    start() {
      redirectToAvailable();
      const route = currentRoute();
      if (route.view === "tank") showTank();
      else load(route.mode, route.date);
      window.addEventListener("hashchange", handleUrl);
      // pushState is silent across browsers; popstate covers browser back/forward.
      window.addEventListener("popstate", handleUrl);
      // Pause while the tab is hidden and save on the way out so closing the
      // tab neither loses time nor keeps counting.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          pauseClock();
          persist();
        } else {
          resumeClock();
        }
      });
      window.addEventListener("pagehide", () => {
        pauseClock();
        persist();
      });
      setInterval(renderTime, TICK_MS);
    },
    clear,
    onClearTap,
  };

  return app;
}
