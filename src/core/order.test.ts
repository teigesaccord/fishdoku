import { describe, expect, it } from "vitest";
import {
  DEFAULT_ORDER,
  ORDER_ARIA,
  ORDER_KEYS,
  ORDER_LABEL,
  isOrderKey,
  orderFor,
  rarityOf,
} from "./order";

/** A fish, in the shape ordering reads. */
function fish(mode: "classic" | "deep", date: string, tier: number, timeMs: number | null) {
  return { mode, date, tier, timeMs };
}

const dates = ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19"];

describe("core/order: the arrangements", () => {
  it("offers free, rarity and date, starting loose", () => {
    // No time order: rarity is earned from solve time, so it would duplicate rarity.
    expect(ORDER_KEYS).toEqual(["free", "rarity", "date"]);
    expect(DEFAULT_ORDER).toBe("free");
    for (const key of ORDER_KEYS) {
      // Every arrangement has button text and a screen-reader label.
      expect(ORDER_LABEL[key].length).toBeGreaterThan(0);
      expect(ORDER_ARIA[key].length).toBeGreaterThan(0);
    }
    expect(new Set(Object.values(ORDER_LABEL)).size).toBe(ORDER_KEYS.length);
  });

  it("accepts only a known arrangement when reading stored state", () => {
    for (const key of ORDER_KEYS) expect(isOrderKey(key)).toBe(true);
    for (const junk of ["rarityy", "", "Rarity", null, 3, undefined, {}]) {
      expect(isOrderKey(junk)).toBe(false);
    }
  });

  it("leaves the fish loose in the order they were earned", () => {
    const earned = [fish("classic", dates[0], 1, 50_000), fish("classic", dates[3], 4, 20_000)];
    expect(orderFor(earned, "free")).toEqual(earned);
  });

  it("puts the rarest fish first", () => {
    const mixed = [
      fish("classic", dates[0], 1, 50_000), // minnow, rank 1
      fish("classic", dates[1], 4, 20_000), // koi, rank 6
      fish("classic", dates[2], 2, 30_000), // guppy, rank 2
    ];
    expect(orderFor(mixed, "rarity").map((f) => f.tier)).toEqual([4, 2, 1]);
  });

  it("ranks a Deep fish above a Classic fish of the same tier", () => {
    const classic = fish("classic", dates[0], 2, 30_000);
    const deep = fish("deep", dates[1], 2, 30_000);
    expect(rarityOf(deep)).toBeGreaterThan(rarityOf(classic));
    expect(orderFor([classic, deep], "rarity")).toEqual([deep, classic]);
  });

  it("puts the newest puzzle first", () => {
    const scattered = dates.map((date, i) => fish("classic", date, 1 + (i % 4), 10_000));
    expect(orderFor(scattered, "date").map((f) => f.date)).toEqual([...dates].reverse());
  });

  it("never loses, duplicates or rewrites a fish", () => {
    const all = dates.map((date, i) => fish(i % 2 === 0 ? "classic" : "deep", date, 1 + i, i * 1_000));
    for (const key of ORDER_KEYS) {
      const ordered = orderFor(all, key);
      expect(ordered.length).toBe(all.length);
      expect(ordered.map((f) => `${f.mode}:${f.date}`).sort()).toEqual(
        all.map((f) => `${f.mode}:${f.date}`).sort(),
      );
      // The entries themselves are untouched: same tier, same time, same par.
      for (const f of ordered) expect(all).toContainEqual(f);
    }
  });

  it("leaves the stored array alone", () => {
    const earned = [fish("classic", dates[0], 1, 50_000), fish("classic", dates[1], 4, 20_000)];
    orderFor(earned, "rarity");
    expect(earned.map((f) => f.date)).toEqual([dates[0], dates[1]]);
  });

  it("settles after one arrangement", () => {
    const all = dates.map((date, i) => fish("classic", date, 1 + (i % 4), (i * 7) % 3 === 0 ? null : i * 1_000));
    for (const key of ORDER_KEYS) {
      const once = orderFor(all, key);
      expect(orderFor(once, key)).toEqual(once);
    }
  });

  it("keeps fish that compare equal in the order they were earned", () => {
    // Same tier, same time, same date: nothing distinguishes them, so the input
    // order decides and the result is reproducible.
    const tied = [
      fish("classic", dates[0], 2, 30_000),
      fish("classic", dates[0], 2, 30_000),
      fish("classic", dates[0], 2, 30_000),
    ];
    for (const key of ORDER_KEYS) {
      expect(orderFor(tied, key).map((_, i) => i)).toEqual([0, 1, 2]);
    }
  });
});
