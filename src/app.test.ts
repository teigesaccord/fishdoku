import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { CellState } from "./core/puzzle";
import { generate } from "./core/generator";
import { singleSolution } from "./core/solver";
import { readBoard, writeBoard, readAquarium, writeAquarium, readTankOrder, writeTankOrder } from "./storage";
import { today, puzzleNumber, seedForDate, puzzleSize, canNext, canPrev, LAUNCH_DATE, weekdayName } from "./core/daily";
import { DEEP_LAUNCH_DATE, numberFor, seedFor, sizeFor, versionFor } from "./core/daily";
import { COMMON_TIER, parFor, tierFor } from "./core/par";
import { formatTime } from "./share";
import { generateDeep } from "./core/deep/generator";
import { findDeepSolutions } from "./core/deep/solver";

/** Fresh DOM + storage for one app instance. */
function fresh() {
  window.localStorage.clear();
  window.location.hash = "#/" + today();
  const body = document.createElement("div");
  document.body.appendChild(body);

  const boardRoot = el("board", "board");
  const headerRoot = el("fishdoku-header");
  const clearBtn = button("clear-btn");
  const prevBtn = button("prev-day");
  const nextBtn = button("next-day");
  const winOverlay = el("win-overlay", "win-hidden");

  return {
    boardRoot,
    headerRoot,
    clearBtn,
    prevBtn,
    nextBtn,
    winOverlay,
    app: createApp({ boardRoot, headerRoot, clearBtn, prevBtn, nextBtn, winOverlay }),
  };
}

function el(id: string, ...extraClasses: string[]): HTMLElement {
  const e = document.createElement("div");
  e.id = id;
  for (const c of extraClasses) e.classList.add(c);
  document.body.appendChild(e);
  return e;
}

function button(id: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.id = id;
  document.body.appendChild(b);
  return b;
}

/** Tap a cell until it shows FISH (the cycle is empty -> ruled -> fish). */
function setFish(root: HTMLElement, index: number): void {
  const all = Array.from(
    root.querySelectorAll<HTMLButtonElement>("button.board-cell"),
  );
  const btn = all[index];
  if (!btn) throw new Error(`no cell ${index}`);
  for (let i = 0; i < 4 && btn.dataset.state !== "fish"; i++) {
    btn.dispatchEvent(new Event("click"));
  }
}

function encoded(date: string): string | null {
  const b = readBoard(date);
  return b ? b.cells : null;
}

/** Fresh DOM + app opened at a given hash; storage is kept unless `wipe`. */
function openDate(hash: string, wipe = true) {
  if (wipe) window.localStorage.clear();
  window.location.hash = hash;
  const boardRoot = el("board", "board");
  const deepRoot = el("deep-board");
  const tankRoot = el("tank");
  const headerRoot = el("fishdoku-header");
  const clearBtn = button("clear-btn");
  const tankBtn = button("tank-btn");
  const prevBtn = button("prev-day");
  const nextBtn = button("next-day");
  const winOverlay = el("win-overlay", "win-hidden");
  const app = createApp({
    boardRoot,
    deepRoot,
    tankRoot,
    headerRoot,
    clearBtn,
    tankBtn,
    prevBtn,
    nextBtn,
    winOverlay,
  });
  return { app, boardRoot, deepRoot, tankRoot, headerRoot, clearBtn, tankBtn, prevBtn, nextBtn, winOverlay };
}

/** Solve the Classic puzzle for `date`, after `ms` of play. */
function solveClassic(root: HTMLElement, date: string, ms: number): void {
  const size = puzzleSize(date);
  const sol = singleSolution(generate("v1", seedForDate(date), size))!;
  vi.advanceTimersByTime(ms);
  for (let r = 0; r < size; r++) setFish(root, r * size + sol[r]);
}

/** Solve the Deep tank for `date`, after `ms` of play. */
function solveDeep(root: HTMLElement, date: string, ms: number): void {
  const tank = generateDeep(versionFor("deep", date), seedFor("deep", date), sizeFor("deep", date));
  const [sol] = findDeepSolutions(tank, 1);
  const indices: number[] = [];
  sol.forEach((cols, layer) => cols.forEach((c, r) => indices.push(layer * 64 + r * 8 + c)));
  vi.advanceTimersByTime(ms);
  for (const i of indices) setFish(root, i);
}

/** The solved board for `date`, as a cell array, for seeding legacy storage. */
function classicCells(date: string): CellState[] {
  const size = puzzleSize(date);
  const sol = singleSolution(generate("v1", seedForDate(date), size))!;
  const cells = Array.from({ length: size * size }, () => CellState.EMPTY);
  for (let r = 0; r < size; r++) cells[r * size + sol[r]] = CellState.FISH;
  return cells;
}

beforeEach(() => {
  vi.useFakeTimers();
});

describe("app: orchestration", () => {
  it("loads today's puzzle, renders an NxN board and labels the header", () => {
    const f = fresh();
    f.app.start();

    expect(f.app.currentDate()).toBe(today());
    // Board rendered exactly size*size buttons.
    const all = f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell");
    const n = puzzleSize(today());
    expect(all.length).toBe(n * n);
    for (let i = 0; i < all.length; i++) {
      expect(all[i].dataset.pond).toBeTruthy();
    }
    // Header shows puzzle #1 at launch, today's date, weekday and par.
    const sub = f.headerRoot.querySelector(".fish-sub") as HTMLElement;
    expect(sub.textContent).toBe(`Puzzle #${puzzleNumber(today())} · ${today()} · ${weekdayName(today())} · par ${formatTime(parFor("classic", today()))}`);
  });

  it("names the viewed date's weekday, not today's, and follows the previous-day control", () => {
    const f = fresh();
    // A fixed Saturday date, regardless of the day this test runs on.
    window.location.hash = "#/2026-11-21";
    f.app.start();
    const sub = f.headerRoot.querySelector(".fish-sub") as HTMLElement;
    expect(sub.textContent).toBe(`Puzzle #${puzzleNumber("2026-11-21")} · 2026-11-21 · Saturday · par ${formatTime(parFor("classic", "2026-11-21"))}`);
    // Stepping back moves the date and the weekday together.
    f.prevBtn.click();
    expect(sub.textContent).toBe(`Puzzle #${puzzleNumber("2026-11-20")} · 2026-11-20 · Friday · par ${formatTime(parFor("classic", "2026-11-20"))}`);
  });

  it("opens a Saturday and a Sunday date as playable puzzles with the right weekday and size", () => {
    for (const [date, name] of [["2026-11-21", "Saturday"], ["2026-11-22", "Sunday"]] as const) {
      const f = fresh();
      window.location.hash = `#/${date}`;
      f.app.start();
      const n = puzzleSize(date);
      expect(f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell").length).toBe(n * n);
      const sub = f.headerRoot.querySelector(".fish-sub") as HTMLElement;
      expect(sub.textContent).toBe(`Puzzle #${puzzleNumber(date)} · ${date} · ${name} · par ${formatTime(parFor("classic", date))}`);
    }
  });

  it("persists a tap to storage and reflects it on re-render", () => {
    const f = fresh();
    f.app.start();
    const boardRoot = f.boardRoot;

    setFish(boardRoot, 0); // RULED_OUT -> FISH over two taps
    expect(encoded(today())).toContain("2");

    // Re-read storage: the placed fish is persisted under today's key.
    const afterRead = readBoard(today());
    expect(afterRead?.cells).toContain("2");
  });

  it("revisits a solved date: solved board shown and locked, without replaying the win", () => {
    const date = today();
    const size = puzzleSize(date);
    const puzzle = generate("v1", seedForDate(date), size);
    const sol = singleSolution(puzzle)!;
    // Place exactly the unique solution: one fish per row at its column.
    const cells = new Array(size * size).fill(CellState.EMPTY);
    for (let r = 0; r < size; r++) cells[r * size + sol[r]] = CellState.FISH;

    const f = fresh();
    // Write AFTER fresh() so its localStorage.clear() does not wipe the board.
    writeBoard(date, { size, cells, solved: true });
    f.app.start();

    // The win overlay is NOT replayed when reopening an already-solved date.
    expect(f.winOverlay.classList.contains("win-hidden")).toBe(true);
    // The solved indicator is shown in the header instead.
    const badge = f.headerRoot.querySelector(".solved-badge") as HTMLElement;
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toContain("SOLVED");
    // The board is locked: tapping a cell leaves the stored board unchanged.
    const before = encoded(date);
    const all = Array.from(
      f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell"),
    );
    all[0].dispatchEvent(new Event("click"));
    expect(encoded(date)).toBe(before);
  });

  it("wins by tapping toward the unique solution", () => {
    const date = today();
    const size = puzzleSize(date);
    const sol = singleSolution(generate("v1", seedForDate(date), size))!;

    const f = fresh();
    // Fresh, unsolved board: nothing solved yet.
    expect(readBoard(date)?.solved ?? false).toBe(false);
    f.app.start();
    const root = f.boardRoot;

    for (let r = 0; r < size; r++) setFish(root, r * size + sol[r]);

    expect(!f.winOverlay.classList.contains("win-hidden")).toBe(true);
  });

  it("clear button: two taps within the window clear and allow replay", () => {
    const date = today();
    const f = fresh();
    f.app.start();
    // The entry point wires this once (main.ts); register it here.
    f.app.onClearTap(() => f.app.clear());
    setFish(f.boardRoot, 0);
    expect(encoded(date)).toContain("2"); // something placed

    const clearBtn = f.clearBtn;
    clearBtn.dispatchEvent(new Event("click"));
    // First tap: ask for confirmation.
    expect(clearBtn.textContent).toBe("really clear?");

    // Second tap within the window: confirm, clearing today's board.
    clearBtn.dispatchEvent(new Event("click"));
    expect(clearBtn.textContent).toBe("Clear");
    expect(encoded(date)).not.toContain("2");
    expect(readBoard(date)?.solved ?? false).toBe(false);
  });

  it("clear resets every cell on every row, not just the first", () => {
    const date = today();
    const f = fresh();
    f.app.start();
    const size = puzzleSize(date);
    const cellsEls = () => Array.from(f.boardRoot.querySelectorAll<HTMLButtonElement>(".board-cell"));
    // Mark cells in the first, a middle and the last row.
    setFish(f.boardRoot, 0);
    setFish(f.boardRoot, Math.floor(size / 2) * size + 1);
    setFish(f.boardRoot, size * size - 1);

    f.app.clear();

    expect(encoded(date)).toBe("0".repeat(size * size));
    expect(cellsEls().every((el) => el.dataset.state === "empty")).toBe(true);
    // The board is still fully playable after clearing.
    setFish(f.boardRoot, size * size - 1);
    expect(encoded(date)?.length).toBe(size * size);
  });

  it("a short board saved by the old clear loads as a fresh board", () => {
    const date = today();
    const f = fresh();
    const size = puzzleSize(date);
    writeBoard(date, { size, cells: new Array(size).fill(0), solved: false });
    f.app.start();
    const els = f.boardRoot.querySelectorAll<HTMLButtonElement>(".board-cell");
    expect(els.length).toBe(size * size);
    expect(Array.from(els).every((el) => el.dataset.state === "empty")).toBe(true);
  });

  it("clear button: a lone tap reverts to 'Clear' after the window", () => {
    const f = fresh();
    f.app.start();
    f.app.onClearTap(() => f.app.clear());
    const clearBtn = f.clearBtn;
    clearBtn.dispatchEvent(new Event("click"));
    expect(clearBtn.textContent).toBe("really clear?");

    // Advance past the 3000 ms window: the label reverts and nothing clears.
    vi.advanceTimersByTime(3001);
    expect(clearBtn.textContent).toBe("Clear");
  });

  it("prev button steps to earlier dates and stops at the launch date", () => {
    const f = fresh();
    f.app.start();
    const start = today();

    // One step back lands on the previous calendar day (today is not launch).
    if (start !== LAUNCH_DATE) {
      f.prevBtn.dispatchEvent(new Event("click"));
      expect(f.app.currentDate()).not.toBe(start);
      // The URL reflects the navigation (pushState updates location.hash).
      expect(window.location.hash.includes(f.app.currentDate())).toBe(true);
    }

    // Walking back must stop at the launch date, where prev is disabled.
    let guard = 0;
    while (f.app.currentDate() !== LAUNCH_DATE && guard < 400) {
      f.prevBtn.dispatchEvent(new Event("click"));
      guard++;
    }
    expect(f.app.currentDate()).toBe(LAUNCH_DATE);
    expect(canPrev(f.app.currentDate())).toBe(false);
    // Forward is available from launch (today is later).
    expect(canNext(f.app.currentDate())).toBe(true);
  });

  it("keeps progress separate per date across navigation", () => {
    const f = fresh();
    f.app.start();
    const first = f.app.currentDate();
    if (!canPrev(first)) return; // needs at least one earlier playable date

    setFish(f.boardRoot, 0);
    const firstEncoded = encoded(first);
    expect(firstEncoded).toContain("2");

    // Move to the previous day: it starts with no stored progress of its own.
    f.prevBtn.dispatchEvent(new Event("click"));
    const second = f.app.currentDate();
    expect(second).not.toBe(first);
    expect(encoded(second)).toBeNull();

    // Mark the second date, then return to the first and confirm its board.
    setFish(f.boardRoot, 0);
    expect(encoded(second)).toContain("2");

    f.nextBtn.dispatchEvent(new Event("click"));
    expect(f.app.currentDate()).toBe(first);
    expect(encoded(first)).toBe(firstEncoded);
  });

  it("browser back / deep link (hashchange) reloads the previous date", () => {
    const f = fresh();
    f.app.start();
    const start = today();

    // Emulate browser back or a deep link: the URL changes and hashchange fires.
    window.location.hash = "#/" + LAUNCH_DATE;
    window.dispatchEvent(new Event("hashchange"));
    expect(f.app.currentDate()).toBe(LAUNCH_DATE);
    expect(f.app.currentDate()).not.toBe(start);
  });
});

describe("app: timer and share", () => {
  function solve(f: ReturnType<typeof fresh>, date: string): void {
    const size = puzzleSize(date);
    const sol = singleSolution(generate("v1", seedForDate(date), size))!;
    for (let r = 0; r < size; r++) setFish(f.boardRoot, r * size + sol[r]);
  }

  it("counts up while playing and records the solve time", () => {
    const date = today();
    const f = fresh();
    f.app.start();
    vi.advanceTimersByTime(83_000);
    const timer = f.headerRoot.querySelector(".fish-timer")!;
    expect(timer.textContent).toBe("1:23");

    solve(f, date);
    expect(readBoard(date)?.solvedMs).toBe(83_000);
    expect(f.winOverlay.querySelector(".win-time")!.textContent).toContain("1:23");

    // The clock stops once solved.
    vi.advanceTimersByTime(10_000);
    expect(timer.textContent).toBe("1:23");
  });

  it("keeps the official time when a solved board is cleared and replayed", () => {
    const date = today();
    const f = fresh();
    f.app.start();
    vi.advanceTimersByTime(60_000);
    solve(f, date);
    f.app.clear();
    vi.advanceTimersByTime(5_000);
    solve(f, date);
    expect(readBoard(date)?.solvedMs).toBe(60_000);
    expect(f.winOverlay.querySelector(".win-replay")!.textContent).toContain("0:05");
  });

  it("does not reset the clock when clearing an unsolved board", () => {
    const date = today();
    const f = fresh();
    f.app.start();
    vi.advanceTimersByTime(30_000);
    f.app.clear();
    vi.advanceTimersByTime(10_000);
    solve(f, date);
    expect(readBoard(date)?.solvedMs).toBe(40_000);
  });

  it("share copies a spoiler-free message with the time", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const date = today();
    const f = fresh();
    f.app.start();
    vi.advanceTimersByTime(154_000);
    solve(f, date);

    const btn = f.winOverlay.querySelector<HTMLButtonElement>(".win-share")!;
    btn.click();
    await vi.waitFor(() => expect(btn.textContent).toBe("Copied!"));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain(`Fishdoku #${puzzleNumber(date)}`);
    expect(text).toContain("2:34");
    expect(text).toContain(`#/${date}`);
  });
});

describe("app: Deep Water mode", () => {
  /** Fresh DOM + app opened at a given hash; storage is kept unless `wipe`. */
  function openAt(hash: string, wipe = true) {
    if (wipe) window.localStorage.clear();
    window.location.hash = hash;
    const boardRoot = el("board", "board");
    const deepRoot = el("deep-board");
    const headerRoot = el("fishdoku-header");
    const clearBtn = button("clear-btn");
    const prevBtn = button("prev-day");
    const nextBtn = button("next-day");
    const winOverlay = el("win-overlay", "win-hidden");
    const app = createApp({ boardRoot, deepRoot, headerRoot, clearBtn, prevBtn, nextBtn, winOverlay });
    return { app, boardRoot, deepRoot, headerRoot, clearBtn, prevBtn, nextBtn, winOverlay };
  }

  /** The tank's unique solution as flat indices of its 2N fish. */
  function tankFish(date: string): number[] {
    const size = sizeFor("deep", date);
    const tank = generateDeep(versionFor("deep", date), seedFor("deep", date), size);
    const [sol] = findDeepSolutions(tank, 1);
    const out: number[] = [];
    sol.forEach((cols, L) => cols.forEach((c, r) => out.push(L * size * size + r * size + c)));
    return out;
  }

  function deepCells(root: HTMLElement): HTMLButtonElement[] {
    return Array.from(root.querySelectorAll<HTMLButtonElement>("button.board-cell"));
  }

  it("opens a Deep link: two 8 x 8 layers, labeled Deep #K", () => {
    const date = today();
    const f = openAt(`#/deep/${date}`);
    f.app.start();
    expect(f.app.currentMode()).toBe("deep");
    expect(f.deepRoot.hidden).toBe(false);
    expect(f.boardRoot.hidden).toBe(true);
    expect(deepCells(f.deepRoot).length).toBe(2 * 64);
    expect(f.deepRoot.querySelectorAll(".deep-layer").length).toBe(2);
    const sub = f.headerRoot.querySelector(".fish-sub")!;
    expect(sub.textContent).toBe(`Deep #${numberFor("deep", date)} · ${date} · ${weekdayName(date)} · par ${formatTime(parFor("deep", date))}`);
  });

  it("keeps two 8 x 8 layers on different weekdays, whatever the weekday shown", () => {
    // The Deep launch Monday and the Tuesday after it: different weekday, same tank.
    for (const date of ["2026-11-23", "2026-11-24"]) {
      const f = openAt(`#/deep/${date}`);
      f.app.start();
      expect(deepCells(f.deepRoot).length).toBe(2 * 64);
      expect(f.deepRoot.querySelectorAll(".deep-layer").length).toBe(2);
      const sub = f.headerRoot.querySelector(".fish-sub")!;
      expect(sub.textContent).toBe(`Deep #${numberFor("deep", date)} · ${date} · ${weekdayName(date)} · par ${formatTime(parFor("deep", date))}`);
    }
    expect(weekdayName("2026-11-23")).not.toBe(weekdayName("2026-11-24"));
  });

  it("saves Deep progress separately and restores it on reload", () => {
    const date = today();
    const f = openAt(`#/deep/${date}`);
    f.app.start();
    vi.advanceTimersByTime(7_000);
    const deepIndex = 64 + 9; // deep layer, row 1, col 1
    // (Earlier tests' app instances may have saved a Classic board for today, so
    // compare it before and after rather than expecting none.)
    const classicBefore = JSON.stringify(readBoard(date));
    setFish(f.deepRoot, deepIndex);
    expect(readBoard(date, "deep")!.cells[deepIndex]).toBe("2");
    expect(JSON.stringify(readBoard(date))).toBe(classicBefore); // Classic untouched

    window.dispatchEvent(new Event("pagehide"));
    const g = openAt(`#/deep/${date}`, false);
    g.app.start();
    expect(deepCells(g.deepRoot)[deepIndex].dataset.state).toBe("fish");
    const timer = g.headerRoot.querySelector(".fish-timer")!;
    expect(timer.textContent).toBe("0:07");
  });

  it("solving the tank stops the timer, locks the board and shows the win screen", () => {
    const date = today();
    const f = openAt(`#/deep/${date}`);
    f.app.start();
    vi.advanceTimersByTime(65_000);
    for (const i of tankFish(date)) setFish(f.deepRoot, i);

    expect(readBoard(date, "deep")).toMatchObject({ solved: true, solvedMs: 65_000 });
    expect(f.winOverlay.classList.contains("win-hidden")).toBe(false);
    expect(f.winOverlay.textContent).toContain(`Deep #${numberFor("deep", date)}`);
    vi.advanceTimersByTime(10_000);
    expect(f.headerRoot.querySelector(".fish-timer")!.textContent).toBe("1:05");

    // Locked: tapping an empty cell does nothing.
    const empty = deepCells(f.deepRoot).findIndex((c) => c.dataset.state === "empty");
    deepCells(f.deepRoot)[empty].dispatchEvent(new Event("click"));
    expect(deepCells(f.deepRoot)[empty].dataset.state).toBe("empty");
  });

  it("revisits a solved tank without replaying the win screen", () => {
    const date = today();
    const fish = new Set(tankFish(date));
    const cells = Array.from({ length: 128 }, (_, i) => (fish.has(i) ? CellState.FISH : CellState.EMPTY));
    const f = openAt(`#/deep/${date}`);
    writeBoard(date, { size: 8, cells, solved: true, solvedMs: 1_000 }, "deep");
    f.app.start();
    expect(f.winOverlay.classList.contains("win-hidden")).toBe(true);
    expect((f.headerRoot.querySelector(".solved-badge") as HTMLElement).hidden).toBe(false);
  });

  it("clear resets every cell of both layers", () => {
    const date = today();
    const f = openAt(`#/deep/${date}`);
    f.app.start();
    for (const i of [0, 63, 64 + 10, 64 + 63]) setFish(f.deepRoot, i);
    f.app.clear();
    expect(readBoard(date, "deep")!.cells).toBe("0".repeat(128));
    expect(deepCells(f.deepRoot).every((c) => c.dataset.state === "empty")).toBe(true);
  });

  it("shows a cross-layer conflict on both fish", () => {
    const f = openAt(`#/deep/${today()}`);
    f.app.start();
    setFish(f.deepRoot, 4 * 8 + 4); // surface (4,4)
    setFish(f.deepRoot, 64 + 4 * 8 + 4); // deep (4,4): same pillar
    const cells = deepCells(f.deepRoot);
    expect(cells[4 * 8 + 4].dataset.conflict).toBe("conflict");
    expect(cells[64 + 4 * 8 + 4].dataset.conflict).toBe("conflict");
  });

  it("opens Classic by default when there is no hash", () => {
    const f = openAt("");
    f.app.start();
    expect(f.app.currentMode()).toBe("classic");
    expect(f.app.currentDate()).toBe(today());
    expect(f.boardRoot.hidden).toBe(false);
  });

  it("switching to Deep keeps a playable date, and the header switch drives it", () => {
    const date = today();
    const f = openAt(`#/${date}`);
    f.app.start();
    const deepBtn = f.headerRoot.querySelector<HTMLButtonElement>('.mode-btn[data-mode="deep"]')!;
    deepBtn.click();
    expect(f.app.currentMode()).toBe("deep");
    expect(f.app.currentDate()).toBe(date);
    expect(window.location.hash).toBe(`#/deep/${date}`);
    expect(deepBtn.getAttribute("aria-pressed")).toBe("true");

    f.headerRoot.querySelector<HTMLButtonElement>('.mode-btn[data-mode="classic"]')!.click();
    expect(f.app.currentMode()).toBe("classic");
    expect(window.location.hash).toBe(`#/${date}`);
  });

  it("switching to Deep from a date before its launch goes to today's tank", () => {
    const f = openAt(`#/${LAUNCH_DATE}`); // classic launch, before Deep launch
    f.app.start();
    expect(f.app.currentDate()).toBe(LAUNCH_DATE);
    f.app.switchMode("deep");
    expect(f.app.currentMode()).toBe("deep");
    expect(f.app.currentDate()).toBe(today());
  });

  it("Deep prev is disabled on the Deep launch day", () => {
    const f = openAt(`#/deep/${DEEP_LAUNCH_DATE}`);
    f.app.start();
    expect(f.app.currentDate()).toBe(DEEP_LAUNCH_DATE);
    expect(f.prevBtn.disabled).toBe(true);
  });

  it("solving Classic leaves the same date's Deep tank empty and unsolved", () => {
    const date = today();
    const size = puzzleSize(date);
    const sol = singleSolution(generate("v1", seedForDate(date), size))!;
    const f = openAt(`#/${date}`);
    f.app.start();
    for (let r = 0; r < size; r++) setFish(f.boardRoot, r * size + sol[r]);
    expect(readBoard(date)!.solved).toBe(true);
    f.app.switchMode("deep");
    expect(deepCells(f.deepRoot).every((c) => c.dataset.state === "empty")).toBe(true);
    expect((f.headerRoot.querySelector(".solved-badge") as HTMLElement).hidden).toBe(true);
  });
});


describe("app: the aquarium", () => {
  it("earns one fish the first time a puzzle is solved, scored against par", () => {
    // The launch Monday is a 7x7 with a 1:00 par, so 0:20 is under half par.
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000);

    const entries = readAquarium();
    expect(entries.length).toBe(1);
    expect(entries[0]).toMatchObject({
      mode: "classic",
      date: LAUNCH_DATE,
      tier: 4,
      timeMs: 20_000,
      parMs: 60_000,
    });
  });

  it("scores the tier against the ratio to par, not the seconds saved", () => {
    const friday = "2026-11-20"; // a Friday: 11x11, 4:00 par
    const f = openDate(`#/${friday}`);
    f.app.start();
    solveClassic(f.boardRoot, friday, 120_000);

    const entries = readAquarium();
    expect(entries.length).toBe(1);
    expect(entries[0].parMs).toBe(240_000);
    // 2:00 on an 11x11 earns the same tier as 0:30 on a 7x7, and far more
    // absolute seconds saved earns nothing extra.
    expect(entries[0].tier).toBe(tierFor(30_000, 60_000));
    expect(entries[0].tier).toBe(4);
  });

  it("adds no second fish when a solved board is cleared and replayed faster", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    solveClassic(f.boardRoot, LAUNCH_DATE, 70_000); // over par: the common fish
    f.app.clear();
    solveClassic(f.boardRoot, LAUNCH_DATE, 5_000); // a fast replay earns nothing new

    const entries = readAquarium();
    expect(entries.length).toBe(1);
    // The first solve's tier and time are kept, not the faster replay's.
    expect(entries[0]).toMatchObject({ tier: 1, timeMs: 70_000, parMs: 60_000 });
    expect(readBoard(LAUNCH_DATE)!.solvedMs).toBe(70_000);
  });

  it("keeps the fish when the board that earned it is cleared", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000);
    f.app.clear();

    expect(readBoard(LAUNCH_DATE)!.solved).toBe(false);
    expect(readAquarium().length).toBe(1);
  });

  it("gains two fish when the same date is solved in both modes", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    solveClassic(f.boardRoot, date, 30_000);
    f.app.switchMode("deep");
    solveDeep(f.deepRoot, date, 200_000);

    const entries = readAquarium();
    expect(entries.length).toBe(2);
    expect(entries.map((e) => e.mode).sort()).toEqual(["classic", "deep"]);
    expect(entries.find((e) => e.mode === "deep")).toMatchObject({ date, parMs: 360_000 });
  });

  it("backfills a legacy solved board as one common fish with no time", () => {
    // A board saved before solve times existed: solved, but with no time recorded.
    window.localStorage.clear();
    writeBoard(LAUNCH_DATE, {
      size: puzzleSize(LAUNCH_DATE),
      cells: classicCells(LAUNCH_DATE),
      solved: true,
      solvedMs: null,
    });

    const f = openDate(`#/${LAUNCH_DATE}`, false);
    f.app.start();
    expect(readAquarium().length).toBe(1);
    expect(readAquarium()[0]).toMatchObject({
      mode: "classic",
      date: LAUNCH_DATE,
      tier: COMMON_TIER,
      timeMs: null,
      parMs: 60_000,
    });

    // Loading that date again - a reload, or navigating away and back - adds none.
    const g = openDate(`#/${LAUNCH_DATE}`, false);
    g.app.start();
    expect(readAquarium().length).toBe(1);
    g.app.switchMode("deep");
    g.app.switchMode("classic");
    expect(readAquarium().length).toBe(1);
  });

  it("carries the right par for a Classic date and for a Deep date", () => {
    const classic = openDate(`#/${LAUNCH_DATE}`);
    classic.app.start();
    solveClassic(classic.boardRoot, LAUNCH_DATE, 20_000);
    expect(readAquarium()[0].parMs).toBe(60_000); // 7x7 launch Monday

    const deep = openDate(`#/deep/${DEEP_LAUNCH_DATE}`);
    deep.app.start();
    solveDeep(deep.deepRoot, DEEP_LAUNCH_DATE, 200_000);
    const deepFish = readAquarium().find((e) => e.mode === "deep");
    expect(deepFish).toMatchObject({ date: DEEP_LAUNCH_DATE, parMs: 360_000, tier: 3 });
  });
});

describe("app: the tank page", () => {
  it("opens #/tank with no board, date controls disabled and a play-today control", () => {
    const f = openDate("#/tank");
    f.app.start();

    expect(f.tankRoot.hidden).toBe(false);
    expect(f.boardRoot.hidden).toBe(true);
    expect(f.deepRoot.hidden).toBe(true);
    expect(f.prevBtn.disabled).toBe(true);
    expect(f.nextBtn.disabled).toBe(true);
    // No puzzle board is rendered: the tank holds fish, not cells.
    expect(f.boardRoot.querySelectorAll("button.board-cell").length).toBe(0);
    expect((f.tankRoot.querySelector(".tank-empty") as HTMLElement).hidden).toBe(false);
    expect(f.tankRoot.querySelector(".tank-play")!.textContent).toBe("Play today");
  });

  it("shows the fish earned earlier swimming in the tank, when opened", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    solveClassic(f.boardRoot, date, 30_000);

    window.location.hash = "#/tank";
    window.dispatchEvent(new Event("hashchange"));

    expect(f.boardRoot.hidden).toBe(true);
    expect(f.tankRoot.hidden).toBe(false);
    expect(f.tankRoot.querySelectorAll("button.tank-fish").length).toBe(1);
    expect(f.tankRoot.textContent).toContain("Classic 1");
    expect((f.tankRoot.querySelector(".tank-empty") as HTMLElement).hidden).toBe(true);
  });

  it("returns to today's puzzle from the tank page with saved progress intact", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    setFish(f.boardRoot, 0);
    const saved = readBoard(date)!;

    window.location.hash = "#/tank";
    window.dispatchEvent(new Event("hashchange"));
    expect(f.tankRoot.hidden).toBe(false);

    f.tankRoot.querySelector<HTMLButtonElement>(".tank-play")!.click();
    expect(f.app.currentDate()).toBe(today());
    expect(f.boardRoot.hidden).toBe(false);
    expect(f.headerRoot.hidden).toBe(false);
    expect(readBoard(date)).toEqual(saved);
    const cells = Array.from(f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell"));
    expect(cells[0].dataset.state).toBe("fish");
  });

  it("never writes a board record while the tank page is open", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    setFish(f.boardRoot, 0);
    vi.advanceTimersByTime(10_000);
    const saved = readBoard(date)!;

    window.location.hash = "#/tank";
    window.dispatchEvent(new Event("hashchange"));
    // Time spent reading the tank does not accrue, and nothing is written.
    vi.advanceTimersByTime(60_000);
    expect(readBoard(date)).toEqual(saved);
    expect(readAquarium()).toEqual([]);

    // The clear button has no board to clear on this page.
    f.app.clear();
    expect(readBoard(date)).toEqual(saved);
  });

  it("opens the tank page from the tank control, leaving the saved board alone", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    setFish(f.boardRoot, 0);
    const saved = readBoard(date)!;

    f.tankBtn.click();
    expect(window.location.hash).toBe("#/tank");
    expect(f.tankRoot.hidden).toBe(false);
    expect(f.boardRoot.hidden).toBe(true);
    expect(f.headerRoot.hidden).toBe(true);
    expect(readBoard(date)).toEqual(saved);
  });

  it("disables the tank control while the tank page is open and re-enables it on a puzzle", () => {
    const f = openDate("#/tank");
    f.app.start();
    expect(f.tankBtn.disabled).toBe(true);
    // A control for the page the player is already on does nothing.
    f.tankBtn.click();
    expect(f.tankRoot.hidden).toBe(false);

    f.tankRoot.querySelector<HTMLButtonElement>(".tank-play")!.click();
    expect(f.tankBtn.disabled).toBe(false);
    f.tankBtn.click();
    expect(f.tankRoot.hidden).toBe(false);
    expect(f.boardRoot.hidden).toBe(true);
  });

  it("closes the win screen and opens the aquarium when its fish is tapped", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    solveClassic(f.boardRoot, date, 30_000);

    const earned = f.winOverlay.querySelector<HTMLButtonElement>(".win-earned")!;
    expect(earned.hidden).toBe(false);
    expect(earned.textContent).toMatch(/^\+ \S+ \w+$/);

    earned.click();
    expect(f.winOverlay.classList.contains("win-hidden")).toBe(true);
    expect(window.location.hash).toBe("#/tank");
    expect(f.tankRoot.hidden).toBe(false);
    // The fish just earned is in the collection, and it is still the only one.
    expect(f.tankRoot.querySelectorAll("button.tank-fish").length).toBe(1);
    expect(readAquarium().length).toBe(1);
  });

  it("keeps the aquarium reachable from a Deep Water date", () => {
    const date = today();
    const f = openDate(`#/deep/${date}`);
    f.app.start();
    expect(f.app.currentMode()).toBe("deep");

    f.tankBtn.click();
    expect(f.tankRoot.hidden).toBe(false);
    expect(f.deepRoot.hidden).toBe(true);
    // Leaving the tank page keeps the mode the player was in.
    f.tankRoot.querySelector<HTMLButtonElement>(".tank-play")!.click();
    expect(f.app.currentMode()).toBe("deep");
    expect(f.app.currentDate()).toBe(date);
  });

  /** Three Classic fish, earned loose, with different rarity and speed. */
  function seedTank(): void {
    writeAquarium([
      { mode: "classic", date: "2026-11-22", tier: 1, timeMs: 170_000, parMs: 180_000 },
      { mode: "classic", date: "2026-11-21", tier: 4, timeMs: 40_000, parMs: 120_000 },
      { mode: "classic", date: "2026-11-20", tier: 2, timeMs: 90_000, parMs: 90_000 },
    ]);
  }

  /** The fish on the tank page, in the order they sit. */
  function seated(f: { tankRoot: HTMLElement }): string[] {
    return Array.from(f.tankRoot.querySelectorAll("button.tank-fish")).map(
      (el) => (el as HTMLElement).dataset.date as string,
    );
  }

  it("swims the fish into an arrangement when its control is tapped", () => {
    const f = openDate("#/tank");
    seedTank();
    f.app.start();
    expect(seated(f)).toEqual(["2026-11-22", "2026-11-21", "2026-11-20"]);

    f.tankRoot.querySelector<HTMLButtonElement>("button.tank-order-btn[data-order='rarity']")!.click();
    expect(seated(f)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
    expect(readTankOrder()).toBe("rarity");
  });

  it("opens the tank in the arrangement the player left it in", () => {
    const f = openDate("#/tank");
    seedTank();
    writeTankOrder("rarity");
    f.app.start();
    expect(seated(f)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
    expect(
      f.tankRoot.querySelector("button.tank-order-btn[data-order='rarity']")!.getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("keeps the remembered arrangement across a revisit of the tank page", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    seedTank();
    f.app.start();

    f.tankBtn.click();
    f.tankRoot.querySelector<HTMLButtonElement>("button.tank-order-btn[data-order='date']")!.click();
    expect(seated(f)).toEqual(["2026-11-22", "2026-11-21", "2026-11-20"]);
    expect(readTankOrder()).toBe("date");

    // Back to a puzzle, then into the aquarium again: still arranged by date.
    f.tankRoot.querySelector<HTMLButtonElement>(".tank-play")!.click();
    f.tankBtn.click();
    expect(seated(f)).toEqual(["2026-11-22", "2026-11-21", "2026-11-20"]);
  });

  it("rearranging the fish writes no board and adds no fish", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    setFish(f.boardRoot, 0);
    const saved = readBoard(date)!;

    f.tankBtn.click();
    const aquarium = readAquarium();
    f.tankRoot.querySelector<HTMLButtonElement>("button.tank-order-btn[data-order='rarity']")!.click();
    vi.advanceTimersByTime(60_000);
    expect(readBoard(date)).toEqual(saved);
    expect(readAquarium()).toEqual(aquarium);
    expect(readTankOrder()).toBe("rarity");
  });

  it("keeps the arrangement controls inside the tank page", () => {
    const f = openDate(`#/${today()}`);
    f.app.start();
    expect(f.tankRoot.hidden).toBe(true);
    const controls = f.tankRoot.querySelectorAll("button.tank-order-btn");
    expect(controls.length).toBe(3);
    // Every arrangement control belongs to the tank page, so while a puzzle is
    // on screen the whole page is hidden and none of them is reachable.
    for (const btn of Array.from(controls)) expect(btn.closest("#tank")).toBe(f.tankRoot);
  });
});

describe("app: Mlee Mode", () => {
  /** The header's Mlee toggle. */
  function toggle(root: HTMLElement): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>(".mlee-toggle")!;
  }

  /** Tap the toggle the way a press would, even when it is disabled. */
  function tap(root: HTMLElement): void {
    toggle(root).dispatchEvent(new Event("click"));
  }

  /** Turn Mlee on for an unsolved puzzle: tap, then confirm. */
  function mleeOn(root: HTMLElement): void {
    tap(root);
    tap(root);
  }

  function autoCells(root: HTMLElement): HTMLButtonElement[] {
    return Array.from(root.querySelectorAll<HTMLButtonElement>("button.board-cell.cell--auto"));
  }

  function timerHidden(root: HTMLElement): boolean {
    return (root.querySelector(".fish-timer") as HTMLElement).hidden;
  }

  function sub(root: HTMLElement): string {
    return (root.querySelector(".fish-sub") as HTMLElement).textContent ?? "";
  }

  function mockClipboard() {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    return writeText;
  }

  async function share(overlay: HTMLElement, writeText: ReturnType<typeof vi.fn>): Promise<string> {
    const btn = overlay.querySelector<HTMLButtonElement>(".win-share")!;
    const calls = writeText.mock.calls.length;
    btn.click();
    await vi.waitFor(() => expect(writeText.mock.calls.length).toBe(calls + 1));
    return writeText.mock.calls[calls][0] as string;
  }

  it("is off by default, with the timer and par shown", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("false");
    expect(timerHidden(f.headerRoot)).toBe(false);
    expect(sub(f.headerRoot)).toContain("par 1:00");
  });

  it("a single tap without confirming leaves Mlee off; a second tap turns it on and holds it", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    tap(f.headerRoot);
    expect(toggle(f.headerRoot).textContent).toContain("No fish");
    vi.advanceTimersByTime(3001);
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("false");
    expect(toggle(f.headerRoot).textContent).toBe("Mlee off");
    expect(readBoard(LAUNCH_DATE)?.forfeit ?? false).toBe(false);

    mleeOn(f.headerRoot);
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: true, assist: true });
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("true");
    expect(toggle(f.headerRoot).disabled).toBe(true);
    expect(toggle(f.headerRoot).title).not.toBe("");

    // The held toggle ignores taps.
    tap(f.headerRoot);
    tap(f.headerRoot);
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: true, assist: true });
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("true");
  });

  it("hides the timer and par while on, and keeps Mlee after a reload", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    mleeOn(f.headerRoot);
    expect(timerHidden(f.headerRoot)).toBe(true);
    expect(sub(f.headerRoot)).not.toContain("par");
    expect(sub(f.headerRoot)).toContain(`Puzzle #1 · ${LAUNCH_DATE} · Monday`);

    const g = openDate(`#/${LAUNCH_DATE}`, false);
    g.app.start();
    expect(toggle(g.headerRoot).getAttribute("aria-pressed")).toBe("true");
    expect(toggle(g.headerRoot).disabled).toBe(true);
  });

  it("applies to one mode and one date only", () => {
    const date = today();
    const yesterday = previousDay(date);
    const f = openDate(`#/${yesterday}`);
    f.app.start();
    mleeOn(f.headerRoot);
    expect(readBoard(yesterday)).toMatchObject({ forfeit: true, assist: true });

    // The next date starts with Mlee off.
    f.nextBtn.click();
    expect(f.app.currentDate()).toBe(date);
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("false");
    expect(autoCells(f.boardRoot).length).toBe(0);

    // The other mode on the Mlee date is off too.
    f.prevBtn.click();
    f.app.switchMode("deep");
    expect(f.app.currentDate()).toBe(yesterday);
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("false");
    expect(timerHidden(f.headerRoot)).toBe(false);
    expect(readBoard(yesterday, "deep")?.forfeit ?? false).toBe(false);

    // And back on the Classic date, it is still on.
    f.app.switchMode("classic");
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps Classic's fish when Mlee is turned on for the same date's Deep Water", () => {
    const date = today();
    const f = openDate(`#/${date}`);
    f.app.start();
    solveClassic(f.boardRoot, date, 30_000);
    expect(readAquarium().length).toBe(1);
    f.app.switchMode("deep");
    mleeOn(f.headerRoot);
    expect(readBoard(date, "deep")).toMatchObject({ forfeit: true, assist: true });
    expect(readBoard(date)).toMatchObject({ forfeit: false, assist: false });
    expect(readAquarium().length).toBe(1);
  });

  it("solving a Mlee puzzle adds no fish and claims no tier, even after a reload", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    mleeOn(f.headerRoot);
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000); // would be the rarest tier
    expect(readBoard(LAUNCH_DATE)!.solved).toBe(true);
    expect(readAquarium()).toEqual([]);

    // The win screen says Mlee, with no time, par result or fish.
    expect(f.winOverlay.querySelector(".fish-sub")!.textContent).toContain("Mlee Mode");
    expect((f.winOverlay.querySelector(".win-time") as HTMLElement).hidden).toBe(true);
    expect((f.winOverlay.querySelector(".win-earned") as HTMLElement).hidden).toBe(true);

    // No backfill on reload or revisit.
    const g = openDate(`#/${LAUNCH_DATE}`, false);
    g.app.start();
    g.app.switchMode("deep");
    g.app.switchMode("classic");
    expect(readAquarium()).toEqual([]);
  });

  it("a legacy-style solved Mlee board gets no backfilled fish", () => {
    window.localStorage.clear();
    writeBoard(LAUNCH_DATE, {
      size: puzzleSize(LAUNCH_DATE),
      cells: classicCells(LAUNCH_DATE),
      solved: true,
      solvedMs: null,
      forfeit: true,
      assist: true,
    });
    const f = openDate(`#/${LAUNCH_DATE}`, false);
    f.app.start();
    expect(readAquarium()).toEqual([]);
  });

  it("clear keeps a Mlee puzzle a Mlee puzzle", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    mleeOn(f.headerRoot);
    setFish(f.boardRoot, 0);
    f.app.clear();
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: true, assist: true });
    expect(toggle(f.headerRoot).getAttribute("aria-pressed")).toBe("true");
    expect(toggle(f.headerRoot).disabled).toBe(true);
    solveClassic(f.boardRoot, LAUNCH_DATE, 10_000);
    expect(readAquarium()).toEqual([]);
  });

  it("shows automatic marks only while Mlee is on, and drops them with the fish", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    setFish(f.boardRoot, 0);
    expect(autoCells(f.boardRoot).length).toBe(0);
    f.app.clear();

    mleeOn(f.headerRoot);
    setFish(f.boardRoot, 0);
    const marked = autoCells(f.boardRoot);
    expect(marked.length).toBeGreaterThan(0);
    // Row 0 and column 0 are crossed off, but the board record holds only the fish.
    const size = puzzleSize(LAUNCH_DATE);
    expect(marked.includes(f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell")[1])).toBe(true);
    expect(marked.includes(f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell")[size])).toBe(true);
    expect(readBoard(LAUNCH_DATE)!.cells).toBe("2" + "0".repeat(size * size - 1));

    // Removing the fish (fish -> empty) removes its marks.
    f.boardRoot.querySelectorAll<HTMLButtonElement>("button.board-cell")[0].dispatchEvent(new Event("click"));
    expect(autoCells(f.boardRoot).length).toBe(0);
  });

  it("shows automatic marks on a Deep Water tank", () => {
    const date = today();
    const f = openDate(`#/deep/${date}`);
    f.app.start();
    mleeOn(f.headerRoot);
    setFish(f.deepRoot, 0);
    const deepLayer = f.deepRoot.querySelectorAll<HTMLButtonElement>('.deep-layer[data-layer="1"] button.board-cell');
    expect(deepLayer[0].classList.contains("cell--auto")).toBe(true); // the pillar
    expect(deepLayer[9].classList.contains("cell--auto")).toBe(false); // its diagonal
  });

  it("toggles freely after a normal solve, without touching the fish or the solve", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000);
    const fishBefore = readAquarium();
    expect(fishBefore).toMatchObject([{ tier: 4, timeMs: 20_000 }]);

    f.app.clear();
    tap(f.headerRoot); // one tap, no confirmation
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: false, assist: true, solvedMs: 20_000 });
    expect(toggle(f.headerRoot).disabled).toBe(false);
    expect(timerHidden(f.headerRoot)).toBe(true);
    expect(sub(f.headerRoot)).not.toContain("par");

    solveClassic(f.boardRoot, LAUNCH_DATE, 5_000);
    expect(readAquarium()).toEqual(fishBefore);
    expect(readBoard(LAUNCH_DATE)!.solvedMs).toBe(20_000);

    tap(f.headerRoot);
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: false, assist: false });
    expect(timerHidden(f.headerRoot)).toBe(false);
    expect(sub(f.headerRoot)).toContain("par 1:00");
    expect(readAquarium()).toEqual(fishBefore);
  });

  it("turns off after a Mlee solve, and the puzzle still has no fish", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    mleeOn(f.headerRoot);
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000);
    expect(toggle(f.headerRoot).disabled).toBe(false);
    tap(f.headerRoot);
    expect(readBoard(LAUNCH_DATE)).toMatchObject({ forfeit: true, assist: false });
    expect(timerHidden(f.headerRoot)).toBe(false);
    expect(sub(f.headerRoot)).toContain("par 1:00");
    f.app.clear();
    solveClassic(f.boardRoot, LAUNCH_DATE, 5_000);
    expect(readAquarium()).toEqual([]);
  });

  it("marks a reopened Mlee solve's badge, without replaying the win", () => {
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    mleeOn(f.headerRoot);
    solveClassic(f.boardRoot, LAUNCH_DATE, 20_000);

    const g = openDate(`#/${LAUNCH_DATE}`, false);
    g.app.start();
    const badge = g.headerRoot.querySelector(".solved-badge") as HTMLElement;
    expect(badge.hidden).toBe(false);
    expect(badge.classList.contains("solved-badge--mlee")).toBe(true);
    expect(badge.textContent).toContain("MLEE");
    expect(g.winOverlay.classList.contains("win-hidden")).toBe(true);
  });

  it("shares a normal solve the same way whether Mlee is on or off", async () => {
    const writeText = mockClipboard();
    const f = openDate(`#/${LAUNCH_DATE}`);
    f.app.start();
    solveClassic(f.boardRoot, LAUNCH_DATE, 42_000);
    const off = await share(f.winOverlay, writeText);
    tap(f.headerRoot);
    expect(readBoard(LAUNCH_DATE)!.assist).toBe(true);
    const on = await share(f.winOverlay, writeText);
    expect(on).toBe(off);
    expect(on).toContain("0:42");
  });

  it("shares a Deep Water Mlee solve without time, par or species", async () => {
    const writeText = mockClipboard();
    const date = today();
    const f = openDate(`#/deep/${date}`);
    f.app.start();
    mleeOn(f.headerRoot);
    solveDeep(f.deepRoot, date, 100_000);
    const text = await share(f.winOverlay, writeText);
    expect(text).toContain(`Fishdoku Deep #${numberFor("deep", date)}`);
    expect(text).toContain("2×8×8");
    expect(text).toContain("solved in Mlee Mode");
    expect(text).toContain(`#/deep/${date}`);
    expect(text).not.toContain("1:40");
    expect(text).not.toContain("par");
    expect(text).not.toContain("⏱️");
  });
});

/** The local `YYYY-MM-DD` one day before `date`. */
function previousDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const prev = new Date(y, m - 1, d - 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}-${String(prev.getDate()).padStart(2, "0")}`;
}
