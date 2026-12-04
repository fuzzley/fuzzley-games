import { itemAt } from "@fz/core/records";
import { withStep } from "@fz/core/undo";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import type { House } from "../house/decor";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { NO_PROGRESS } from "../visits/progress";
import { REQUESTS } from "../visits/requests";
import { keyOf } from "../visits/visit";
import { gameBegun } from "./act";
import type { Game, InPlay, Place, Progress } from "./game";
import {
  playedGameOf,
  readSavedGame,
  savedGameOf,
  takenUpAfresh,
} from "./saved_game";

/** A look dressed up, as the player left it. */
const DRESSED = lookOf({
  cut: "curly",
  dye: "violet",
  hat: "crown",
  glasses: { id: "roundSpecs", dye: "gold" },
  clingers: ["star", "heart"],
  backdrop: "party",
});

/** The house as a game finds it, its parlor done up and its lamp lit. */
const DONE_UP: House = {
  ...NEW_HOUSE,
  parlor: decorOf({
    walls: { id: "dots", dye: "gold" },
    floor: "carpet",
    above: { id: "chandelier", lit: true },
  }),
};

/** A game played a while: Liana's welcome answered, the player on the fur's shelf, dressed up, the parlor done up and a step kept for Undo. */
const PLAYED: Game = {
  ...gameBegun(DONE_UP),
  welcomed: true,
  place: { kind: "dressingRoom", part: "pattern" },
  look: DRESSED,
  undo: {
    ...gameBegun(DONE_UP).undo,
    look: withStep(gameBegun(DONE_UP).undo.look, BARE),
  },
};

/** The first request, open from the start, in play, arrived in a top hat. */
const FIRST_REQUEST: InPlay = {
  visit: "request:first-customer",
  arrived: lookOf({ hat: "topHat" }),
};

/** The look and the house the player left at home for the first request: a beanie, and the house as a game finds it. */
const HOME = { look: lookOf({ hat: "beanie" }), house: NEW_HOUSE } as const;

/** The game played a while, with the first request in play, the player in the dressing room with the house card open over it, the player having left a beanie and the house as a game finds it at home. */
const VISITING: Game = {
  ...PLAYED,
  place: { kind: "houseCard", over: { kind: "dressingRoom", part: "hat" } },
  visit: { ...FIRST_REQUEST, home: HOME },
};

/** The progress of a game that has given the first request 2 stars. */
const TWO_STARS: Progress = {
  stars: { "request:first-customer": 2 },
  woven: undefined,
};

/** Returns a value as storage hands it back: written as JSON and read again. */
function storedAs(value: unknown): Readonly<Record<string, unknown>> {
  return JSON.parse(JSON.stringify(value)) as Readonly<Record<string, unknown>>;
}

/** Returns the game read back with its place kept as written. */
function withPlace(place: unknown): Game {
  return readSavedGame(
    storedAs({ ...savedGameOf(PLAYED), place }),
    NO_PROGRESS,
  );
}

describe("savedGameOf", () => {
  it("keeps where the player is, the look and the house, and no step for Undo, nor Liana's welcome once answered", () => {
    expect(savedGameOf(PLAYED)).toStrictEqual({
      place: { kind: "dressingRoom", part: "pattern" },
      look: DRESSED,
      house: DONE_UP,
    });
  });

  it("keeps no visit in play, but the look and the house the player left at home for it, and the place the page showed, off the house card", () => {
    expect(savedGameOf(VISITING)).toStrictEqual({
      place: { kind: "dressingRoom", part: "hat" },
      look: HOME.look,
      house: HOME.house,
    });
  });
});

describe("playedGameOf", () => {
  it("carries where the player is, the look, the house, and the visit in play with what the player left at home for it, as the game stands", () => {
    expect(playedGameOf(VISITING)).toStrictEqual({
      place: VISITING.place,
      look: DRESSED,
      house: DONE_UP,
      visit: { ...FIRST_REQUEST, home: HOME },
    });
  });

  it("carries no visit where none is in play", () => {
    expect(playedGameOf(PLAYED)).toStrictEqual(savedGameOf(PLAYED));
  });
});

describe("takenUpAfresh", () => {
  it("leaves the visit in play, giving back what the player left at home for it, takes the player off the house card, and has Liana's welcome wait", () => {
    const { place, look, house, visit, welcomed } = takenUpAfresh(VISITING);

    expect({ place, look, house, visit, welcomed }).toStrictEqual({
      place: { kind: "dressingRoom", part: "hat" },
      look: HOME.look,
      house: HOME.house,
      visit: undefined,
      welcomed: false,
    });
  });

  it("takes the player off the front door to the place it was come to over", () => {
    const atDoor: Game = {
      ...PLAYED,
      place: {
        kind: "frontDoor",
        over: { kind: "room", room: "bath", part: "rug" },
      },
    };

    expect(takenUpAfresh(atDoor).place).toStrictEqual({
      kind: "room",
      room: "bath",
      part: "rug",
    });
  });
});

describe("readSavedGame", () => {
  it("takes the game up as a bug report carried it, with the progress kept apart and no step for Undo", () => {
    const saved = playedGameOf(VISITING);

    expect(readSavedGame(storedAs(saved), TWO_STARS)).toStrictEqual({
      ...gameBegun(DONE_UP),
      place: VISITING.place,
      look: DRESSED,
      visit: { ...FIRST_REQUEST, home: HOME },
      progress: TWO_STARS,
      welcomed: true,
    });
  });

  it("takes up a game that kept nothing as one begun, its welcome answered, as every game kept before the welcome came", () => {
    expect(readSavedGame({}, NO_PROGRESS)).toStrictEqual({
      ...gameBegun(NEW_HOUSE),
      welcomed: true,
    });
  });

  it("takes a welcome kept as waiting as answered, as a fresh load sets it waiting again", () => {
    const saved = { ...savedGameOf(PLAYED), welcomed: false };

    expect(readSavedGame(storedAs(saved), NO_PROGRESS).welcomed).toBe(true);
  });

  it("reads a look it can't read at all as the plain fuzzball", () => {
    const saved = { ...savedGameOf(PLAYED), look: "violet" };

    expect(readSavedGame(storedAs(saved), NO_PROGRESS).look).toStrictEqual(
      BARE,
    );
  });

  it("drops a visit in play the progress doesn't open", () => {
    const locked: InPlay = {
      ...FIRST_REQUEST,
      visit: keyOf(itemAt(REQUESTS, 9).data),
    };
    const saved = playedGameOf({ ...PLAYED, visit: locked });

    expect(readSavedGame(storedAs(saved), NO_PROGRESS).visit).toBeUndefined();
  });

  it.each<Place>([
    { kind: "houseCard" },
    { kind: "houseCard", over: { kind: "room", room: "bath", part: "rug" } },
    { kind: "houseCard", over: { kind: "dressingRoom", part: "neck" } },
    { kind: "frontDoor" },
    { kind: "frontDoor", over: { kind: "room", room: "bath", part: "rug" } },
    {
      kind: "houseCard",
      over: { kind: "frontDoor", over: { kind: "dressingRoom", part: "neck" } },
    },
    { kind: "dressingRoom", part: "hat" },
    { kind: "dressingRoom", part: "charge" },
    { kind: "room", room: "parlor", part: "rug" },
  ])("reads back the place %j", (place) => {
    expect(withPlace(place).place).toStrictEqual(place);
  });

  it.each([
    ["a value that isn't a record", "dressingRoom"],
    ["a kind it doesn't know", { kind: "attic" }],
    ["a shelf the dressing room lacks", { kind: "dressingRoom", part: "rug" }],
    [
      "the fur, a slot whose parts are its shelves",
      { kind: "dressingRoom", part: "fur" },
    ],
    ["a room the house lacks", { kind: "room", room: "attic", part: "rug" }],
    ["a spot a room lacks", { kind: "room", room: "parlor", part: "hat" }],
  ])("reads %s as the dressing room with the hats' shelf open", (_, place) => {
    expect(withPlace(place).place).toStrictEqual({
      kind: "dressingRoom",
      part: "hat",
    });
  });

  it.each([
    ["a place it can't read", { kind: "room", room: "attic", part: "rug" }],
    ["another house card", { kind: "houseCard" }],
  ])("reads the house card over %s as over no place", (_, over) => {
    expect(withPlace({ kind: "houseCard", over }).place).toStrictEqual({
      kind: "houseCard",
    });
  });

  it.each([
    ["a place it can't read", { kind: "room", room: "attic", part: "rug" }],
    ["the house card", { kind: "houseCard" }],
    ["another front door", { kind: "frontDoor" }],
  ])("reads the front door over %s as over no place", (_, over) => {
    expect(withPlace({ kind: "frontDoor", over }).place).toStrictEqual({
      kind: "frontDoor",
    });
  });
});
