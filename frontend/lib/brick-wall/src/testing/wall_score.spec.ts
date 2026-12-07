import { wallFrom } from "../rules/level_picture";
import type { Wall } from "../rules/wall";
import { MADE_UP_LEGEND, MADE_UP_RULES, type MadeUpKind } from "./made_up/wall";
import { wallScore } from "./wall_score";

function wallAt(
  picture: readonly string[],
  lowestRow: number,
): Wall<MadeUpKind> {
  return { ...wallFrom(picture, MADE_UP_LEGEND), lowestRow };
}

describe("wallScore", () => {
  it("returns -1,000,000,000 for a lost round regardless of rounds or bonuses", () => {
    const wall = wallAt(["111111111"], 4);

    expect(
      wallScore(
        { outcome: { result: "lost" }, next: { wall } },
        5,
        MADE_UP_RULES,
        100,
        25,
      ),
    ).toBe(-1_000_000_000);
  });

  it("scores a cleared level highest, less 1,000 per round, ignoring bonuses, and orders cleared > standing > lost", () => {
    const wall = wallAt(["1........"], 4);
    const cleared3 = wallScore(
      { outcome: { result: "cleared" }, next: { wall } },
      3,
      MADE_UP_RULES,
    );
    const cleared6 = wallScore(
      { outcome: { result: "cleared" }, next: { wall } },
      6,
      MADE_UP_RULES,
      99,
    );
    const standing = wallScore(
      { outcome: { result: "on" }, next: { wall } },
      1,
      MADE_UP_RULES,
    );
    const lost = wallScore(
      { outcome: { result: "lost" }, next: { wall } },
      1,
      MADE_UP_RULES,
    );

    expect([cleared3, cleared6, cleared6 > standing, standing > lost]).toEqual([
      999_997_000,
      999_994_000,
      true,
      true,
    ]);
  });

  it("weighs only needed bricks by (hits + 1.5) * (1 + 14 / row^2), skipping empty cells and unneeded kinds", () => {
    // Row 4: 1-hit clay = 2.5 * (1 + 14/16) = 4.6875; unneeded moss 'm' skipped.
    // Row 3: 3-hit clay = 4.5 * (1 + 14/9) = 11.5.
    const wall = wallAt(["1m.......", "3........"], 3);

    expect(
      wallScore(
        { outcome: { result: "on" }, next: { wall } },
        1,
        MADE_UP_RULES,
      ),
    ).toBe(-16.1875);
  });

  it("applies 60 near-danger cost in row 2 and 500 danger cost in row 1 without stacking or penalizing unneeded kinds", () => {
    // Safe row 3 (3-hit clay = 11.5) with unneeded moss sitting in rows 2 and 1.
    const safeOverUnneeded = wallAt(["3........", "m........", "m........"], 1);
    // Row 2: 1-hit clay = 2.5 * (1 + 14/4) = 11.25; near-danger = 60 -> -71.25.
    const nearDanger = wallAt(["1........"], 2);
    // Row 1: 1-hit clay = 2.5 * 15 = 37.5; danger = 500 -> -537.5.
    const inDanger = wallAt(["1........"], 1);
    // Needed bricks in both row 2 (11.25) and row 1 (37.5): danger applies once -> -(48.75 + 500) = -548.75.
    const bothRows = wallAt(["1........", "1........"], 1);

    expect([
      wallScore(
        { outcome: { result: "on" }, next: { wall: safeOverUnneeded } },
        1,
        MADE_UP_RULES,
      ),
      wallScore(
        { outcome: { result: "on" }, next: { wall: nearDanger } },
        1,
        MADE_UP_RULES,
      ),
      wallScore(
        { outcome: { result: "on" }, next: { wall: inDanger } },
        1,
        MADE_UP_RULES,
      ),
      wallScore(
        { outcome: { result: "on" }, next: { wall: bothRows } },
        1,
        MADE_UP_RULES,
      ),
    ]).toEqual([-11.5, -71.25, -537.5, -548.75]);
  });

  it("adds game-specific bonuses left-to-right when a round leaves the level on", () => {
    // Row 4: 1-hit clay = -4.6875; +12 +25 = +32.3125.
    const wall = wallAt(["1........"], 4);

    expect(
      wallScore(
        { outcome: { result: "on" }, next: { wall } },
        1,
        MADE_UP_RULES,
        12,
        25,
      ),
    ).toBe(32.3125);
  });
});
