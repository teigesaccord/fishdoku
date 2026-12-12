import { describe, expect, it } from "vitest";
import { initWin } from "./win";
import { speciesFor } from "../core/species";

/** Build a win overlay and return its controls. */
function setup() {
  document.body.innerHTML = "";
  const overlay = document.createElement("div");
  overlay.classList.add("win-hidden");
  document.body.append(overlay);
  const view = initWin(overlay);
  return { overlay, view };
}

function text(root: HTMLElement, selector: string): string {
  return (root.querySelector(selector) as HTMLElement).textContent ?? "";
}

function hidden(root: HTMLElement, selector: string): boolean {
  return (root.querySelector(selector) as HTMLElement).hidden;
}

describe("win: the overlay", () => {
  it("shows the puzzle label and reveals the overlay", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    expect(text(overlay, ".fish-sub")).toBe("Puzzle #5 (2026-11-20) solved!");
    expect(overlay.classList.contains("win-hidden")).toBe(false);
  });

  it("reports the solve time against par", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    expect(text(overlay, ".win-time")).toBe("⏱️ 1:42 · 78s under par");
  });

  it("shows the fish the solve added to the aquarium", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    // The glyph is the same shape the tank page draws, so the reward matches.
    expect(text(overlay, ".win-earned")).toBe("+ >><> goldfish");
    expect(hidden(overlay, ".win-earned")).toBe(false);
  });

  it("names a rarer species for a Deep solve at the same tier", () => {
    const { overlay, view } = setup();
    view.show({
      mode: "deep",
      date: "2026-11-24",
      number: 2,
      solvedMs: 270_000,
      parMs: 360_000,
      species: speciesFor("deep", 3),
    });
    expect(text(overlay, ".fish-sub")).toBe("Deep #2 (2026-11-24) solved!");
    expect(text(overlay, ".win-time")).toBe("⏱️ 4:30 · 90s under par");
    expect(text(overlay, ".win-earned")).toBe("+ >><>~ lionfish");
  });

  it("says so plainly when the solve went over par", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-16",
      number: 1,
      solvedMs: 80_000,
      parMs: 60_000,
      species: speciesFor("classic", 1),
    });
    expect(text(overlay, ".win-time")).toBe("⏱️ 1:20 · 20s over par");
    expect(text(overlay, ".win-earned")).toBe("+ >-< minnow");
  });

  it("claims no time, par result or species for an untimed solve", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-16",
      number: 1,
      solvedMs: null,
      parMs: 60_000,
      species: speciesFor("classic", 1),
    });
    expect(hidden(overlay, ".win-time")).toBe(true);
    expect(hidden(overlay, ".win-earned")).toBe(true);
    expect(overlay.textContent).not.toContain("0:00");
    expect(overlay.textContent).not.toContain("minnow");
  });

  it("keeps the replay line alongside the par line", () => {
    const { overlay, view } = setup();
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      replayMs: 44_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    expect(text(overlay, ".win-time")).toBe("⏱️ 1:42 · 78s under par");
    expect(text(overlay, ".win-replay")).toBe("this replay: 0:44");
  });

  it("lets the player tap the fish to reach the aquarium", () => {
    const { overlay, view } = setup();
    let tapped = 0;
    view.onEarnedTap(() => {
      tapped += 1;
    });
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    const earned = overlay.querySelector(".win-earned") as HTMLButtonElement;
    expect(earned.tagName).toBe("BUTTON");
    earned.dispatchEvent(new Event("click"));
    expect(tapped).toBe(1);
    // Dismissal is the owner's call, so the fish tap alone leaves it showing.
    expect(overlay.classList.contains("win-hidden")).toBe(false);
  });

  it("hides the overlay again when it is dismissed", () => {
    const { overlay, view } = setup();
    let dismissed = false;
    view.onDismiss(() => {
      dismissed = true;
    });
    view.show({
      date: "2026-11-20",
      number: 5,
      solvedMs: 102_000,
      parMs: 180_000,
      species: speciesFor("classic", 3),
    });
    overlay.dispatchEvent(new Event("click"));
    expect(dismissed).toBe(true);
    view.hide();
    expect(overlay.classList.contains("win-hidden")).toBe(true);
  });
});

describe("win: Mlee Mode", () => {
  for (const mode of ["classic", "deep"] as const) {
    it(`says a ${mode} puzzle was solved in Mlee Mode, with no time, par result or fish`, () => {
      const { overlay, view } = setup();
      view.show({
        mode,
        date: "2026-11-24",
        number: 2,
        solvedMs: 100_000,
        replayMs: 100_000,
        parMs: 360_000,
        species: speciesFor(mode, 4),
        mlee: true,
      });
      const name = mode === "deep" ? "Deep" : "Puzzle";
      expect(text(overlay, ".fish-sub")).toBe(`${name} #2 (2026-11-24) solved in Mlee Mode!`);
      expect(hidden(overlay, ".win-time")).toBe(true);
      expect(text(overlay, ".win-time")).toBe("");
      expect(hidden(overlay, ".win-earned")).toBe(true);
      expect(text(overlay, ".win-earned")).toBe("");
      expect(hidden(overlay, ".win-replay")).toBe(true);
      expect(overlay.classList.contains("win-hidden")).toBe(false);
    });
  }

  it("shows the time and fish again for a later solve without Mlee", () => {
    const { overlay, view } = setup();
    const model = { date: "2026-11-20", number: 5, solvedMs: 102_000, parMs: 180_000, species: speciesFor("classic", 3) };
    view.show({ ...model, mlee: true });
    view.show(model);
    expect(text(overlay, ".fish-sub")).toBe("Puzzle #5 (2026-11-20) solved!");
    expect(hidden(overlay, ".win-time")).toBe(false);
    expect(hidden(overlay, ".win-earned")).toBe(false);
  });
});
