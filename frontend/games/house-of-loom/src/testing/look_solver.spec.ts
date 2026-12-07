import { createHash } from "node:crypto";
import { itemAt } from "@fz/core/records";
import { judgeLook } from "../rules/judge/judge";
import { type Visitor, visitorOf } from "../rules/judge/look_wishes";
import type { LookWish } from "../rules/judge/wishes";
import { CLING_SPOTS } from "../rules/look/look";
import { REQUESTS } from "../rules/visits/requests";
import type { RequestVisit } from "../rules/visits/visit";
import solverFixture from "./fixtures/solver.json";
import {
  fewestChanges,
  laidOut,
  lookNearness,
  oneChangeFrom,
} from "./look_solver";
import { type ShortLook, lookOf } from "./looks";
import { type Wardrobe, tilesAt, wardrobeOf } from "./owned_at";

/** A wardrobe with nothing in it. */
const NOTHING: Wardrobe = wardrobeOf([]);

/** The fuzzball the specs' looks are judged for: plain, as it arrived, with no photo. */
const PLAIN: Visitor = visitorOf({}, lookOf({}));

/** The requests whose searches are quick enough for a spec of every change: a few of each set, those with what they keep among them. */
const QUICK_REQUESTS = [1, 3, 4, 9, 12, 18, 20, 24, 26, 35] as const;

/** Returns a request of the game's, by its number. */
function request(number: number): RequestVisit {
  return itemAt(REQUESTS, number - 1).data;
}

/** Returns the SHA-256 hex digest of serialized looks joined by newlines. */
function digestOf(lines: readonly string[]): string {
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}

/** Looks up a pinned fixture entry by request number. */
function pinnedAt<T>(record: Readonly<Record<string, T>>, number: number): T {
  const value = record[String(number)];
  if (value === undefined) {
    throw new RangeError(`No pinned solver fixture for #${String(number)}.`);
  }
  return value;
}

/** Returns a request's wish, as a request makes it, of no words. */
function wished(wish: LookWish): {
  readonly words: string;
  readonly wish: LookWish;
} {
  return { words: "", wish };
}

/** Returns how near a look written short is to granting a wish, for a visitor, the plain fuzzball's where none is handed. */
function nearness(
  wish: LookWish,
  short: ShortLook,
  visitor: Visitor = PLAIN,
): number {
  return lookNearness(wished(wish), lookOf(short), visitor);
}

describe("laidOut", () => {
  it.each(REQUESTS)(
    "lays out request $number's arrival in its pinned canonical key order",
    ({ number, data }) => {
      expect(JSON.stringify(laidOut(data.arrives))).toBe(
        pinnedAt(solverFixture.arrives, number),
      );
    },
  );

  it("lays out a pattern's second dye after the backdrop, then the things in their slots' order", () => {
    const look = lookOf({
      seat: "cushion",
      hat: "beanie",
      pattern: "spots",
      second: "gold",
    });

    expect(Object.keys(laidOut(look))).toEqual([
      "cut",
      "dye",
      "pattern",
      "charge",
      "clingers",
      "backdrop",
      "second",
      "hat",
      "seat",
    ]);
  });
});

describe("oneChangeFrom", () => {
  it.each(REQUESTS)(
    "changes request $number's arrival to its pinned neighbor set, keeping what it keeps",
    ({ number, data }) => {
      const arrived = laidOut(data.arrives);

      const changed = oneChangeFrom(
        arrived,
        wardrobeOf(tilesAt(number)),
        data.keeps ?? [],
      ).map((look) => JSON.stringify(look));

      expect({ count: changed.length, sha256: digestOf(changed) }).toEqual(
        pinnedAt(solverFixture.oneChangeFrom.arrivals, number),
      );
    },
  );

  it.each(QUICK_REQUESTS)(
    "changes every 9th look a change from request %i's arrival to its pinned neighbor sets",
    (number) => {
      const { arrives, keeps = [] } = request(number);
      const wardrobe = wardrobeOf(tilesAt(number));
      const looks = oneChangeFrom(laidOut(arrives), wardrobe, keeps).filter(
        (_, at) => at % 9 === 0,
      );

      const changed = looks.map((look) =>
        oneChangeFrom(look, wardrobe, keeps).map((each) =>
          JSON.stringify(each),
        ),
      );

      expect({
        counts: changed.map((each) => each.length),
        sha256: digestOf(changed.flat()),
      }).toEqual(pinnedAt(solverFixture.oneChangeFrom.secondStep, number));
    },
  );

  it("changes a look with every place in the fur filled as pinned, sticking in no more", () => {
    const look = laidOut(
      lookOf({
        pattern: "stripes",
        clingers: CLING_SPOTS.map(() => ({ id: "star", dye: "teal" })),
      }),
    );

    const changed = oneChangeFrom(look, wardrobeOf(tilesAt(36)), []);
    const serialized = changed.map((each) => JSON.stringify(each));

    expect({
      count: serialized.length,
      sha256: digestOf(serialized),
      maxClingers: Math.max(...changed.map((each) => each.clingers.length)),
    }).toEqual({
      ...solverFixture.oneChangeFrom.fullClingers,
      maxClingers: CLING_SPOTS.length,
    });
  });

  it("makes no change where the wardrobe holds nothing and the request keeps everything", () => {
    expect(
      oneChangeFrom(lookOf({ hat: "beanie" }), NOTHING, [
        "fur",
        "hat",
        "glasses",
        "neck",
        "face",
        "seat",
      ]),
    ).toEqual([]);
  });
});

describe("lookNearness", () => {
  it("counts a wish granted as 1", () => {
    expect(nearness({ kind: "slot", slot: "hat" }, { hat: "crown" })).toBe(1);
  });

  it.each([
    [
      "style",
      { kind: "style", style: "sunny", count: 2 },
      { hat: "sunHat" },
      0.45,
    ],
    ["only, nothing worn", { kind: "only", style: "starry" }, {}, 0.2],
    [
      "only",
      { kind: "only", style: "starry" },
      { hat: "nightcap", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    [
      "notStyle",
      { kind: "notStyle", style: "silly" },
      { hat: "partyHat", neck: "bowTie" },
      0.3,
    ],
    [
      "notDye",
      { kind: "notDye", dye: "pink" },
      { dye: "pink", hat: "partyHat" },
      0.3,
    ],
    [
      "atLeast",
      { kind: "atLeast", count: 4 },
      { hat: "crown", neck: "scarf" },
      0.45,
    ],
    ["clingers", { kind: "clingers", count: 2 }, { clingers: ["star"] }, 0.45],
    [
      "wornDye",
      { kind: "wornDye", dye: "gold", count: 2 },
      { hat: "crown" },
      0.45,
    ],
    [
      "matchFur",
      { kind: "matchFur", count: 3 },
      { dye: "coral", hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    [
      "allSame",
      { kind: "allSame", count: 3 },
      { hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    ["allSame, nothing worn", { kind: "allSame", count: 3 }, {}, 0],
    [
      "rainbow",
      { kind: "rainbow", count: 3 },
      { hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    ["full", { kind: "full" }, { hat: "crown", glasses: "monocle" }, 0.3],
    [
      "full, with a clinger",
      { kind: "full" },
      { hat: "crown", clingers: ["star"] },
      0.3,
    ],
    [
      "bare",
      { kind: "bare", slots: ["hat", "glasses", "neck"] },
      { hat: "crown", neck: "scarf" },
      0.3,
    ],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted as the share of it a look has",
    (_, wish, short, near) => {
      expect(nearness(wish, short)).toBeCloseTo(near, 12);
    },
  );

  it.each([
    ["allNew", { kind: "allNew" }, { hat: "crown", neck: "scarf" }, 0.72],
    ["newFur", { kind: "newFur" }, { cut: "curly", hat: "beanie" }, 0.3],
    ["dropped", { kind: "dropped" }, { hat: "beanie" }, 0.45],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted by the look the visitor arrived in",
    (_, wish, short, near) => {
      const visitor = visitorOf({}, lookOf({ hat: "beanie", neck: "scarf" }));

      expect(nearness(wish, short, visitor)).toBeCloseTo(near, 12);
    },
  );

  it.each([
    ["copyThings", { kind: "copyThings" }, { hat: "sunHat" }, 0.3],
    ["copyFur", { kind: "copyFur" }, { cut: "curly" }, 0.45],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted by the photo the visitor brings",
    (_, wish, short, near) => {
      const photo = lookOf({
        cut: "curly",
        dye: "coral",
        hat: "sunHat",
        glasses: "shades",
        neck: "garland",
      });

      expect(
        nearness(wish, short, visitorOf({ photo }, lookOf({}))),
      ).toBeCloseTo(near, 12);
    },
  );

  it.each([
    { kind: "slot", slot: "glasses" },
    { kind: "item", id: "crown", words: "A crown" },
    { kind: "both", styles: ["cozy", "starry"] },
    { kind: "place", style: "sunny" },
    { kind: "furDye", dye: "gold" },
    { kind: "match", slot: "hat" },
    { kind: "charge", is: 3 },
    { kind: "notCharge", is: 1 },
    { kind: "pattern" },
    { kind: "newCut" },
    { kind: "newDye" },
    { kind: "newPlace" },
    { kind: "atMost", count: 1 },
    { kind: "copyPlace" },
  ] satisfies readonly LookWish[])(
    "counts a wish of the kind $kind not yet granted as 0, since it counts nothing",
    (wish) => {
      const visitor = visitorOf(
        { photo: lookOf({ backdrop: "beach" }) },
        lookOf({}),
      );

      expect(nearness(wish, { hat: "beanie", neck: "scarf" }, visitor)).toBe(0);
    },
  );
});

describe("fewestChanges", () => {
  it.each(QUICK_REQUESTS)(
    "finds the pinned look for request %i, in as many changes",
    (number) => {
      const look = fewestChanges(request(number), wardrobeOf(tilesAt(number)));

      expect(
        look && { changes: look.changes, look: JSON.stringify(look.look) },
      ).toEqual(pinnedAt(solverFixture.fewestChanges.quick, number));
    },
  );

  it("finds the pinned look with another width and depth", () => {
    const limits = { width: 2, depth: 6 };

    const look = fewestChanges(request(5), wardrobeOf(tilesAt(5)), limits);

    expect(
      look && { changes: look.changes, look: JSON.stringify(look.look) },
    ).toEqual(solverFixture.fewestChanges.limited5);
  });

  it("finds a look that grants all 3 wishes, judged by the game's judge", () => {
    const { wishes, arrives } = request(9);

    const found = fewestChanges(request(9), wardrobeOf(tilesAt(9)));

    expect(
      found && judgeLook(wishes, found.look, visitorOf({}, arrives)).stars,
    ).toBe(3);
  });

  it("finds no change needed where the look arrived in grants all 3 wishes", () => {
    const arrives = lookOf({ hat: "beanie", glasses: "shades", neck: "scarf" });

    expect(fewestChanges({ ...request(1), arrives }, NOTHING)).toEqual({
      changes: 0,
      look: laidOut(arrives),
    });
  });

  it("finds none within fewer changes than all 3 wishes need", () => {
    expect(
      fewestChanges(request(1), wardrobeOf(tilesAt(1)), { depth: 2 }),
    ).toBeUndefined();
  });

  it("finds none where no change can be made", () => {
    const kept = {
      ...request(1),
      keeps: ["fur", "hat", "glasses", "neck", "face", "seat"],
    } as const;

    expect(fewestChanges(kept, NOTHING)).toBeUndefined();
  });
});
