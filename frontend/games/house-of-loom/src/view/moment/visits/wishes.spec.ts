import { itemAt } from "@fz/core/records";
import type { Judged, WishTurn } from "@fz/dress-up/rules/wishes";
import type { Change } from "../../../rules/game/change";
import { lookOf } from "../../../testing/looks";
import { decorOf } from "../../../testing/rooms";
import { NO_WISHES, type TapMore, tapOn } from "../../../testing/taps";
import { MomentDraft, stillMoment } from "../build";
import { FEEL } from "../feel";
import type { Moment } from "../moment";
import { type WishChange, landsAt, withWishes } from "./wishes";

/** A tap that grants the visit's first wish. */
const FIRST: WishTurn = { ticked: [0], unticked: [], minded: false };

/** A visit with its first wish granted. */
const ONE: Judged = { granted: [true, false, false], stars: 1 };

/** Where a tapped tile lies, in the fuzzball's units. */
const TILE = [-150, 400] as const;

/** A beanie put on, tapped on its tile, granting the visit's first wish. */
const BEANIE_ON: Change = {
  kind: "wear",
  slot: "hat",
  was: undefined,
  is: { id: "beanie" },
  wishes: FIRST,
};

/** The plain fuzzball standing still. */
const STILL: Moment = stillMoment({ look: lookOf({}), decor: undefined }, FEEL);

/** A moment that shows what a thing flown on led to 330 after the tap, as it lands. */
const LANDS_AT_330: Moment = new MomentDraft(
  { look: lookOf({}), decor: undefined },
  FEEL,
)
  .show(330, { look: lookOf({ hat: "beanie" }), decor: undefined })
  .finish();

/** A room with its walls and floor, a rug and a bed. */
const FURNISHED = decorOf({
  walls: "paint",
  floor: "boards",
  rug: "roundRug",
  big: "bed",
});

/** Returns the sounds a moment plays, each with its time. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.sound}@${String(cue.atMs)}`);
}

/** When the moment the landings are read from shows its change, from the tap. */
const SHOWN_MS = 123;

/** A moment that shows its change a while after the tap. */
const SHOWS_LATER: Moment = new MomentDraft(
  { look: lookOf({}), decor: undefined },
  FEEL,
)
  .show(SHOWN_MS, { look: lookOf({ hat: "beanie" }), decor: undefined })
  .finish();

/** Describes a change and the stage it lands on, beside when it lands in Full motion, its moment showing it 123 after the tap. */
interface Lands {
  readonly name: string;
  readonly change: WishChange;
  readonly more: TapMore;
  readonly atMs: number;
}

/** Every kind of change that may grant a wish, with when it lands: as its moment shows it, or where the sketch has it land later. */
const LANDS: readonly Lands[] = [
  {
    name: "a thing flown on",
    change: wear("beanie", "on"),
    more: { tile: TILE },
    atMs: SHOWN_MS,
  },
  {
    name: "a thing put on with no tile",
    change: wear("beanie", "on"),
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a thing taken off",
    change: wear("beanie", "off"),
    more: { tile: TILE },
    atMs: SHOWN_MS,
  },
  {
    name: "a clinger stuck",
    change: {
      kind: "cling",
      clingers: [itemAt(lookOf({ clingers: ["daisy"] }).clingers, 0)],
      on: true,
      wishes: FIRST,
    },
    more: { tile: TILE },
    atMs: SHOWN_MS,
  },
  {
    name: "a clinger taken off",
    change: {
      kind: "cling",
      clingers: [itemAt(lookOf({ clingers: ["daisy"] }).clingers, 0)],
      on: false,
      wishes: FIRST,
    },
    more: { tile: TILE },
    atMs: SHOWN_MS,
  },
  {
    name: "Shake off",
    change: { kind: "shake", clingers: [], wishes: FIRST },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "the fur dyed",
    change: {
      kind: "dye",
      part: "fur",
      was: "blue",
      is: "gold",
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a pattern's second dye",
    change: {
      kind: "dye",
      part: "second",
      was: "cotton",
      is: "gold",
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a hat dyed",
    change: {
      kind: "dye",
      part: "hat",
      was: "blue",
      is: "gold",
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a pattern",
    change: { kind: "pattern", was: "plain", is: "tips", wishes: FIRST },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a cut",
    change: { kind: "cut", was: "round", is: "mohawk", wishes: FIRST },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a charge stepped",
    change: { kind: "charge", was: 1, is: 2, wishes: FIRST },
    more: {},
    atMs: 140,
  },
  {
    name: "a finger lifted",
    change: { kind: "charge", was: 1, is: 3, wishes: FIRST },
    more: { held: 3 },
    atMs: SHOWN_MS,
  },
  {
    name: "a backdrop",
    change: { kind: "backdrop", was: "plain", is: "beach", wishes: FIRST },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "Surprise me",
    change: {
      kind: "look",
      how: "surprise",
      was: lookOf({}),
      is: lookOf({ hat: "crown" }),
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS + 420,
  },
  {
    name: "a look from the album",
    change: {
      kind: "look",
      how: "album",
      was: lookOf({}),
      is: lookOf({ hat: "crown" }),
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a rug put down",
    change: {
      kind: "place",
      room: "guestRoom",
      spot: "rug",
      was: undefined,
      is: { id: "roundRug" },
      wishes: FIRST,
    },
    more: {},
    atMs: 90,
  },
  {
    name: "a bed dropped in",
    change: {
      kind: "place",
      room: "guestRoom",
      spot: "big",
      was: undefined,
      is: { id: "bed" },
      wishes: FIRST,
    },
    more: {},
    atMs: 280,
  },
  {
    name: "a bed taken out",
    change: {
      kind: "place",
      room: "guestRoom",
      spot: "big",
      was: { id: "bed" },
      is: undefined,
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "a room thing dyed",
    change: {
      kind: "tint",
      room: "guestRoom",
      spot: "big",
      was: "blue",
      is: "gold",
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
  {
    name: "Surprise me in a room of 4 things",
    change: {
      kind: "decor",
      how: "surprise",
      room: "guestRoom",
      was: decorOf({ walls: "paint", floor: "boards" }),
      is: FURNISHED,
      wishes: FIRST,
    },
    more: {},
    atMs: 140 + 4 * 70 + 190,
  },
  {
    name: "a room put back as it was by Restart",
    change: {
      kind: "decor",
      how: "restart",
      room: "guestRoom",
      was: FURNISHED,
      is: decorOf({ walls: "paint", floor: "boards" }),
      wishes: FIRST,
    },
    more: {},
    atMs: SHOWN_MS,
  },
];

/** Returns a change putting a thing on as the hat, or taking it off, granting the first wish. */
function wear(id: "beanie", how: "on" | "off"): WishChange {
  return {
    kind: "wear",
    slot: "hat",
    was: how === "on" ? undefined : { id },
    is: how === "on" ? { id } : undefined,
    wishes: FIRST,
  };
}

describe("withWishes", () => {
  it("cheers the wishes a change grants from when it lands", () => {
    const stage = tapOn({}, { hat: "beanie" }, { tile: TILE, judged: ONE });

    expect(
      soundsOf(withWishes(LANDS_AT_330, BEANIE_ON, stage, FEEL, "full")),
    ).toEqual(["wish-1@530"]);
  });

  it("cheers the wishes from the tap with Less motion, which shows the change at once", () => {
    const stage = tapOn({}, { hat: "beanie" }, { tile: TILE, judged: ONE });

    expect(soundsOf(withWishes(STILL, BEANIE_ON, stage, FEEL, "less"))).toEqual(
      ["wish-1@200"],
    );
  });

  it("leaves the moment as it is with no visit in play", () => {
    const stage = tapOn({}, { hat: "beanie" }, { tile: TILE });

    expect(withWishes(STILL, BEANIE_ON, stage, FEEL, "full")).toBe(STILL);
  });

  it("leaves the moment as it is for a change that can grant no wish", () => {
    expect(
      withWishes(
        STILL,
        { kind: "hop" },
        tapOn({}, {}, { judged: ONE }),
        FEEL,
        "full",
      ),
    ).toBe(STILL);
  });

  it.each(["undo", "restart"] as const)(
    "plays a look's %s quietly, as the sketch does",
    (how) => {
      const change: Change = {
        kind: "look",
        how,
        was: lookOf({ hat: "beanie" }),
        is: lookOf({}),
        wishes: FIRST,
      };

      expect(
        withWishes(STILL, change, tapOn({}, {}, { judged: ONE }), FEEL, "full"),
      ).toBe(STILL);
    },
  );

  it.each(["undo", "restart"] as const)(
    "plays a room's %s quietly, as the sketch does",
    (how) => {
      const change: Change = {
        kind: "decor",
        how,
        room: "guestRoom",
        was: FURNISHED,
        is: decorOf({ walls: "paint", floor: "boards" }),
        wishes: FIRST,
      };

      expect(
        withWishes(STILL, change, tapOn({}, {}, { judged: ONE }), FEEL, "full"),
      ).toBe(STILL);
    },
  );

  it("leaves the moment as it is where the change grants no wish", () => {
    const stage = tapOn({}, { hat: "beanie" }, { tile: TILE, judged: ONE });

    expect(
      withWishes(
        STILL,
        { ...BEANIE_ON, wishes: NO_WISHES },
        stage,
        FEEL,
        "full",
      ),
    ).toBe(STILL);
  });
});

describe("withWishes, of a wish broken", () => {
  const stage = tapOn({}, { face: "mustache" }, { tile: TILE, judged: ONE });
  const mustache = {
    kind: "wear",
    slot: "face",
    was: undefined,
    is: { id: "mustache" },
  } as const;

  it("minds the first wish a change breaks where the visitor minds it", () => {
    const change: Change = {
      ...mustache,
      wishes: { ticked: [], unticked: [0], minded: true },
    };

    expect(
      soundsOf(withWishes(LANDS_AT_330, change, stage, FEEL, "full")),
    ).toEqual(["dislike@450"]);
  });

  it("sighs over a wish broken as the change lands where the visitor doesn't mind", () => {
    const change: Change = {
      ...mustache,
      wishes: { ticked: [], unticked: [0], minded: false },
    };

    expect(
      soundsOf(withWishes(LANDS_AT_330, change, stage, FEEL, "full")),
    ).toEqual(["wish-off@330"]);
  });

  it("cheers the wish a change grants, though it breaks another", () => {
    const change: Change = {
      ...mustache,
      wishes: { ticked: [0], unticked: [1], minded: false },
    };

    expect(
      soundsOf(withWishes(LANDS_AT_330, change, stage, FEEL, "full")),
    ).toEqual(["wish-1@530"]);
  });
});

describe("landsAt", () => {
  it.each(LANDS)(
    "lands $name $atMs after the tap, its moment showing it at 123",
    ({ change, more, atMs }) => {
      expect(
        landsAt(change, SHOWS_LATER, tapOn({}, {}, more), FEEL, "full"),
      ).toBe(atMs);
    },
  );

  it.each(LANDS)(
    "lands $name as its moment shows it with Less motion",
    ({ change, more }) => {
      expect(
        landsAt(change, SHOWS_LATER, tapOn({}, {}, more), FEEL, "less"),
      ).toBe(SHOWN_MS);
    },
  );
});
