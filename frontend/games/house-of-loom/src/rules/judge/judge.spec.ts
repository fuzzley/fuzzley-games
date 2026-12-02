import type { Wishes } from "@fz/dress-up/rules/wishes";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { judgeLook, judgeRoom, lookTurn, roomTurn } from "./judge";
import { visitorOf } from "./look_wishes";
import type { LookWish, RoomWish, VisitWish } from "./wishes";

/** A request's wishes: a hat, nothing silly, and a secret one for nothing on the face. */
const REQUEST: Wishes<VisitWish<LookWish>> = [
  { words: "A hat", wish: { kind: "slot", slot: "hat" } },
  { words: "Nothing silly", wish: { kind: "notStyle", style: "silly" } },
  {
    words: "Nothing on the face",
    secret: true,
    hint: "My face is fine as it is.",
    wish: { kind: "bare", slots: ["face"] },
  },
];

/** A guest's wishes: a bed, a rug, and nothing fancy. */
const GUEST: Wishes<VisitWish<RoomWish>> = [
  { words: "A bed", wish: { ask: "thing", id: "bed" } },
  { words: "A rug", wish: { ask: "spot", spot: "rug" } },
  { words: "Nothing fancy", wish: { ask: "noStyle", style: "fancy" } },
];

/** A visitor that arrived curly and brought no photo. */
const CURLY = visitorOf({}, lookOf({ cut: "curly" }));

describe("judgeLook", () => {
  it("grants each wish the look grants, a star for each", () => {
    const look = lookOf({ hat: "beanie" });

    expect(judgeLook(REQUEST, look, CURLY)).toStrictEqual({
      granted: [true, true, true],
      stars: 3,
    });
  });

  it("grants none a look grants none of", () => {
    const look = lookOf({ face: "mustache" });

    expect(judgeLook(REQUEST, look, CURLY)).toStrictEqual({
      granted: [false, false, false],
      stars: 0,
    });
  });
});

describe("judgeRoom", () => {
  it("grants each wish the room grants, a star for each", () => {
    const room = decorOf({ walls: "paint", floor: "boards", big: "bed" });

    expect(judgeRoom(GUEST, room)).toStrictEqual({
      granted: [true, false, true],
      stars: 2,
    });
  });
});

describe("lookTurn", () => {
  it("ticks the wish a change grants", () => {
    const turn = lookTurn(REQUEST, CURLY);

    expect(turn(lookOf({}), lookOf({ hat: "beanie" }))).toStrictEqual({
      ticked: [0],
      unticked: [],
      minded: false,
    });
  });

  it("minds a change that breaks a wish for nothing silly", () => {
    const turn = lookTurn(REQUEST, CURLY);

    expect(
      turn(lookOf({ hat: "beanie" }), lookOf({ hat: "partyHat" })),
    ).toStrictEqual({ ticked: [], unticked: [1], minded: true });
  });

  it("doesn't mind a change that breaks a wish for a hat", () => {
    const turn = lookTurn(REQUEST, CURLY);

    expect(turn(lookOf({ hat: "beanie" }), lookOf({}))).toStrictEqual({
      ticked: [],
      unticked: [0],
      minded: false,
    });
  });

  it("minds a secret wish broken by the kind of the wish it keeps", () => {
    const turn = lookTurn(REQUEST, CURLY);

    expect(turn(lookOf({}), lookOf({ face: "freckles" }))).toStrictEqual({
      ticked: [],
      unticked: [2],
      minded: true,
    });
  });

  it("doesn't mind a secret wish broken whose wish it keeps is of a kind the fuzzball doesn't mind", () => {
    const wishes: Wishes<VisitWish<LookWish>> = [
      { words: "A hat", wish: { kind: "slot", slot: "hat" } },
      { words: "Nothing silly", wish: { kind: "notStyle", style: "silly" } },
      {
        words: "Glasses",
        secret: true,
        hint: "I can't see a thing.",
        wish: { kind: "slot", slot: "glasses" },
      },
    ];
    const turn = lookTurn(wishes, CURLY);

    expect(turn(lookOf({ glasses: "shades" }), lookOf({}))).toStrictEqual({
      ticked: [],
      unticked: [2],
      minded: false,
    });
  });

  it("judges a wish for something new against the look the visitor arrived in", () => {
    const wishes: Wishes<VisitWish<LookWish>> = [
      { words: "A new cut", wish: { kind: "newCut" } },
      { words: "A hat", wish: { kind: "slot", slot: "hat" } },
      { words: "Glasses", wish: { kind: "slot", slot: "glasses" } },
    ];
    const turn = lookTurn(wishes, CURLY);

    expect(
      turn(lookOf({ cut: "curly" }), lookOf({ cut: "round" })).ticked,
    ).toStrictEqual([0]);
  });
});

describe("roomTurn", () => {
  it("ticks the wish a change grants", () => {
    const turn = roomTurn(GUEST);

    expect(
      turn(
        decorOf({ walls: "paint", floor: "boards" }),
        decorOf({ walls: "paint", floor: "boards", rug: "braided" }),
      ),
    ).toStrictEqual({ ticked: [1], unticked: [], minded: false });
  });

  it("minds a change that breaks a wish for nothing fancy", () => {
    const turn = roomTurn(GUEST);

    expect(
      turn(
        decorOf({ walls: "paint", floor: "boards" }),
        decorOf({ walls: "stripes", floor: "boards" }),
      ),
    ).toStrictEqual({ ticked: [], unticked: [2], minded: true });
  });

  it("doesn't mind a change that breaks a wish for a rug", () => {
    const turn = roomTurn(GUEST);

    expect(
      turn(
        decorOf({ walls: "paint", floor: "boards", rug: "braided" }),
        decorOf({ walls: "paint", floor: "boards" }),
      ),
    ).toStrictEqual({ ticked: [], unticked: [1], minded: false });
  });
});
