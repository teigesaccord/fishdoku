import { describe, it, expect, beforeEach } from "vitest";
import { CellState } from "./core/puzzle";
import {
  STORAGE_PREFIX,
  DEEP_STORAGE_PREFIX,
  AQUARIUM_KEY,
  TANK_ORDER_KEY,
  readTankOrder,
  writeTankOrder,
  storageKey,
  readBoard,
  writeBoard,
  readAquarium,
  writeAquarium,
  addFish,
  __clearMemoryForTests,
} from "./storage";
import { DEFAULT_ORDER } from "./core/order";
import type { OrderKey } from "./core/order";

const ISO = "2026-11-16";

/** Build a row-major grid of N*N cells with the given flat index set to FISH. */
function board(size: number, fishAt: number[]): CellState[] {
  const cells = Array.from({ length: size * size }, () => CellState.EMPTY);
  for (const i of fishAt) cells[i] = CellState.FISH;
  return cells;
}

beforeEach(() => {
  window.localStorage.clear();
  __clearMemoryForTests();
});

describe("storage: key and round-trip", () => {
  it("uses the documented storage key namespace", () => {
    expect(STORAGE_PREFIX).toBe("fishdoku:v1:board:");
    expect(storageKey(ISO)).toBe("fishdoku:v1:board:2026-11-16");
  });

  it("writes and reads a board back with its digit string and solved flag", () => {
    const cells = board(7, [0, 8, 48]); // fish on three cells
    writeBoard(ISO, { size: 7, cells, solved: true });

    const stored = readBoard(ISO);
    expect(stored).not.toBeNull();
    expect(stored!.cells).toBe(
      "2000000" + // row 0, fish at index 0
        "0200000" + // row 1, fish at index 8
        "0000000" + // rows 2-5 all empty
        "0000000" +
        "0000000" +
        "0000000" +
        "0000002", // row 6, fish at index 48
    );
    expect(stored!.solved).toBe(true);
  });

  it("round-trips timing fields and defaults them for older boards", () => {
    writeBoard(ISO, { size: 7, cells: board(7, []), solved: true, elapsedMs: 61_234, solvedMs: 61_234 });
    expect(readBoard(ISO)).toMatchObject({ elapsedMs: 61_234, solvedMs: 61_234 });

    // A board saved before the timer existed has neither field.
    window.localStorage.setItem(storageKey(ISO), JSON.stringify({ cells: "0".repeat(49), solved: false }));
    expect(readBoard(ISO)).toMatchObject({ elapsedMs: 0, solvedMs: null });
  });

  it("reads a board saved before Mlee Mode with forfeit and assist off", () => {
    window.localStorage.setItem(
      storageKey(ISO),
      JSON.stringify({ cells: "0".repeat(49), solved: true, elapsedMs: 5_000, solvedMs: 5_000 }),
    );
    expect(readBoard(ISO)).toMatchObject({ forfeit: false, assist: false });
    // A value that is not a boolean is treated as missing.
    window.localStorage.setItem(
      storageKey(ISO),
      JSON.stringify({ cells: "0".repeat(49), solved: false, forfeit: "yes", assist: 1 }),
    );
    expect(readBoard(ISO)).toMatchObject({ forfeit: false, assist: false });
  });

  it("round-trips the Mlee fields in both modes", () => {
    writeBoard(ISO, { size: 7, cells: board(7, []), solved: false, forfeit: true, assist: true });
    expect(readBoard(ISO)).toMatchObject({ forfeit: true, assist: true });
    writeBoard(ISO, { size: 7, cells: board(7, []), solved: true, forfeit: true, assist: false });
    expect(readBoard(ISO)).toMatchObject({ forfeit: true, assist: false });
    writeBoard(ISO, { size: 8, cells: new Array(128).fill(CellState.EMPTY), solved: false, forfeit: false, assist: true }, "deep");
    expect(readBoard(ISO, "deep")).toMatchObject({ forfeit: false, assist: true });
  });

  it("returns null for a date with no stored board", () => {
    expect(readBoard("2026-11-17")).toBeNull();
  });

  it("rejects and ignores corrupt payloads instead of throwing", () => {
    window.localStorage.setItem(storageKey(ISO), "{not valid json");
    expect(readBoard(ISO)).toBeNull();

    // Well-formed JSON but wrong shape (missing solved / bad cell type).
    window.localStorage.setItem(storageKey(ISO), JSON.stringify({ cells: [9] }));
    expect(readBoard(ISO)).toBeNull();
  });
});

describe("storage: in-memory fallback", () => {
  it("falls back to an in-memory map when localStorage throws", () => {
    __clearMemoryForTests();
    const ls = window.localStorage;
    const origGet = ls.getItem.bind(ls);
    const origSet = ls.setItem.bind(ls);
    ls.getItem = () => {
      throw new Error("blocked");
    };
    ls.setItem = () => {
      throw new Error("blocked");
    };

    try {
      writeBoard(ISO, { size: 7, cells: board(7, []), solved: false });
      const stored = readBoard(ISO);
      // A value only survives here because the in-memory fallback caught the throws.
      expect(stored).not.toBeNull();
      expect(stored!.cells).toBe(
        "0000000" + // row 0
          "0000000" + // row 1
          "0000000" + // row 2
          "0000000" + // row 3
          "0000000" + // row 4
          "0000000" + // row 5
          "0000000", // row 6 (all empty, size 7 -> 49 chars)
      );
      expect(stored!.solved).toBe(false);
    } finally {
      ls.getItem = origGet;
      ls.setItem = origSet;
    }
  });
});

describe("storage: Deep Water namespace", () => {
  const DATE = "2026-12-04";

  it("uses its own key namespace", () => {
    expect(DEEP_STORAGE_PREFIX).toBe("fishdoku:v1:deep:");
    expect(storageKey(DATE, "deep")).toBe("fishdoku:v1:deep:2026-12-04");
    expect(storageKey(DATE, "classic")).toBe(storageKey(DATE));
  });

  it("round-trips a 2 x 8 x 8 tank", () => {
    const cells = Array.from({ length: 2 * 64 }, () => CellState.EMPTY);
    cells[0] = CellState.FISH;
    cells[127] = CellState.RULED_OUT;
    writeBoard(DATE, { size: 8, cells, solved: false, elapsedMs: 5_000, solvedMs: null }, "deep");
    const stored = readBoard(DATE, "deep");
    expect(stored!.cells.length).toBe(128);
    expect(stored!.cells[0]).toBe("2");
    expect(stored!.cells[127]).toBe("1");
    expect(stored!.elapsedMs).toBe(5_000);
  });

  it("keeps Classic and Deep boards for the same date apart", () => {
    writeBoard(DATE, { size: 8, cells: board(8, [0]), solved: true, solvedMs: 1_000 });
    expect(readBoard(DATE, "deep")).toBeNull();

    const deep = Array.from({ length: 128 }, () => CellState.RULED_OUT);
    writeBoard(DATE, { size: 8, cells: deep, solved: false }, "deep");
    expect(readBoard(DATE)!.solved).toBe(true);
    expect(readBoard(DATE)!.cells).toBe("2" + "0".repeat(63));
    expect(readBoard(DATE, "deep")!.cells).toBe("1".repeat(128));
  });
});

describe("storage: the aquarium key", () => {
  /** A fish earned by a Classic solve, 42s against a 1:00 par. */
  const classicFish = { mode: "classic" as const, date: ISO, tier: 4, timeMs: 42_000, parMs: 60_000 };
  /** A fish earned by a Deep solve of the same date, over a 6:00 par. */
  const deepFish = { mode: "deep" as const, date: ISO, tier: 1, timeMs: 400_000, parMs: 360_000 };

  it("uses the documented aquarium key", () => {
    expect(AQUARIUM_KEY).toBe("fishdoku:v1:aquarium");
    expect(readAquarium()).toEqual([]);
  });

  it("writes the whole collection in one go", () => {
    writeAquarium([classicFish, deepFish]);
    expect(readAquarium()).toEqual([classicFish, deepFish]);
    // Writing an empty collection clears the tank.
    writeAquarium([]);
    expect(readAquarium()).toEqual([]);
  });

  it("restores the collection after a simulated reload", () => {
    addFish(classicFish);
    // A reload keeps localStorage but drops the in-memory fallback.
    __clearMemoryForTests();
    expect(readAquarium()).toEqual([classicFish]);
  });

  it("keeps Classic and Deep fish for the same date side by side", () => {
    addFish(classicFish);
    addFish(deepFish);
    const entries = readAquarium();
    expect(entries.length).toBe(2);
    expect(entries.map((e) => e.mode).sort()).toEqual(["classic", "deep"]);
    expect(window.localStorage.getItem(AQUARIUM_KEY)).not.toBeNull();
  });

  it("still reads back what was written in the same visit when storage is blocked", () => {
    __clearMemoryForTests();
    const ls = window.localStorage;
    const origGet = ls.getItem.bind(ls);
    const origSet = ls.setItem.bind(ls);
    ls.getItem = () => {
      throw new Error("blocked");
    };
    ls.setItem = () => {
      throw new Error("blocked");
    };

    try {
      addFish(classicFish);
      addFish(deepFish);
      const entries = readAquarium();
      expect(entries.length).toBe(2);
      expect(entries[0]).toEqual(classicFish);
      // And the game stays playable: the board path works the same way.
      writeBoard(ISO, { size: 7, cells: board(7, [0]), solved: false });
      expect(readBoard(ISO)!.cells).toBe("2" + "0".repeat(48));
    } finally {
      ls.getItem = origGet;
      ls.setItem = origSet;
    }
  });

  it("drops corrupt entries instead of throwing", () => {
    window.localStorage.setItem(AQUARIUM_KEY, "{not valid json");
    expect(readAquarium()).toEqual([]);

    // Well-formed JSON, but the entries are nonsense or from an unknown mode.
    window.localStorage.setItem(
      AQUARIUM_KEY,
      JSON.stringify([
        classicFish,
        { mode: "classic", date: "not-a-date", tier: 2, timeMs: 1, parMs: 60_000 },
        { mode: "other", date: ISO, tier: 2, timeMs: 1, parMs: 60_000 },
        { mode: "classic", date: "2026-11-18", tier: 9, timeMs: 1, parMs: 60_000 },
        { mode: "classic", date: "2026-11-19", tier: 2, timeMs: "soon", parMs: 60_000 },
      ]),
    );
    expect(readAquarium()).toEqual([classicFish]);
  });

  it("keeps an untimed fish with a null time", () => {
    const untimed = { mode: "classic" as const, date: ISO, tier: 1, timeMs: null, parMs: 60_000 };
    addFish(untimed);
    expect(readAquarium()).toEqual([untimed]);
  });
});

describe("storage: adding fish is idempotent", () => {
  const fish = { mode: "classic" as const, date: ISO, tier: 4, timeMs: 42_000, parMs: 60_000 };

  it("leaves one entry when the same mode and date are added twice", () => {
    addFish(fish);
    const again = addFish({ ...fish, tier: 2, timeMs: 55_000 });
    expect(again.length).toBe(1);
    // The first solve's tier and time are kept: a replay never upgrades a fish.
    expect(readAquarium()).toEqual([fish]);
  });

  it("leaves two entries for the same date in both modes", () => {
    addFish(fish);
    addFish({ ...fish, mode: "deep", parMs: 360_000 });
    expect(readAquarium().length).toBe(2);
    addFish({ ...fish, mode: "deep", parMs: 360_000 });
    expect(readAquarium().length).toBe(2);
  });

  it("adds a fish per distinct date", () => {
    for (const date of ["2026-11-16", "2026-11-17", "2026-11-18"]) {
      addFish({ ...fish, date });
    }
    expect(readAquarium().length).toBe(3);
  });
});

describe("storage: the aquarium and the boards stay separate", () => {
  const DATE = "2026-12-04";
  const fish = { mode: "classic" as const, date: ISO, tier: 4, timeMs: 42_000, parMs: 60_000 };

  it("keeps the fish when the board that earned it is cleared", () => {
    writeBoard(ISO, { size: 7, cells: board(7, [0, 8, 48]), solved: true, solvedMs: 42_000 });
    addFish(fish);
    // A clear writes an empty, unsolved board for the same date.
    writeBoard(ISO, { size: 7, cells: board(7, []), solved: false, solvedMs: 42_000 });
    expect(readBoard(ISO)!.solved).toBe(false);
    expect(readAquarium()).toEqual([fish]);
  });

  it("keeps the boards when the aquarium is removed", () => {
    writeBoard(ISO, { size: 7, cells: board(7, [0]), solved: true, solvedMs: 42_000 });
    writeBoard(DATE, { size: 8, cells: Array.from({ length: 128 }, () => CellState.EMPTY), solved: false }, "deep");
    addFish(fish);

    window.localStorage.removeItem(AQUARIUM_KEY);
    expect(readAquarium()).toEqual([]);
    expect(readBoard(ISO)!.solved).toBe(true);
    expect(readBoard(DATE, "deep")).not.toBeNull();
  });

  it("writes the aquarium without touching any board key", () => {
    writeBoard(ISO, { size: 7, cells: board(7, [0]), solved: true, solvedMs: 42_000 });
    const before = window.localStorage.getItem(storageKey(ISO));
    addFish(fish);
    expect(window.localStorage.getItem(storageKey(ISO))).toBe(before);
    expect(window.localStorage.getItem(AQUARIUM_KEY)).not.toBeNull();
  });
});

describe("storage: the arrangement the tank was left in", () => {
  const fish = { mode: "classic" as const, date: ISO, tier: 4, timeMs: 42_000, parMs: 60_000 };

  it("uses the documented order key and starts loose", () => {
    expect(TANK_ORDER_KEY).toBe("fishdoku:v1:tank-order");
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
  });

  it("remembers the arrangement the player chose", () => {
    writeTankOrder("rarity");
    expect(readTankOrder()).toBe("rarity");
    writeTankOrder("date");
    expect(readTankOrder()).toBe("date");
    writeTankOrder("free");
    expect(readTankOrder()).toBe("free");
  });

  it("restores the arrangement after a simulated reload", () => {
    writeTankOrder("date");
    __clearMemoryForTests();
    expect(readTankOrder()).toBe("date");
  });

  it("falls back to loose for a missing, unknown or corrupt value", () => {
    window.localStorage.setItem(TANK_ORDER_KEY, "upside-down");
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
    // The retired solve-time arrangement opens loose rather than breaking.
    window.localStorage.setItem(TANK_ORDER_KEY, "time");
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
    window.localStorage.setItem(TANK_ORDER_KEY, "{not valid json");
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
    window.localStorage.removeItem(TANK_ORDER_KEY);
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
  });

  it("refuses to store an arrangement it does not know", () => {
    writeTankOrder("rarity");
    writeTankOrder("nonsense" as OrderKey);
    expect(readTankOrder()).toBe("rarity");
  });

  it("still reads back the arrangement in the same visit when storage is blocked", () => {
    __clearMemoryForTests();
    const ls = window.localStorage;
    const origGet = ls.getItem.bind(ls);
    const origSet = ls.setItem.bind(ls);
    ls.getItem = () => {
      throw new Error("blocked");
    };
    ls.setItem = () => {
      throw new Error("blocked");
    };

    try {
      writeTankOrder("date");
      expect(readTankOrder()).toBe("date");
    } finally {
      ls.getItem = origGet;
      ls.setItem = origSet;
    }
  });

  it("arranging the tank leaves the fish and the boards exactly as they were", () => {
    writeBoard(ISO, { size: 7, cells: board(7, [0]), solved: true, solvedMs: 42_000 });
    addFish(fish);
    const boardBefore = window.localStorage.getItem(storageKey(ISO));
    const aquariumBefore = window.localStorage.getItem(AQUARIUM_KEY);

    writeTankOrder("rarity");
    expect(window.localStorage.getItem(storageKey(ISO))).toBe(boardBefore);
    expect(window.localStorage.getItem(AQUARIUM_KEY)).toBe(aquariumBefore);
    expect(readAquarium()).toEqual([fish]);
    expect(readBoard(ISO)!.solved).toBe(true);
  });

  it("clearing the arrangement leaves the aquarium and the boards alone", () => {
    writeBoard(ISO, { size: 7, cells: board(7, [0]), solved: true, solvedMs: 42_000 });
    addFish(fish);
    writeTankOrder("rarity");
    window.localStorage.removeItem(TANK_ORDER_KEY);
    expect(readTankOrder()).toBe(DEFAULT_ORDER);
    expect(readAquarium()).toEqual([fish]);
    expect(readBoard(ISO)!.solved).toBe(true);
  });
});
