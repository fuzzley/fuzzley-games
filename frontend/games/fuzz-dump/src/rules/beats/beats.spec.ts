import type { RestRecord, ShakeRecord, Wave } from "../game/records";
import { beatsOf } from "./beats";

const WAVE: Wave = {
  rows: [15],
  cleared: [],
  falls: [],
  score: 100,
  static: 1,
};

const REST: RestRecord = {
  placed: [],
  dropped: 0,
  waves: [WAVE, WAVE],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

const SHAKE: ShakeRecord = {
  falls: [],
  rows: [14, 15],
  cleared: [],
  settle: [],
  score: 100,
  holesBefore: 2,
};

describe("beatsOf()", () => {
  it("gives each wave of a rest's chain its beats", () => {
    expect(beatsOf(REST).waves).toHaveLength(2);
  });

  it("gives the rows a shake fills one wave", () => {
    expect(beatsOf(SHAKE).waves).toHaveLength(1);
  });

  it("gives a shake that fills no row no wave", () => {
    expect(beatsOf({ ...SHAKE, rows: [] }).waves).toEqual([]);
  });
});
