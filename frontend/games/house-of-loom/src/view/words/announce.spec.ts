import { NO_TURN } from "@fz/dress-up/rules/wishes";
import type { ThingId } from "../../rules/catalog/wardrobe";
import type { Change } from "../../rules/game/change";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Clung } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { announcement } from "./announce";

/** A violet fuzzball in a crown and round glasses. */
const CROWNED = lookOf({ dye: "violet", hat: "crown", glasses: "roundSpecs" });

/** Returns a clinger stuck in the fur, as a look sticks it. */
function clung(id: ThingId): Clung {
  const [first] = lookOf({ clingers: [id] }).clingers;
  if (first === undefined) throw new Error(`${id} didn't stick`);
  return first;
}

describe("announcement", () => {
  it.each([
    [0, "Static: Sleek."],
    [2, "Static: Fluffy."],
    [3, "Static: Frizzy."],
  ] as const)("says the charge the fur takes, %i, by its name", (is, words) => {
    const change: Change = { kind: "charge", was: 1, is, wishes: NO_TURN };

    expect(announcement(change)).toBe(words);
  });

  it.each([
    ["undo", "Undone. A violet fuzzball, wearing: crown, round glasses."],
    ["restart", "Restarted. A violet fuzzball, wearing: crown, round glasses."],
    ["surprise", "A violet fuzzball, wearing: crown, round glasses."],
  ] as const)("says the whole look as %s changes it", (how, words) => {
    const change: Change = {
      kind: "look",
      how,
      was: lookOf({}),
      is: CROWNED,
      wishes: NO_TURN,
    };

    expect(announcement(change)).toBe(words);
  });

  it.each<[string, Change, string]>([
    [
      "put on",
      {
        kind: "wear",
        slot: "hat",
        was: undefined,
        is: { id: "beanie" },
        wishes: NO_TURN,
      },
      "Beanie on.",
    ],
    [
      "swapped in",
      {
        kind: "wear",
        slot: "hat",
        was: { id: "crown" },
        is: { id: "beanie" },
        wishes: NO_TURN,
      },
      "Beanie on.",
    ],
    [
      "taken off",
      {
        kind: "wear",
        slot: "hat",
        was: { id: "beanie" },
        is: undefined,
        wishes: NO_TURN,
      },
      "Beanie off.",
    ],
  ])("says a thing %s by its name", (_, change, words) => {
    expect(announcement(change)).toBe(words);
  });

  it.each([
    ["stuck in", true, "Daisy on."],
    ["taken off", false, "Daisy off."],
  ] as const)("says a clinger %s", (_, on, words) => {
    const change: Change = {
      kind: "cling",
      clingers: [clung("daisy")],
      on,
      wishes: NO_TURN,
    };

    expect(announcement(change)).toBe(words);
  });

  it.each([
    ["fur", "Color: Coral."],
    ["second", "Pattern color: Coral."],
    ["hat", "Hat: Coral."],
    ["seat", "Seat: Coral."],
    ["clingers", "Clinger: Coral."],
  ] as const)("says a dye put on the %s by the part", (part, words) => {
    const change: Change = {
      kind: "dye",
      part,
      was: "violet",
      is: "coral",
      wishes: NO_TURN,
    };

    expect(announcement(change)).toBe(words);
  });

  it.each<[Change, string]>([
    [
      { kind: "cut", was: "round", is: "spiky", wishes: NO_TURN },
      "Cut: Spiky.",
    ],
    [
      { kind: "pattern", was: "plain", is: "stripes", wishes: NO_TURN },
      "Pattern: Stripes.",
    ],
    [
      { kind: "backdrop", was: "plain", is: "beach", wishes: NO_TURN },
      "Backdrop: Beach.",
    ],
    [
      { kind: "backdrop", was: "plain", is: "room:parlor", wishes: NO_TURN },
      "Backdrop: Parlor.",
    ],
  ])("says what the look is given: %j", (change, words) => {
    expect(announcement(change)).toBe(words);
  });

  it("says a tap a request's kept part refuses as its tile shows it", () => {
    expect(
      announcement({
        kind: "refused",
        refusal: { why: "kept", kept: "hat" },
      }),
    ).toBe("Hat stays as is.");
  });

  it.each<Change>([
    { kind: "refused", refusal: { why: "locked" } },
    { kind: "refused", refusal: { why: "clingersFull" } },
    { kind: "refused", refusal: { why: "albumFull" } },
  ])("says nothing yet of a tap refused for $refusal.why", (change) => {
    expect(announcement(change)).toBeNull();
  });

  it("says the clingers are shaken off", () => {
    const shaken = lookOf({ clingers: ["daisy", "star"] }).clingers;
    const change: Change = {
      kind: "shake",
      clingers: shaken,
      wishes: NO_TURN,
    };

    expect(announcement(change)).toBe("Clingers shaken off.");
  });

  it.each<Change>([
    { kind: "hold", from: 1 },
    { kind: "letGo" },
    { kind: "hop" },
  ])(
    "says nothing of $kind, which changes nothing it doesn't show",
    (change) => {
      expect(announcement(change)).toBeNull();
    },
  );

  it("says nothing of a house card never shown left, whose failure the page says", () => {
    expect(announcement({ kind: "unshown" })).toBeNull();
  });

  it("says nothing of Liana's welcome closed with no choice, which leaves the player where they were", () => {
    expect(announcement({ kind: "welcomed" })).toBeNull();
  });

  it.each<Change>([
    { kind: "kept" },
    { kind: "deleted" },
    {
      kind: "look",
      how: "album",
      was: lookOf({}),
      is: CROWNED,
      wishes: NO_TURN,
    },
  ])("says nothing of $kind from the album, which the album says", (change) => {
    expect(announcement(change)).toBeNull();
  });

  it("says a room's change as a room's words have it", () => {
    const change: Change = {
      kind: "place",
      room: "bedroom",
      spot: "big",
      was: undefined,
      is: { id: "bed" },
      wishes: NO_TURN,
    };

    expect(announcement(change)).toBe("Bed in.");
  });

  it.each([
    ["undo", "Undone. "],
    ["restart", "Restarted. "],
    ["surprise", ""],
  ] as const)(
    "says what a room holds once %s changes it at once",
    (how, said) => {
      const bare = decorOf({ walls: "paint", floor: "boards" });

      expect(
        announcement({
          kind: "decor",
          how,
          room: "guestRoom",
          was: NEW_HOUSE.guestRoom,
          is: bare,
          wishes: NO_TURN,
        }),
      ).toBe(`${said}The guest room: painted walls, floorboards.`);
    },
  );
});
