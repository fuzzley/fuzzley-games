import { lookOf } from "./looks";
import { decorOf } from "./rooms";
import { dressedUpIn, tapIn, tapOn } from "./taps";

describe("tapOn", () => {
  it("shows each look written short in full, in no room", () => {
    const stage = tapOn({}, { hat: "beanie" });

    expect([stage.was, stage.is]).toEqual([
      { look: lookOf({}), decor: undefined },
      { look: lookOf({ hat: "beanie" }), decor: undefined },
    ]);
  });

  it("taps on no tile unless given one", () => {
    expect(tapOn({}, {}).tile).toBeUndefined();
  });

  it("takes a tile where given", () => {
    expect(tapOn({}, {}, { tile: [10, 20] }).tile).toEqual([10, 20]);
  });

  it("ends no hold unless given the charge one left", () => {
    expect(tapOn({}, {}).held).toBeUndefined();
  });

  it("takes the charge a hold left where given", () => {
    expect(tapOn({}, {}, { held: 2.4 }).held).toBe(2.4);
  });

  it("has no visit in play unless given one judged", () => {
    expect(tapOn({}, {}).judged).toBeUndefined();
  });

  it("takes a visit's wishes judged where given", () => {
    const judged = { granted: [true, false, true], stars: 2 } as const;

    expect(tapOn({}, {}, { judged }).judged).toEqual(judged);
  });
});

describe("tapIn", () => {
  /** A bare room. */
  const BARE_ROOM = { walls: "paint", floor: "boards" } as const;

  it("shows each room written short in full, the fuzzball standing in both", () => {
    const stage = tapIn(
      BARE_ROOM,
      { ...BARE_ROOM, big: "sofa" },
      { hat: "crown" },
    );

    expect([stage.was, stage.is]).toEqual([
      { look: lookOf({ hat: "crown" }), decor: decorOf(BARE_ROOM) },
      {
        look: lookOf({ hat: "crown" }),
        decor: decorOf({ ...BARE_ROOM, big: "sofa" }),
      },
    ]);
  });

  it("stands the plain fuzzball in the room unless given a look", () => {
    expect(tapIn(BARE_ROOM, BARE_ROOM).is.look).toEqual(lookOf({}));
  });

  it("taps on no tile, ends no hold and has no visit in play", () => {
    const stage = tapIn(BARE_ROOM, BARE_ROOM);

    expect([stage.tile, stage.held, stage.judged]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe("dressedUpIn", () => {
  /** A bare room. */
  const BARE_ROOM = { walls: "paint", floor: "boards" } as const;

  it("stands the look in the room, then in the dressing room with the room its backdrop", () => {
    const stage = dressedUpIn("guestRoom", BARE_ROOM, { hat: "crown" });

    expect([stage.was, stage.is]).toEqual([
      { look: lookOf({ hat: "crown" }), decor: decorOf(BARE_ROOM) },
      {
        look: lookOf({ hat: "crown", backdrop: "room:guestRoom" }),
        decor: undefined,
      },
    ]);
  });

  it("stands the plain fuzzball unless given a look, tapped on no tile, ending no hold and with no visit in play", () => {
    const stage = dressedUpIn("parlor", BARE_ROOM);

    expect([stage.was.look, stage.tile, stage.held, stage.judged]).toEqual([
      lookOf({}),
      undefined,
      undefined,
      undefined,
    ]);
  });
});
