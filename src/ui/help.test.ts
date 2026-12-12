import { describe, expect, it } from "vitest";
import { initHelp } from "./help";
import { puzzleSize } from "../core/daily";
import { PAR_MS } from "../core/par";
import { SPECIES } from "../core/species";
import { formatTime } from "../share";

function setup() {
  document.body.innerHTML = "";
  const overlay = document.createElement("div");
  overlay.className = "win-hidden";
  const btn = document.createElement("button");
  document.body.append(btn, overlay);
  return { overlay, btn, view: initHelp(overlay, btn) };
}

describe("help overlay", () => {
  it("opens from the button and explains the rules", () => {
    const { overlay, btn } = setup();
    expect(overlay.classList.contains("win-hidden")).toBe(true);
    btn.click();
    expect(overlay.classList.contains("win-hidden")).toBe(false);
    expect(overlay.textContent).toContain("every row");
    expect(overlay.textContent).toContain("not even diagonally");
  });

  it("includes a Deep Water section with the layer, pillar and touching rules", () => {
    const { overlay, btn } = setup();
    btn.click();
    const text = overlay.textContent ?? "";
    expect(text).toContain("Deep Water");
    expect(text).toContain("two 8×8 layers");
    expect(text).toContain("One fish per pillar");
    expect(text).toContain("No touching through the water");
    expect(overlay.querySelector(".help-shadow pre")?.textContent).toContain("x x x");
  });

  it("shows a weekday size ramp naming all seven days", () => {
    const { overlay, btn } = setup();
    btn.click();
    const pre = overlay.querySelector(".help-ramp pre")?.textContent ?? "";
    for (const name of ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]) {
      expect(pre).toContain(name);
    }
  });

  it("lists each weekday's size exactly as puzzleSize returns it", () => {
    const { overlay, btn } = setup();
    btn.click();
    const pre = overlay.querySelector(".help-ramp pre")?.textContent ?? "";
    // One date per weekday; the row for each must match the size that date gets.
    const dateByWeekday: Record<string, string> = {
      Sunday: "2026-11-15",
      Monday: "2026-11-16",
      Tuesday: "2026-11-17",
      Wednesday: "2026-11-18",
      Thursday: "2026-11-19",
      Friday: "2026-11-20",
      Saturday: "2026-11-21",
    };
    for (const [name, date] of Object.entries(dateByWeekday)) {
      const n = puzzleSize(date);
      expect(pre).toMatch(new RegExp(`${name}\\s+${n} x ${n}`));
    }
  });

  it("says a puzzle exists on every day of the week and names the weekend", () => {
    const { overlay, btn } = setup();
    btn.click();
    const text = overlay.textContent ?? "";
    expect(text).toContain("every day of the week");
    expect(text).toContain("Saturday");
    expect(text).toContain("Sunday");
    // The weekend rows are part of the ramp itself, not just the caption.
    const pre = overlay.querySelector(".help-ramp pre")?.textContent ?? "";
    expect(pre).toMatch(/Saturday\s+9 x 9/);
    expect(pre).toMatch(/Sunday\s+8 x 8/);
  });

  it("closes via Got it, the backdrop and Escape", () => {
    const { overlay, btn, view } = setup();
    btn.click();
    overlay.querySelector<HTMLButtonElement>(".help-close")!.click();
    expect(view.isOpen()).toBe(false);

    btn.click();
    overlay.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(view.isOpen()).toBe(false);

    btn.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(view.isOpen()).toBe(false);
    expect(document.activeElement).toBe(btn);
  });

  it("ignores clicks inside the box", () => {
    const { overlay, btn, view } = setup();
    btn.click();
    overlay.querySelector<HTMLElement>(".help-box")!.click();
    expect(view.isOpen()).toBe(true);
  });
});

describe("help overlay: par and the aquarium", () => {
  it("explains par, the four rarity bands and one fish per solve", () => {
    const { overlay, btn } = setup();
    btn.click();
    const text = overlay.textContent ?? "";
    expect(text).toContain("Your aquarium");
    expect(text).toContain("one fish to your aquarium");
    for (const band of ["over par", "at or under par", "at or under 3/4 par", "at or under 1/2 par"]) {
      expect(text).toContain(band);
    }
  });

  it("explains that the fish swim and how to arrange them", () => {
    const { overlay, btn } = setup();
    btn.click();
    const text = overlay.textContent ?? "";
    expect(text).toContain("swim around in the tank");
    for (const control of ["Rarity", "Date", "Free swim"]) {
      expect(text).toContain(control);
    }
    // The choice is kept, so the help says the tank opens the way it was left.
    expect(text).toContain("the way you left it");
  });

  it("lists every par time exactly as the scoring table holds it", () => {
    const { overlay, btn } = setup();
    btn.click();
    const pre = overlay.querySelector(".help-par pre")?.textContent ?? "";
    for (const [mode, label] of [["classic", "Classic"], ["deep", "Deep"]] as const) {
      for (const [size, par] of Object.entries(PAR_MS[mode as keyof typeof PAR_MS])) {
        expect(pre).toContain(`${label} ${size} x ${size}  ${formatTime(Number(par))}`);
      }
    }
    // Deep Water has one par line, for its single tank size.
    expect(pre.split("\n").filter((line) => line.startsWith("Deep"))).toHaveLength(1);
  });

  it("shows all eight species with the glyph the tank page draws", () => {
    const { overlay, btn } = setup();
    btn.click();
    const pre = overlay.querySelector(".help-species pre")?.textContent ?? "";
    for (const mode of ["classic", "deep"] as const) {
      for (const species of SPECIES[mode]) {
        expect(pre).toContain(species.glyph);
        expect(pre).toContain(species.name);
      }
    }
    expect(pre).toContain("Classic");
    expect(pre).toContain("Deep Water");
  });

  it("tells the player where the fish live", () => {
    const { overlay, btn } = setup();
    btn.click();
    expect(overlay.textContent ?? "").toContain("tank page");
  });
});

describe("help overlay: Mlee Mode", () => {
  it("has a Mlee Mode section covering what it does, its scope and its cost", () => {
    const { overlay, btn } = setup();
    btn.click();
    const section = overlay.querySelector(".help-mlee");
    expect(section).not.toBeNull();
    expect(section!.querySelector("h3")?.textContent).toBe("Mlee Mode");
    const text = section!.textContent ?? "";
    expect(text).toContain("hides the timer");
    expect(text).toContain("crosses off");
    expect(text).toContain("can't hold a fish");
    expect(text).toContain("one puzzle in one mode");
    expect(text).toContain("costs that puzzle's fish");
  });
});
