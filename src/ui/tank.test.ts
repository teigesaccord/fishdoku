import { describe, expect, it } from "vitest";
import { initTank } from "./tank";
import { numberFor } from "../core/daily";
import { speciesFor } from "../core/species";

/** Build a tank root and return its view. */
function setup() {
  document.body.innerHTML = "";
  const root = document.createElement("div");
  document.body.append(root);
  const view = initTank(root);
  return { root, view };
}

function text(root: HTMLElement, selector: string): string {
  return (root.querySelector(selector) as HTMLElement).textContent ?? "";
}

const classic = {
  mode: "classic" as const,
  date: "2026-11-22",
  tier: 3,
  timeMs: 102_000,
  parMs: 180_000,
};
const deep = { mode: "deep" as const, date: "2026-11-24", tier: 4, timeMs: 150_000, parMs: 360_000 };

describe("tank: the collection", () => {
  it("prompts an empty aquarium to play", () => {
    const { root, view } = setup();
    view.show([]);
    const empty = root.querySelector(".tank-empty") as HTMLElement;
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toContain("Play today's puzzle");
    expect(text(root, ".tank-counts")).toBe("0 fish");
    expect(root.querySelectorAll("button.tank-fish").length).toBe(0);
  });

  it("counts the fish it shows, per mode and overall", () => {
    const { root, view } = setup();
    view.show([classic, { ...classic, date: "2026-11-21" }, { ...classic, date: "2026-11-20" }, deep]);
    expect(text(root, ".tank-counts")).toBe("Classic 3 · Deep 1 · 4 total");
    expect(root.querySelectorAll("button.tank-fish").length).toBe(4);
  });

  it("draws the whole collection inside one glass of water", () => {
    const { root, view } = setup();
    view.show([classic, deep]);
    // One tank, not one box per mode: the modes share the water and the
    // furniture, and the counts above the glass are what tell them apart.
    expect(root.querySelectorAll(".tank-water").length).toBe(1);
    const water = root.querySelector(".tank-water") as HTMLElement;
    expect(water.querySelectorAll("button.tank-fish").length).toBe(2);
    expect(water.querySelectorAll(".tank-fish-slot").length).toBe(2);
  });

  it("furnishes the glass with ASCII decorations, not with a picture", () => {
    const { root, view } = setup();
    view.show([classic, { ...classic, date: "2026-11-21" }, deep]);
    const water = root.querySelector(".tank-water") as HTMLElement;
    expect(water.querySelector(".tank-surface")!.textContent).toContain("~");
    expect(water.querySelector(".tank-gravel")!.textContent.length).toBeGreaterThan(100);
    const decor = Array.from(water.querySelectorAll(".tank-decor"));
    expect(decor.length).toBeGreaterThanOrEqual(4);
    for (const el of decor) {
      expect((el as HTMLElement).dataset.kind).toBeTruthy();
      expect((el as HTMLElement).style.left).toContain("%");
      expect((el as HTMLElement).style.top).toContain("%");
    }
    // A plant and a stone are the minimum that makes it read as a tank.
    expect(decor.some((el) => (el as HTMLElement).dataset.kind === "plant")).toBe(true);
  });

  it("counts each mode's fish by tier, naming the species", () => {
    const { root, view } = setup();
    view.show([
      classic,
      { ...classic, date: "2026-11-21", tier: 3 },
      { ...classic, date: "2026-11-20", tier: 1 },
    ]);
    // Rarest first, so the prize fish read at the top of the readout.
    expect(text(root, ".tank-tiers")).toBe(
      `Classic · ${speciesFor("classic", 3).name} × 2 · ${speciesFor("classic", 1).name} × 1`,
    );
  });

  it("draws each fish with the species glyph that solve earned", () => {
    const { root, view } = setup();
    view.show([classic, deep]);
    const [first, second] = root.querySelectorAll("button.tank-fish");
    expect(first!.textContent).toBe(speciesFor("classic", classic.tier).glyph);
    expect(second!.textContent).toBe(speciesFor("deep", deep.tier).glyph);
    expect(first!.textContent).not.toBe(second!.textContent);
  });

  it("hides the empty prompt once there is a fish", () => {
    const { root, view } = setup();
    view.show([classic]);
    expect((root.querySelector(".tank-empty") as HTMLElement).hidden).toBe(true);
  });
});

describe("tank: where a fish came from", () => {
  it("names the mode, number, date, time and par result when a fish is tapped", () => {
    const { root, view } = setup();
    view.show([classic]);
    const fish = root.querySelector("button.tank-fish")!;
    fish.dispatchEvent(new Event("click"));
    const provenance = text(root, ".tank-provenance");
    expect(provenance).toBe(
      `Classic #${numberFor("classic", classic.date)} · ${classic.date} · 1:42 · 78s under par · ${speciesFor("classic", classic.tier).name}`,
    );
  });

  it("links to that puzzle", () => {
    const { root, view } = setup();
    view.show([deep]);
    (root.querySelector("button.tank-fish") as HTMLElement).dispatchEvent(new Event("click"));
    const link = root.querySelector(".tank-link") as HTMLAnchorElement;
    expect(link.hidden).toBe(false);
    expect(link.getAttribute("href")).toBe(`#/deep/${deep.date}`);
  });

  it("claims no time or par result for a fish backfilled without one", () => {
    const { root, view } = setup();
    view.show([{ mode: "classic", date: "2026-11-16", tier: 1, timeMs: null, parMs: 60_000 }]);
    (root.querySelector("button.tank-fish") as HTMLElement).dispatchEvent(new Event("click"));
    const provenance = text(root, ".tank-provenance");
    expect(provenance).toContain("no recorded time");
    expect(provenance).not.toContain("0:00");
    expect(provenance).not.toContain("under par");
  });

  it("clears the provenance line when the collection is redrawn", () => {
    const { root, view } = setup();
    view.show([classic]);
    (root.querySelector("button.tank-fish") as HTMLElement).dispatchEvent(new Event("click"));
    expect(text(root, ".tank-provenance")).not.toBe("");
    view.show([classic]);
    expect(text(root, ".tank-provenance")).toBe("");
    expect((root.querySelector(".tank-link") as HTMLElement).hidden).toBe(true);
  });
});

describe("tank: getting back to play", () => {
  it("fires the play-today control when it is tapped", () => {
    const { root, view } = setup();
    let played = 0;
    view.onPlayToday(() => {
      played += 1;
    });
    const btn = root.querySelector("button.tank-play") as HTMLButtonElement;
    expect(btn.textContent).toBe("Play today");
    btn.dispatchEvent(new Event("click"));
    expect(played).toBe(1);
  });
});

/** The fish on screen, in the order they sit in their row. */
function fishDates(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll("button.tank-fish")).map(
    (el) => (el as HTMLElement).dataset.date as string,
  );
}

/** The swim pose a fish was given, as inline custom properties. */
function pose(el: Element): string {
  return (el as HTMLElement).getAttribute("style") ?? "";
}

describe("tank: the fish are alive", () => {
  it("draws the glyph inside the fish so the swim never shrinks the tap target", () => {
    const { root, view } = setup();
    view.show([classic]);
    const fish = root.querySelector("button.tank-fish") as HTMLElement;
    const body = fish.querySelector(".tank-fish-body") as HTMLElement;
    // The button is still the 44px target and still reads as the species glyph.
    expect(fish.textContent).toBe(speciesFor("classic", classic.tier).glyph);
    expect(body.textContent).toBe(speciesFor("classic", classic.tier).glyph);
  });

  it("gives every fish its own wander, tempo and facing", () => {
    const { root, view } = setup();
    view.show([classic, { ...classic, date: "2026-11-21" }, { ...classic, date: "2026-11-20" }]);
    const bodies = Array.from(root.querySelectorAll(".tank-fish-body"));
    const buttons = Array.from(root.querySelectorAll("button.tank-fish"));
    expect(bodies.length).toBe(3);
    for (const body of bodies) {
      for (const prop of ["--swim-face", "--swim-tilt", "--beat", "--beat-delay"]) {
        expect(pose(body)).toContain(prop);
      }
    }
    for (const btn of buttons) {
      for (const prop of ["--p1x", "--p1y", "--p2x", "--p2y", "--p3x", "--p3y", "--wander", "--wander-delay"]) {
        expect(pose(btn)).toContain(prop);
      }
    }
    // A shoal moving in lockstep would read as a still image.
    expect(new Set(bodies.map(pose)).size).toBe(3);
    expect(new Set(buttons.map(pose)).size).toBe(3);
  });

  it("scatters the fish through the open water instead of lining them up", () => {
    const { root, view } = setup();
    view.show([classic, { ...classic, date: "2026-11-21" }, { ...classic, date: "2026-11-20" }]);
    const slots = Array.from(root.querySelectorAll(".tank-fish-slot")) as HTMLElement[];
    const spots = slots.map((slot) => [slot.style.getPropertyValue("--fx"), slot.style.getPropertyValue("--fy")]);
    for (const [x, y] of spots) {
      expect(x).toMatch(/^\d+(\.\d+)?%$/);
      expect(y).toMatch(/^\d+(\.\d+)?%$/);
      // Loose fish own a spot in the water, not a row: nothing is pinned to the
      // gravel bed or the surface line.
      expect(Number(x.slice(0, -1))).toBeGreaterThanOrEqual(10);
      expect(Number(x.slice(0, -1))).toBeLessThanOrEqual(82);
      expect(Number(y.slice(0, -1))).toBeGreaterThanOrEqual(12);
      expect(Number(y.slice(0, -1))).toBeLessThanOrEqual(70);
    }
    expect(new Set(spots.map(String)).size).toBe(3);
    // And no fish is parked at a seat yet: the seat comes from an arrangement.
    for (const slot of slots) expect(slot.style.left).toBe("");
  });

  it("keeps a fish in the same spot and pose when the tank is redrawn", () => {
    const { root, view } = setup();
    view.show([classic]);
    const first = pose(root.querySelector(".tank-fish-slot")!);
    const firstBody = pose(root.querySelector(".tank-fish-body")!);
    view.show([classic]);
    expect(pose(root.querySelector(".tank-fish-slot")!)).toBe(first);
    expect(pose(root.querySelector(".tank-fish-body")!)).toBe(firstBody);
  });

  it("gives the same date's fish in the two modes different poses", () => {
    const { root, view } = setup();
    view.show([{ ...classic, mode: "classic" }, { ...classic, mode: "deep", tier: 2 }]);
    const bodies = Array.from(root.querySelectorAll(".tank-fish-body"));
    expect(pose(bodies[0]!)).not.toBe(pose(bodies[1]!));
  });
});

describe("tank: swimming into order", () => {
  const loose = [
    { ...classic, date: "2026-11-22", tier: 1, timeMs: 170_000 }, // minnow, slowest
    { ...classic, date: "2026-11-21", tier: 4, timeMs: 40_000 }, // koi, fastest
    { ...classic, date: "2026-11-20", tier: 2, timeMs: 90_000 }, // guppy
  ];

  it("offers the three arrangements under the counts", () => {
    const { root, view } = setup();
    view.show(loose);
    const btns = Array.from(root.querySelectorAll("button.tank-order-btn"));
    expect(btns.map((b) => (b as HTMLElement).dataset.order)).toEqual(["free", "rarity", "date"]);
    expect(btns.map((b) => b.textContent)).toEqual(["Free swim", "Rarity", "Date"]);
    for (const btn of btns) expect((btn as HTMLElement).getAttribute("aria-label")!.length).toBeGreaterThan(0);
  });

  it("starts loose, with the free-swim control marked", () => {
    const { root, view } = setup();
    view.show(loose);
    const pressed = Array.from(root.querySelectorAll("button.tank-order-btn")).map(
      (b) => (b as HTMLElement).getAttribute("aria-pressed"),
    );
    expect(pressed).toEqual(["true", "false", "false"]);
    expect(fishDates(root)).toEqual(["2026-11-22", "2026-11-21", "2026-11-20"]);
  });

  it("opens in the arrangement the player left the tank in", () => {
    const { root, view } = setup();
    view.show(loose, "rarity");
    expect(fishDates(root)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
    const rarity = root.querySelector("button.tank-order-btn[data-order='rarity']") as HTMLElement;
    expect(rarity.getAttribute("aria-pressed")).toBe("true");
    expect((root.querySelector("button.tank-order-btn[data-order='free']") as HTMLElement).getAttribute("aria-pressed")).toBe("false");
  });

  it("sends the fish to the arrangement whose control was tapped", () => {
    const { root, view } = setup();
    view.show(loose);
    (root.querySelector("button.tank-order-btn[data-order='rarity']") as HTMLElement).dispatchEvent(new Event("click"));
    expect(fishDates(root)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
  });

  it("reports the chosen arrangement so the app can remember it", () => {
    const { root, view } = setup();
    const chosen: string[] = [];
    view.onOrder((order) => chosen.push(order));
    view.show(loose);
    (root.querySelector("button.tank-order-btn[data-order='date']") as HTMLElement).dispatchEvent(new Event("click"));
    expect(chosen).toEqual(["date"]);
  });

  it("ranks a Deep fish above the Classic fish of the same tier", () => {
    const { root, view } = setup();
    view.show([
      { ...classic, date: "2026-11-22", tier: 2 },
      { ...classic, date: "2026-11-21", tier: 2 },
      { ...deep, date: "2026-11-20", tier: 2 },
    ]);
    (root.querySelector("button.tank-order-btn[data-order='rarity']") as HTMLElement).dispatchEvent(new Event("click"));
    // One glass, one ranking: the Deep fish outranks the Classic fish of the
    // same tier, and the two Classic fish keep the order they were earned in.
    expect(fishDates(root)).toEqual(["2026-11-20", "2026-11-22", "2026-11-21"]);
  });

  it("moves the fish that are on screen instead of replacing them", () => {
    const { root, view } = setup();
    view.show(loose);
    const before = Array.from(root.querySelectorAll("button.tank-fish"));
    view.arrange("rarity");
    const after = Array.from(root.querySelectorAll("button.tank-fish"));
    // Same elements, new seats: a fish keeps its tap target and its provenance.
    expect(after.length).toBe(before.length);
    for (const el of after) expect(before).toContain(el);
    expect(fishDates(root)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
  });

  it("keeps a fish that swam somewhere new tappable and still labelled", () => {
    const { root, view } = setup();
    view.show(loose);
    view.arrange("rarity");
    const rarest = root.querySelector("button.tank-fish") as HTMLElement;
    expect(rarest.dataset.date).toBe("2026-11-21");
    expect(rarest.textContent).toBe(speciesFor("classic", 4).glyph);
    rarest.dispatchEvent(new Event("click"));
    expect(text(root, ".tank-provenance")).toContain("2026-11-21");
  });

  it("leaves the counts and the tier counts alone when the fish move", () => {
    const { root, view } = setup();
    view.show(loose);
    const counts = text(root, ".tank-counts");
    const tiers = text(root, ".tank-tiers");
    view.arrange("date");
    expect(text(root, ".tank-counts")).toBe(counts);
    expect(text(root, ".tank-tiers")).toBe(tiers);
  });

  it("settles after one arrangement", () => {
    const { root, view } = setup();
    view.show(loose);
    view.arrange("rarity");
    const once = fishDates(root);
    view.arrange("rarity");
    expect(fishDates(root)).toEqual(once);
  });

  it("loosens the fish again when free swim is tapped", () => {
    const { root, view } = setup();
    view.show(loose, "rarity");
    (root.querySelector("button.tank-order-btn[data-order='free']") as HTMLElement).dispatchEvent(new Event("click"));
    expect(fishDates(root)).toEqual(["2026-11-22", "2026-11-21", "2026-11-20"]);
  });

  it("still offers the controls to an empty tank", () => {
    const { root, view } = setup();
    view.show([]);
    expect(root.querySelectorAll("button.tank-order-btn").length).toBe(3);
    expect(root.querySelectorAll("button.tank-fish").length).toBe(0);
  });
});

/**
 * Give the fish real geometry: the nth fish slot sits 60px along the glass, so a
 * fish that changes seat reports a non-zero move. jsdom reports every box as
 * zero, which would otherwise hide both the swim staging and the reduced-motion
 * shortcut.
 */
function withGeometry<T>(fn: () => T): T {
  const original = HTMLElement.prototype.getBoundingClientRect;
  const seatRect = function (this: HTMLElement): DOMRect {
    const seat = Array.prototype.indexOf.call(document.querySelectorAll(".tank-fish-slot"), this);
    return {
      x: seat * 60,
      y: 0,
      left: seat * 60,
      top: 0,
      right: seat * 60 + 56,
      bottom: 24,
      width: 56,
      height: 24,
      toJSON: () => ({}),
    } as DOMRect;
  };
  const pin = (value: () => DOMRect) =>
    Object.defineProperty(HTMLElement.prototype, "getBoundingClientRect", {
      configurable: true,
      value,
    });

  pin(seatRect);
  try {
    return fn();
  } finally {
    pin(original);
  }
}

/** Pretend the device asked for reduced motion while `fn` runs. */
function withReducedMotion<T>(fn: () => T): T {
  const original = window.matchMedia;
  window.matchMedia = (query: string) =>
    ({ matches: query.includes("prefers-reduced-motion: reduce") }) as MediaQueryList;
  try {
    return fn();
  } finally {
    window.matchMedia = original;
  }
}

/**
 * Hold the release of a swim until the test asks for it, so the parked frame
 * can be inspected before the fish are carried to their new seats.
 */
function withFrames<T>(fn: () => T): { result: T; release: () => void } {
  const original = window.requestAnimationFrame;
  const queued: FrameRequestCallback[] = [];
  window.requestAnimationFrame = (callback: FrameRequestCallback) => {
    queued.push(callback);
    return queued.length;
  };
  try {
    const result = fn();
    return { result, release: () => queued.forEach((callback) => callback(0)) };
  } finally {
    window.requestAnimationFrame = original;
  }
}

const arranged = [
  { ...classic, date: "2026-11-22", tier: 1, timeMs: 170_000 },
  { ...classic, date: "2026-11-21", tier: 4, timeMs: 40_000 },
  { ...classic, date: "2026-11-20", tier: 2, timeMs: 90_000 },
];

describe("tank: the fish swim into place", () => {
  it("parks a fish at its old seat and releases it, so it swims across", () => {
    const { root, view } = setup();
    view.show(arranged);
    const frames = withFrames(() => withGeometry(() => view.arrange("rarity")));

    const slots = Array.from(root.querySelectorAll(".tank-fish-slot")) as HTMLElement[];
    const parked = slots.filter((slot) => slot.style.transition === "none");
    // A fish that changed seat is thrown back to where it was, and released on
    // the next frame so CSS carries it to its new seat.
    expect(parked.length).toBe(3);
    for (const slot of parked) {
      expect(slot.style.transform).toContain("translate(calc(-50%");
      expect(slot.style.getPropertyValue("--rank-delay")).not.toBe("");
    }
    // The seats are already final, so the motion is only the decoration.
    expect(fishDates(root)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
    for (const slot of slots) expect(slot.style.left).toMatch(/^\d+(\.\d+)?%$/);

    frames.release();
    // Released: the park is gone and only the seat is left behind.
    for (const slot of slots) {
      expect(slot.style.transition).toBe("");
      expect(slot.style.transform).toBe("");
    }
  });

  it("sends the fish straight to their seats when motion is reduced", () => {
    const { root, view } = setup();
    view.show(arranged);
    withReducedMotion(() => withGeometry(() => view.arrange("rarity")));

    expect(fishDates(root)).toEqual(["2026-11-21", "2026-11-20", "2026-11-22"]);
    // Nothing is staged: no fish is parked at its old seat for a frame first.
    for (const slot of Array.from(root.querySelectorAll(".tank-fish-slot")) as HTMLElement[]) {
      expect(slot.style.transition).toBe("");
      expect(slot.style.transform).toBe("");
      expect(slot.style.getPropertyValue("--rank-delay")).toBe("");
      // And they still end up in the arrangement they were sent to.
      expect(slot.style.left).toMatch(/^\d+(\.\d+)?%$/);
    }
  });

  it("marks the glass ranked, so the fish stop wandering in their seats", () => {
    const { root, view } = setup();
    view.show(arranged);
    const water = root.querySelector(".tank-water") as HTMLElement;
    expect(water.classList.contains("tank-ranked")).toBe(false);
    view.arrange("rarity");
    expect(water.classList.contains("tank-ranked")).toBe(true);
    // The glass knows how many rows it is holding, so it can grow for them.
    expect(water.style.getPropertyValue("--rank-rows")).toBe("1");
    view.arrange("free");
    expect(water.classList.contains("tank-ranked")).toBe(false);
    expect(water.style.getPropertyValue("--rank-rows")).toBe("");
  });

  it("keeps every fish's own facing, so a still tank still reads as fish", () => {
    const { root, view } = setup();
    view.show(arranged);
    const bodies = Array.from(root.querySelectorAll(".tank-fish-body")) as HTMLElement[];
    expect(bodies.length).toBe(3);
    // The CSS still mirrors the glyph under reduced motion, so each fish faces
    // the way it was given rather than all pointing the same way.
    for (const body of bodies) {
      expect(["1", "-1"]).toContain(body.style.getPropertyValue("--swim-face"));
    }
  });
});
