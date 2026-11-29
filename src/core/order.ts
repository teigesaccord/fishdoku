/**
 * The order the tank page arranges its fish in.
 *
 * Ordering is a view concern with pure rules: which fish come first, and how
 * ties are broken. It never touches the aquarium itself - sorting cannot add,
 * remove, re-tier or re-date a fish, only rearrange the same set. The chosen
 * order is remembered per player (see `storage.ts`), so the tank opens the way
 * it was left.
 *
 * Pure logic with no DOM access. `Fish` describes only the fields ordering reads,
 * so `core/` stays free of any `storage.ts` import while still accepting a
 * real `AquariumEntry` (which has all four fields).
 */

import type { Mode } from "./daily";
import { speciesFor } from "./species";

/**
 * The available arrangements. `free` is the default: the fish stay in the order
 * they were earned, loose in the tank.
 *
 * There is deliberately no solve-time arrangement: a fish's tier is earned from
 * its solve time against par, so ordering by time would give the same rows as
 * ordering by rarity.
 */
export type OrderKey = "free" | "rarity" | "date";

/** Every arrangement, in the order the tank page offers its buttons. */
export const ORDER_KEYS: readonly OrderKey[] = ["free", "rarity", "date"];

/** The arrangement a tank page starts from when nothing was remembered. */
export const DEFAULT_ORDER: OrderKey = "free";

/** Button text for each arrangement. */
export const ORDER_LABEL: Readonly<Record<OrderKey, string>> = {
  free: "Free swim",
  rarity: "Rarity",
  date: "Date",
};

/** Screen-reader label, naming the direction the fish end up in. */
export const ORDER_ARIA: Readonly<Record<OrderKey, string>> = {
  free: "Free swim: fish in the order they were earned",
  rarity: "Arrange by rarity, rarest first",
  date: "Arrange by date, newest first",
};

/** The fields ordering reads from an aquarium entry. */
interface Fish {
  readonly mode: Mode;
  readonly date: string;
  readonly tier: number;
  readonly timeMs: number | null;
}

/** Whether a value is a usable arrangement key (used when reading stored state). */
export function isOrderKey(value: unknown): value is OrderKey {
  return typeof value === "string" && (ORDER_KEYS as readonly string[]).includes(value);
}

/**
 * How rare a fish is, across all eight species: 1 = the commonest .. 8 = the
 * rarest. Rarity comes from the species table, so a Deep Water fish and a
 * Classic fish at the same tier are ranked apart the way the tank page shows
 * them.
 */
export function rarityOf(fish: Fish): number {
  return speciesFor(fish.mode, fish.tier).rarity;
}

/**
 * Arrange fish by a key. Returns a new array and never mutates the one it is
 * given, so the stored aquarium cannot be reordered behind the app's back.
 *
 * `sort` is stable, so fish that compare equal keep the order they were earned
 * in: the result is fully determined by the input, and arranging twice changes
 * nothing. `free` returns the earned order untouched.
 */
export function orderFor<T extends Fish>(fish: readonly T[], order: OrderKey): T[] {
  const list = [...fish];
  switch (order) {
    case "rarity":
      return list.sort((a, b) => rarityOf(b) - rarityOf(a));
    case "date":
      return list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    default:
      return list;
  }
}
