import { recordOf } from "@fz/core/records";
import { ROOM_IDS } from "../../rules/catalog/rooms";
import { BARE } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { momentOf } from "../moment/moment_of";
import { FEEL } from "../moment/feel";
import type { Moment } from "../moment/moment";
import { tapOn } from "../../testing/taps";
import { behindOf, pivotIn, roomBehind } from "./behind";
import type { OnStage } from "./stage_view";

/** A parlor, its walls striped and its floor carpeted. */
const PARLOR = decorOf({ walls: "stripes", floor: "carpet" });

/** The same parlor as a moment shows it, a clock stood in it. */
const CLOCKED = decorOf({ walls: "stripes", floor: "carpet", big: "clock" });

/** A house whose parlor is decorated, the rest of it plain. */
const HOUSE = {
  ...recordOf(ROOM_IDS, () => decorOf({ walls: "paint", floor: "boards" })),
  parlor: PARLOR,
};

/** The fuzzball hopping at a tap on it. */
const HOP = momentOf({ kind: "hop" }, tapOn({}, {}), FEEL, "full");

describe("behindOf", () => {
  it("is a look's backdrop", () => {
    const on: OnStage = {
      kind: "look",
      look: lookOf({ backdrop: "snow" }),
      house: HOUSE,
    };

    expect(behindOf(on, on.look, undefined)).toBe("snow");
  });

  it("is the room of the house a look stands in, as it is decorated", () => {
    const on: OnStage = {
      kind: "look",
      look: lookOf({ backdrop: "room:parlor" }),
      house: HOUSE,
    };

    expect(behindOf(on, on.look, undefined)).toBe(PARLOR);
  });

  it("is the room the fuzzball stands small in", () => {
    const on: OnStage = {
      kind: "room",
      room: "parlor",
      decor: PARLOR,
      look: BARE,
    };

    expect(behindOf(on, BARE, undefined)).toBe(PARLOR);
  });

  it("is the room as a moment shows it", () => {
    const on: OnStage = {
      kind: "room",
      room: "parlor",
      decor: PARLOR,
      look: BARE,
    };

    expect(behindOf(on, BARE, CLOCKED)).toBe(CLOCKED);
  });
});

describe("roomBehind", () => {
  it("is the room the fuzzball stands small in", () => {
    const on: OnStage = {
      kind: "room",
      room: "bath",
      decor: PARLOR,
      look: lookOf({ backdrop: "room:parlor" }),
    };

    expect(roomBehind(on, on.look)).toBe("bath");
  });

  it("is the room of the house a look's backdrop names", () => {
    const on: OnStage = {
      kind: "look",
      look: lookOf({ backdrop: "room:parlor" }),
      house: HOUSE,
    };

    expect(roomBehind(on, on.look)).toBe("parlor");
  });

  it("is none before a backdrop of the wardrobe's", () => {
    const on: OnStage = {
      kind: "look",
      look: lookOf({ backdrop: "snow" }),
      house: HOUSE,
    };

    expect(roomBehind(on, on.look)).toBeNull();
  });
});

describe("pivotIn", () => {
  it("is a thing's middle at rest", () => {
    expect(pivotIn(null, "hanging")).toBe("middle");
  });

  it("is a thing's middle where a moment moves it not", () => {
    expect(pivotIn(HOP, "hanging")).toBe("middle");
  });

  it("is the point a moment turns a thing about", () => {
    const swinging: Moment = {
      ...HOP,
      spots: { hanging: { about: "top", keys: {} } },
    };

    expect(pivotIn(swinging, "hanging")).toBe("top");
  });
});
