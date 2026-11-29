/**
 * Tank view: the aquarium page at `#/tank`.
 *
 * The page is a fish tank, not a list: a glass of water with a surface ripple,
 * a sandy bed, swaying weed, coral, a castle, a treasure chest, an anchor,
 * shells and rising bubbles, and the
 * fish the player has earned swimming freely around the whole of it. Each fish
 * is still a tappable control that names the puzzle it came from, and the counts
 * above the glass still report the collection per mode and per tier.
 *
 * The fish are loose by default: every one sits at its own spot in the open
 * water (`core/swim.ts`) and wanders a slow path around it. Tapping an
 * arrangement control sends them swimming into ordered rows instead
 * (`core/order.ts`), and tapping `Free swim` looses them again. Arranging moves
 * the fish that are already on screen rather than rebuilding them, so a fish
 * keeps its tap target and its provenance, and no board or clock is touched.
 */

import { formatTime } from "../share";
import { describePar, parResult } from "../core/par";
import { numberFor } from "../core/daily";
import { speciesFor } from "../core/species";
import {
  DEFAULT_ORDER,
  ORDER_ARIA,
  ORDER_KEYS,
  ORDER_LABEL,
  isOrderKey,
  orderFor,
} from "../core/order";
import type { OrderKey } from "../core/order";
import { driftFor, floatFor, seatsFor } from "../core/swim";
import { decorFor, GRAVEL, SURFACE } from "../core/decor";
import { hashFor } from "../router";
import type { AquariumEntry } from "../storage";

/** Whether the device is asking for less motion; jsdom/no matchMedia swims. */
function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** ASCII heading for the tank page. */
const TANK_ART = "~~~ < aquarium > ~~~";

/** Human names for the two modes, as the tank page labels them. */
const MODE_LABEL: Record<"classic" | "deep", string> = {
  classic: "Classic",
  deep: "Deep",
};

/** The widest a fish control gets, used to decide how many fit across the tank. */
const FISH_WIDTH = 96;

/** How long a fish waits before it files into place behind the one before it. */
const RANK_STAGGER = 70;

/** One fish on screen: the solve it came from and the two elements drawing it. */
interface Item {
  readonly entry: AquariumEntry;
  /** The seat: a point in the water, loose or ranked. */
  readonly slot: HTMLDivElement;
  /** The tappable control, which is what carries the wander. */
  readonly button: HTMLButtonElement;
}

export interface TankView {
  /** Render the whole collection: counts, furniture, fish and the empty state. */
  show(entries: AquariumEntry[], order?: OrderKey): void;
  /** Move the fish on screen into an arrangement, swimming as they go. */
  arrange(order: OrderKey): void;
  /** Register the handler that remembers the arrangement the player chose. */
  onOrder(handler: (order: OrderKey) => void): void;
  /** Register the handler for the "play today" control. */
  onPlayToday(handler: () => void): void;
}

/** Wire up the tank element and return its controls. */
export function initTank(root: HTMLElement): TankView {
  const art = document.createElement("pre");
  art.className = "tank-art";
  art.textContent = TANK_ART;

  const counts = document.createElement("div");
  counts.className = "tank-counts";

  // Counts per tier, one line per mode the player has fish in.
  const tiers = document.createElement("div");
  tiers.className = "tank-tiers";

  // The arrangement controls sit under the counts: tapping one re-parks the fish.
  const orderRow = document.createElement("div");
  orderRow.className = "tank-order";
  const orderBtns = new Map<OrderKey, HTMLButtonElement>();
  for (const key of ORDER_KEYS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tank-order-btn";
    btn.dataset.order = key;
    btn.textContent = ORDER_LABEL[key];
    btn.setAttribute("aria-label", ORDER_ARIA[key]);
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => chooseOrder(key));
    orderBtns.set(key, btn);
    orderRow.appendChild(btn);
  }

  // The glass itself. Furniture and fish are placed inside it by percentage,
  // so the whole scene survives a resize from desktop to phone.
  const water = document.createElement("div");
  water.className = "tank-water";

  const surface = document.createElement("span");
  surface.className = "tank-surface";
  surface.textContent = SURFACE;

  const gravel = document.createElement("span");
  gravel.className = "tank-gravel";
  gravel.textContent = GRAVEL;

  const empty = document.createElement("p");
  empty.className = "tank-empty";
  empty.textContent = "The tank is empty. Play today's puzzle to earn your first fish.";

  const provenance = document.createElement("div");
  provenance.className = "tank-provenance";

  const link = document.createElement("a");
  link.className = "tank-link";
  link.textContent = "open that puzzle";
  link.hidden = true;

  const playBtn = document.createElement("button");
  playBtn.type = "button";
  playBtn.className = "tank-play";
  playBtn.textContent = "Play today";

  root.append(art, counts, tiers, orderRow, water, empty, provenance, link, playBtn);

  let playHandler: (() => void) | null = null;
  playBtn.addEventListener("click", () => {
    if (playHandler) playHandler();
  });

  /** The arrangement the fish on screen are currently in. */
  let currentOrder: OrderKey = DEFAULT_ORDER;
  let orderHandler: ((order: OrderKey) => void) | null = null;
  /** The fish on screen, in the order they were earned. */
  let fish: Item[] = [];

  /** One fish: a seat holding a tappable button drawing the species glyph. */
  function fishItem(entry: AquariumEntry): Item {
    const species = speciesFor(entry.mode, entry.tier);

    const slot = document.createElement("div");
    slot.className = "tank-fish-slot";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tank-fish";
    btn.dataset.mode = entry.mode;
    btn.dataset.date = entry.date;
    btn.dataset.tier = String(entry.tier);
    btn.title = `${species.name} · ${MODE_LABEL[entry.mode]}`;
    btn.addEventListener("click", () => showProvenance(entry));

    // The glyph lives in its own body so the tail beat and the facing never
    // fight the wander (on the button) or the seat change (on the slot).
    const body = document.createElement("span");
    body.className = "tank-fish-body";
    body.textContent = species.glyph;
    btn.appendChild(body);
    slot.appendChild(btn);

    const drift = driftFor(entry.mode, entry.date);
    drift.path.forEach(([dx, dy], i) => {
      btn.style.setProperty(`--p${i + 1}x`, `${dx}px`);
      btn.style.setProperty(`--p${i + 1}y`, `${dy}px`);
    });
    btn.style.setProperty("--wander", `${drift.wanderMs}ms`);
    btn.style.setProperty("--wander-delay", `${drift.delayMs}ms`);
    body.style.setProperty("--swim-face", String(drift.face));
    body.style.setProperty("--swim-tilt", `${drift.tilt}deg`);
    body.style.setProperty("--beat", `${drift.beatMs}ms`);
    body.style.setProperty("--beat-delay", `${drift.delayMs}ms`);

    return { entry, slot, button: btn };
  }

  /** Name the puzzle a fish came from: mode, number, date, time and par result. */
  function showProvenance(entry: AquariumEntry): void {
    const number = numberFor(entry.mode, entry.date);
    const head = `${MODE_LABEL[entry.mode]} #${number} · ${entry.date}`;
    if (entry.timeMs === null) {
      // A board solved before solve times existed: no time claim, no par claim.
      provenance.textContent = `${head} · no recorded time · ${speciesFor(entry.mode, entry.tier).name}`;
    } else {
      provenance.textContent =
        `${head} · ${formatTime(entry.timeMs)} · ${describePar(parResult(entry.timeMs, entry.parMs))}` +
        ` · ${speciesFor(entry.mode, entry.tier).name}`;
    }
    link.href = hashFor(entry.mode, entry.date);
    link.hidden = false;
  }

  /** The fish in the arrangement now in force, loose fish in the order earned. */
  function arranged(): Item[] {
    if (currentOrder === DEFAULT_ORDER) return fish;
    const byItem = new Map(fish.map((item) => [item.entry, item]));
    const entries = orderFor(fish.map((item) => item.entry), currentOrder);
    return entries.map((entry) => byItem.get(entry)!);
  }

  /**
   * Put every fish in its seat, and put the seats in reading order.
   *
   * Loose fish sit at their own spot in the open water, which CSS drives from
   * `--fx`/`--fy`; ranked fish get an explicit seat. The DOM is reordered to
   * match the arrangement, so Tab and a screen reader follow the same order the
   * eyes do - which is also why the travel is done with FLIP rather than a
   * position transition: a re-inserted element does not animate from where it
   * was, so each fish is measured, moved, and thrown back to its old seat with
   * a transform that is released on the next frame.
   *
   * @param swim ask for the travel to be animated rather than instant.
   */
  function layout(swim: boolean): void {
    const ranked = currentOrder !== DEFAULT_ORDER;
    const ordered = arranged();
    const animate = swim && !prefersReducedMotion();
    const before = animate ? ordered.map((item) => item.slot.getBoundingClientRect()) : null;

    if (ranked) {
      const cols = rankCols(ordered.length);
      const seats = seatsFor(ordered.length, cols);
      water.classList.add("tank-ranked");
      water.style.setProperty("--rank-rows", String(Math.ceil(ordered.length / cols)));
      ordered.forEach((item, i) => {
        item.slot.style.left = `${seats[i].x}%`;
        item.slot.style.top = `${seats[i].y}%`;
      });
    } else {
      water.classList.remove("tank-ranked");
      water.style.removeProperty("--rank-rows");
      for (const item of fish) {
        item.slot.style.removeProperty("left");
        item.slot.style.removeProperty("top");
      }
    }
    for (const item of ordered) water.appendChild(item.slot);
    if (!before) return;

    ordered.forEach((item, i) => {
      const dx = before[i].left - item.slot.getBoundingClientRect().left;
      const dy = before[i].top - item.slot.getBoundingClientRect().top;
      item.slot.style.removeProperty("--rank-delay");
      if (dx === 0 && dy === 0) return;
      // Parked at the old seat with no transition; the release is the swim.
      item.slot.style.transition = "none";
      item.slot.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      // Fish file into place one after another rather than all at once.
      item.slot.style.setProperty("--rank-delay", `${i * RANK_STAGGER}ms`);
      requestAnimationFrame(() => {
        item.slot.style.removeProperty("transition");
        item.slot.style.removeProperty("transform");
      });
    });
  }

  /** How many ranked fish fit across the glass, widest glyph plus tap padding. */
  function rankCols(count: number): number {
    const width = water.clientWidth;
    // A browser that reports no geometry (a headless test) gets the phone layout.
    const fit = width > 0 ? Math.floor(width / FISH_WIDTH) : 3;
    return Math.max(1, Math.min(fit, count));
  }

  /** Put the furniture in the glass: weed, coral, castle, chest, anchor, shells, rocks, bubbles. */
  function furnish(fishCount: number): void {
    for (const [i, decor] of decorFor(fishCount).entries()) {
      const el = document.createElement("span");
      el.className = "tank-decor";
      el.dataset.kind = decor.kind;
      el.textContent = decor.glyph;
      el.style.left = `${decor.x}%`;
      el.style.top = `${decor.y}%`;
      if (decor.kind === "bubble") {
        // Bubbles rise at their own pace, and stagger their starts, so the
        // tank never sends up a pair of identical streams.
        el.style.animationDuration = `${6000 + (i % 3) * 1500}ms`;
        el.style.animationDelay = `${i * 900}ms`;
      }
      water.appendChild(el);
    }
  }

  /** One mode's tier counts, rarest first, naming each species earned. */
  function tierLine(mode: "classic" | "deep", entries: AquariumEntry[]): void {
    const byTier = new Map<number, number>();
    for (const entry of entries) byTier.set(entry.tier, (byTier.get(entry.tier) ?? 0) + 1);
    const ordered = [...byTier.keys()].sort((a, b) => b - a);
    const line = document.createElement("div");
    line.className = "tank-tier-line";
    line.dataset.mode = mode;
    line.textContent = `${MODE_LABEL[mode]} · ${ordered
      .map((tier) => `${speciesFor(mode, tier).name} × ${byTier.get(tier)}`)
      .join(" · ")}`;
    tiers.appendChild(line);
  }

  /** Choose an arrangement: remember it, then send the fish to it. */
  function chooseOrder(key: OrderKey): void {
    currentOrder = key;
    markOrderControls();
    if (orderHandler) orderHandler(key);
    layout(true);
  }

  /** Show which arrangement control the player is in. */
  function markOrderControls(): void {
    for (const [key, btn] of orderBtns) {
      const active = key === currentOrder;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("tank-order-active", active);
    }
  }

  const view: TankView = {
    show(entries: AquariumEntry[], order?: OrderKey) {
      tiers.replaceChildren();
      water.replaceChildren();
      fish = [];
      provenance.textContent = "";
      link.hidden = true;
      if (order !== undefined && isOrderKey(order)) currentOrder = order;

      const classic = entries.filter((entry) => entry.mode === "classic");
      const deep = entries.filter((entry) => entry.mode === "deep");
      counts.textContent = entries.length === 0
        ? "0 fish"
        : `Classic ${classic.length} · Deep ${deep.length} · ${entries.length} total`;
      if (classic.length > 0) tierLine("classic", classic);
      if (deep.length > 0) tierLine("deep", deep);

      furnish(entries.length);
      water.appendChild(surface);
      water.appendChild(gravel);

      // Fish are built in the order they were earned, so their spots and their
      // ranked seats both come from a stable order and `free swim` can always
      // bring them back to how they came in.
      fish = entries.map((entry) => fishItem(entry));
      const spots = floatFor(entries);
      fish.forEach((item, i) => {
        item.slot.style.setProperty("--fx", `${spots[i].x}%`);
        item.slot.style.setProperty("--fy", `${spots[i].y}%`);
        // Fish appear one after another rather than all blinking in at once.
        item.slot.style.setProperty("--spawn-delay", `${i * 90}ms`);
      });

      // A fresh tank is drawn in its arrangement rather than swum into it.
      layout(false);

      // The empty tank keeps the prompt; a populated one hides it.
      empty.hidden = entries.length !== 0;
      markOrderControls();
    },
    arrange(order: OrderKey) {
      chooseOrder(order);
    },
    onOrder(handler: (order: OrderKey) => void) {
      orderHandler = handler;
    },
    onPlayToday(handler: () => void) {
      playHandler = handler;
    },
  };

  return view;
}
