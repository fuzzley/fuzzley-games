import { NO_WISHES } from "../../rules/game/act";
import type { Away, Place } from "../../rules/game/game";
import { answerOf } from "../../testing/rooms";
import { roomAnnouncement } from "./announce_room";

/** The parlor, its rug's shelf open. */
const PARLOR: Away = { kind: "room", room: "parlor", part: "rug" };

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

  it.each<[string, Place, string]>([
    ["a room", { kind: "room", room: "kitchen", part: "big" }, "Kitchen."],
    [
      "the dressing room",
      { kind: "dressingRoom", part: "hat" },
      "Dressing room.",
    ],
  ])("names %s a tile on the house card goes to", (_, to, said) => {
    expect(
      roomAnnouncement({
        kind: "moved",
        from: { kind: "houseCard", over: PARLOR },
        to,
      }),
    ).toBe(said);
  });

  it("says nothing of the house card closed, back where it was opened", () => {
    expect(
      roomAnnouncement({
        kind: "moved",
        from: { kind: "houseCard", over: PARLOR },
        to: { ...PARLOR },
      }),
    ).toBeNull();
  });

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
