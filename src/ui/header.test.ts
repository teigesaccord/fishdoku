import { describe, expect, it } from "vitest";
import { initHeader } from "./header";

/** Build a header root plus its nav controls and return the view. */
function setup() {
  document.body.innerHTML = "";
  const headerRoot = document.createElement("div");
  const prevBtn = document.createElement("button");
  const nextBtn = document.createElement("button");
  document.body.append(headerRoot, prevBtn, nextBtn);
  const view = initHeader(headerRoot, { prevBtn, nextBtn });
  return { headerRoot, prevBtn, nextBtn, view };
}

function subText(root: HTMLElement): string {
  return (root.querySelector(".fish-sub") as HTMLElement).textContent ?? "";
}

describe("header: puzzle label", () => {
  it("shows the puzzle number, date and weekday for a classic puzzle", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-21", number: 6, parMs: 120_000, solved: false, canPrev: true, canNext: false });
    expect(subText(headerRoot)).toBe("Puzzle #6 · 2026-11-21 · Saturday · par 2:00");
  });

  it("names the weekday of the viewed date rather than today", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-16", number: 1, parMs: 60_000, solved: false, canPrev: false, canNext: true });
    expect(subText(headerRoot)).toBe("Puzzle #1 · 2026-11-16 · Monday · par 1:00");
  });

  it("changes the weekday when the viewed date changes", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-23", number: 8, parMs: 60_000, solved: false, canPrev: true, canNext: false });
    expect(subText(headerRoot)).toBe("Puzzle #8 · 2026-11-23 · Monday · par 1:00");
    view.render({ date: "2026-11-22", number: 7, parMs: 90_000, solved: false, canPrev: true, canNext: true });
    expect(subText(headerRoot)).toBe("Puzzle #7 · 2026-11-22 · Sunday · par 1:30");
  });

  it("names all seven weekdays across a full week", () => {
    const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const { headerRoot, view } = setup();
    for (let i = 0; i < 7; i++) {
      const date = `2026-11-${String(15 + i).padStart(2, "0")}`;
      view.render({ date, number: i + 1, parMs: 60_000, solved: false, canPrev: true, canNext: true });
      expect(subText(headerRoot)).toBe(`Puzzle #${i + 1} · ${date} · ${names[i]} · par 1:00`);
    }
  });

  it("shows the weekday in the Deep label too", () => {
    const { headerRoot, view } = setup();
    view.render({ mode: "deep", date: "2026-11-24", number: 2, parMs: 360_000, solved: false, canPrev: true, canNext: false });
    expect(subText(headerRoot)).toBe("Deep #2 · 2026-11-24 · Tuesday · par 6:00");
  });

  it("leaves the label alone on timer ticks", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-21", number: 6, parMs: 120_000, solved: false, canPrev: true, canNext: false });
    const before = subText(headerRoot);
    view.setTime(45_000);
    expect(subText(headerRoot)).toBe(before);
    expect((headerRoot.querySelector(".fish-timer") as HTMLElement).textContent).toBe("0:45");
  });
});

describe("header: par readout", () => {
  it("shows par alongside the label so the player can read it while playing", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-20", number: 5, parMs: 240_000, solved: false, canPrev: true, canNext: false });
    expect(subText(headerRoot)).toContain("par 4:00");
    view.setTime(90_000);
    expect(subText(headerRoot)).toContain("par 4:00");
    expect((headerRoot.querySelector(".fish-timer") as HTMLElement).textContent).toBe("1:30");
  });

  it("keeps the par readout while the board is already solved", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-19", number: 4, parMs: 180_000, solved: true, canPrev: true, canNext: true });
    expect(subText(headerRoot)).toContain("par 3:00");
    expect((headerRoot.querySelector(".solved-badge") as HTMLElement).hidden).toBe(false);
  });

  it("rewrites par when the viewed puzzle changes, not on a tick", () => {
    const { headerRoot, view } = setup();
    view.render({ date: "2026-11-16", number: 1, parMs: 60_000, solved: false, canPrev: false, canNext: true });
    view.setTime(10_000);
    expect(subText(headerRoot)).toBe("Puzzle #1 · 2026-11-16 · Monday · par 1:00");
    view.render({ mode: "deep", date: "2026-11-23", number: 1, parMs: 360_000, solved: false, canPrev: false, canNext: true });
    expect(subText(headerRoot)).toBe("Deep #1 · 2026-11-23 · Monday · par 6:00");
  });
});
