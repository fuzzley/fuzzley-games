import { NO_WISHES } from "../../rules/game/act";
import type { Away, Place } from "../../rules/game/game";
import { answerOf } from "../../testing/rooms";
import { roomAnnouncement } from "./announce_room";

/** The parlor, its rug's shelf open. */
const PARLOR: Away = { kind: "room", room: "parlor", part: "rug" };

/** The front door. */
const FRONT_DOOR: Away = { kind: "frontDoor" };

describe("roomAnnouncement", () => {
  it("says a thing put in its spot is in", () => {
    expect(
      roomAnnouncement({
        kind: "place",
        room: "bedroom",
        spot: "big",
        was: undefined,
        is: { id: "bed" },
        wishes: NO_WISHES,
      }),
    ).toBe("Bed in.");
  });

  it("says the thing put in a spot in place of another is in", () => {
    expect(
      roomAnnouncement({
        kind: "place",
        room: "parlor",
        spot: "rug",
        was: { id: "braided" },
        is: { id: "runner" },
        wishes: NO_WISHES,
      }),
    ).toBe("Striped runner in.");
  });

  it("says a thing taken out of its spot is out", () => {
    expect(
      roomAnnouncement({
        kind: "place",
        room: "parlor",
        spot: "rug",
        was: { id: "braided" },
        is: undefined,
        wishes: NO_WISHES,
      }),
    ).toBe("Braided rug out.");
  });

  it("says nothing of a spot left empty", () => {
    expect(
      roomAnnouncement({
        kind: "place",
        room: "parlor",
        spot: "corner",
        was: undefined,
        is: undefined,
        wishes: NO_WISHES,
      }),
    ).toBeNull();
  });

  it("says a spot's thing dyed by the spot and its dye", () => {
    expect(
      roomAnnouncement({
        kind: "tint",
        room: "parlor",
        spot: "rug",
        was: "green",
        is: "coral",
        wishes: NO_WISHES,
      }),
    ).toBe("Rug: Coral.");
  });

  it.each([
    [true, "Hanging lamp: lit."],
    [false, "Hanging lamp: off."],
  ])("says a lamp switched, lit %s", (lit, said) => {
    expect(
      roomAnnouncement({
        kind: "answer",
        room: "parlor",
        spot: "above",
        thing: "pendant",
        answer: answerOf("pendant"),
        lit,
      }),
    ).toBe(said);
  });

  it("says what a thing does as it answers, after its name", () => {
    expect(
      roomAnnouncement({
        kind: "answer",
        room: "parlor",
        spot: "rug",
        thing: "braided",
        answer: answerOf("braided"),
        lit: undefined,
      }),
    ).toBe(`Braided rug. ${answerOf("braided").does}`);
  });

  it("says Dress up stands the fuzzball in the room, in the dressing room", () => {
    expect(
      roomAnnouncement({ kind: "dressedUp", room: "parlor", was: "plain" }),
    ).toBe("Dressing room. Standing in the parlor.");
  });

  it.each<[string, Away, Place, string]>([
    [
      "a room",
      PARLOR,
      { kind: "room", room: "kitchen", part: "big" },
      "Kitchen.",
    ],
    [
      "the dressing room",
      PARLOR,
      { kind: "dressingRoom", part: "hat" },
      "Dressing room.",
    ],
    [
      "a room, the card opened over the front door",
      FRONT_DOOR,
      { kind: "room", room: "kitchen", part: "big" },
      "Kitchen.",
    ],
  ])(
    "names the place a tile on the house card goes to: %s",
    (_, over, to, said) => {
      expect(
        roomAnnouncement({
          kind: "moved",
          from: { kind: "houseCard", over },
          to,
        }),
      ).toBe(said);
    },
  );

  it.each<[string, Away]>([
    ["a room", PARLOR],
    ["the front door", FRONT_DOOR],
  ])(
    "says nothing of the house card closed, back where it was opened, at %s",
    (_, over) => {
      expect(
        roomAnnouncement({
          kind: "moved",
          from: { kind: "houseCard", over },
          to: { ...over },
        }),
      ).toBeNull();
    },
  );

  it.each<[string, Place]>([
    ["the front door", FRONT_DOOR],
    ["the house card", { kind: "houseCard" }],
  ])(
    "says nothing of a move from the house card to %s, where no tile goes",
    (_, to) => {
      expect(
        roomAnnouncement({ kind: "moved", from: { kind: "houseCard" }, to }),
      ).toBeNull();
    },
  );

  it("says nothing of the house card opening, whose dialog says itself", () => {
    expect(
      roomAnnouncement({
        kind: "moved",
        from: PARLOR,
        to: { kind: "houseCard", over: PARLOR },
      }),
    ).toBeNull();
  });
});
