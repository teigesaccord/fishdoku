import { describe, expect, it } from "vitest";
import { PAR_MS, parFor, parResult, describePar, tierFor, COMMON_TIER, RAREST_TIER } from "./par";
import { WEEKDAY_SIZE, DEEP_SIZE, sizeFor } from "./daily";
import {
  LAUNCH_DATE,
  DEEP_LAUNCH_DATE,
  VERSION_TABLE,
  DEEP_VERSION_TABLE,
  numberFor,
  seedFor,
  versionFor,
} from "./daily";
import { generate } from "./generator";

describe("core/par: the par table", () => {
  it("gives every classic size its table par", () => {
    expect(parFor("classic", "2026-11-16")).toBe(60_000); // Monday 7x7 -> 1:00
    expect(parFor("classic", "2026-11-17")).toBe(90_000); // Tuesday 8x8 -> 1:30
    expect(parFor("classic", "2026-11-18")).toBe(120_000); // Wednesday 9x9 -> 2:00
    expect(parFor("classic", "2026-11-19")).toBe(180_000); // Thursday 10x10 -> 3:00
    expect(parFor("classic", "2026-11-20")).toBe(240_000); // Friday 11x11 -> 4:00
  });

  it("gives every deep water puzzle 6:00", () => {
    for (const date of ["2026-11-23", "2026-12-01", "2026-12-25", "2027-03-14"]) {
      expect(parFor("deep", date)).toBe(360_000);
    }
    expect(PAR_MS.deep[DEEP_SIZE]).toBe(360_000);
  });

  it("does not vary by date: same weekday, same par", () => {
    // Two Fridays, both 11x11, nine days apart.
    expect(sizeFor("classic", "2026-11-20")).toBe(11);
    expect(sizeFor("classic", "2026-11-27")).toBe(11);
    expect(parFor("classic", "2026-11-20")).toBe(parFor("classic", "2026-11-27"));
    // And two Mondays, both 7x7.
    expect(parFor("classic", "2026-11-16")).toBe(parFor("classic", "2026-11-23"));
  });

  it("covers every size the daily mapping can produce", () => {
    // A new grid size without a par entry would throw at render time, so pin
    // that the table is complete for the sizes `WEEKDAY_SIZE` can return.
    for (const size of WEEKDAY_SIZE) {
      expect(PAR_MS.classic[size], `classic par for ${size}x${size}`).toBeGreaterThan(0);
    }
    expect(PAR_MS.deep[DEEP_SIZE]).toBeGreaterThan(0);
  });

  it("rejects an invalid date rather than inventing a par", () => {
    expect(() => parFor("classic", "nonsense")).toThrow(/invalid date/);
    expect(() => parFor("deep", "2026-02-30")).toThrow(/invalid date/);
  });
});

describe("core/par: the par result", () => {
  it("reports an under-par solve by the seconds saved", () => {
    const result = parResult(42_000, 60_000); // 0:42 against a 1:00 par
    expect(result?.underPar).toBe(true);
    expect(result?.seconds).toBe(18);
    expect(describePar(result)).toBe("18s under par");
  });

  it("reports an over-par solve by the seconds lost", () => {
    const result = parResult(80_000, 60_000); // 1:20 against a 1:00 par
    expect(result?.underPar).toBe(false);
    expect(result?.seconds).toBe(20);
    expect(describePar(result)).toBe("20s over par");
  });

  it("claims nothing for an untimed solve", () => {
    expect(parResult(null, 60_000)).toBeNull();
    expect(describePar(null)).toBe("");
  });

  it("calls a solve that lands exactly on par neither under nor over", () => {
    const result = parResult(120_000, 120_000);
    expect(result?.underPar).toBe(false);
    expect(result?.onPar).toBe(true);
    expect(result?.seconds).toBe(0);
    expect(describePar(result)).toBe("on par");
  });
});

describe("core/par: the rarity tier", () => {
  it("puts each band in its tier", () => {
    // Against a 7x7's 1:00 par.
    expect(tierFor(10_000, 60_000)).toBe(4); // well under half par
    expect(tierFor(40_000, 60_000)).toBe(3); // between half and three quarters
    expect(tierFor(55_000, 60_000)).toBe(2); // between three quarters and par
    expect(tierFor(70_000, 60_000)).toBe(COMMON_TIER); // over par
  });

  it("keeps the boundaries inclusive at half, three quarters and par", () => {
    expect(tierFor(30_000, 60_000)).toBe(4); // exactly half par
    expect(tierFor(30_001, 60_000)).toBe(3); // a ms over half par
    expect(tierFor(45_000, 60_000)).toBe(3); // exactly three quarters
    expect(tierFor(45_001, 60_000)).toBe(2); // a ms over three quarters
    expect(tierFor(60_000, 60_000)).toBe(2); // exactly par
    expect(tierFor(60_001, 60_000)).toBe(COMMON_TIER); // a ms over par
    // A size where three quarters of par is not a round second.
    expect(tierFor(67_500, 90_000)).toBe(3);
    expect(tierFor(67_501, 90_000)).toBe(2);
  });

  it("follows the ratio to par, not the seconds saved", () => {
    // Same ratio at two very different sizes lands in the same tier.
    expect(tierFor(30_000, parFor("classic", "2026-11-16"))).toBe(4); // 7x7 in 0:30
    expect(tierFor(120_000, parFor("classic", "2026-11-20"))).toBe(4); // 11x11 in 2:00
    expect(tierFor(50_000, parFor("classic", "2026-11-16"))).toBe(2); // 7x7 in 0:50
    expect(tierFor(200_000, parFor("classic", "2026-11-20"))).toBe(2); // 11x11 in 3:20
    // And a solve that saved far more absolute seconds is still the common tier.
    expect(tierFor(250_000, parFor("classic", "2026-11-20"))).toBe(COMMON_TIER);
  });

  it("gives a slow solve the common tier", () => {
    expect(tierFor(360_001, parFor("deep", "2026-11-23"))).toBe(COMMON_TIER);
    expect(tierFor(3_600_000, parFor("deep", "2026-11-23"))).toBe(COMMON_TIER);
  });

  it("awards no tier to an untimed solve", () => {
    expect(tierFor(null, 60_000)).toBeNull();
    expect(tierFor(null, parFor("deep", "2026-12-25"))).toBeNull();
  });

  it("runs from the common tier to the rarest", () => {
    expect(COMMON_TIER).toBe(1);
    expect(RAREST_TIER).toBe(4);
    expect(tierFor(1_000, 60_000)).toBe(RAREST_TIER);
  });
});

describe("core/par: par is scoring only", () => {
  // Par must never reach a seed, a size, a puzzle number or a launch date, so
  // retuning the table cannot change a puzzle any player has already seen.

  it("leaves the frozen daily constants untouched", () => {
    expect(LAUNCH_DATE).toBe("2026-11-16");
    expect(DEEP_LAUNCH_DATE).toBe("2026-11-23");
    expect(VERSION_TABLE).toEqual([{ from: LAUNCH_DATE, version: "v1" }]);
    expect(DEEP_VERSION_TABLE).toEqual([{ from: DEEP_LAUNCH_DATE, version: "deep-v1" }]);
  });

  it("keeps every date's seed, size and number independent of the par table", () => {
    const CLASSIC: ReadonlyArray<readonly [string, number, number, string]> = [
      ["2026-11-16", 7, 1, "fishdoku:v1:2026-11-16"],
      ["2026-11-20", 11, 5, "fishdoku:v1:2026-11-20"],
      ["2026-11-22", 8, 7, "fishdoku:v1:2026-11-22"],
      ["2026-12-25", 11, 40, "fishdoku:v1:2026-12-25"],
      ["2027-03-14", 8, 119, "fishdoku:v1:2027-03-14"],
    ];
    for (const [date, size, number, seed] of CLASSIC) {
      expect(sizeFor("classic", date), `size for ${date}`).toBe(size);
      expect(numberFor("classic", date), `number for ${date}`).toBe(number);
      expect(seedFor("classic", date), `seed for ${date}`).toBe(seed);
      // No par value from the table leaks into a seed.
      for (const parMs of Object.values(PAR_MS.classic)) {
        expect(seed).not.toContain(String(parMs));
      }
    }
    for (const date of ["2026-11-23", "2026-12-25"]) {
      expect(sizeFor("deep", date)).toBe(DEEP_SIZE);
      expect(seedFor("deep", date)).toBe(`fishdoku:deep-v1:${date}`);
      expect(seedFor("deep", date)).not.toContain(String(PAR_MS.deep[DEEP_SIZE]));
    }
  });

  it("generates the same pond layout for a date, par table aside", () => {
    // Layouts captured from the shipped generator before par existed. If par
    // had become an input to generation, these would move.
    const PINNED: ReadonlyArray<readonly [string, string]> = [
      ["2026-11-16", "2200000200011120203112223311422333344465554466555"],
      ["2026-11-22", "3311100033111020333111203311142233334442353333327533633675336666"],
    ];
    for (const [date, expected] of PINNED) {
      const puzzle = generate(versionFor("classic", date), seedFor("classic", date), sizeFor("classic", date));
      const layout = puzzle.ponds.map((p) => p.toString(36)).join("");
      expect(layout, `v1 layout for ${date}`).toBe(expected);
      // And par for that date is derived from its size, never the reverse.
      expect(parFor("classic", date)).toBe(PAR_MS.classic[sizeFor("classic", date)]);
    }
  });
});
