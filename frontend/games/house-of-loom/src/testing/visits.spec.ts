import { ROOMS } from "../rules/catalog/rooms";
import { visiting } from "../rules/game/act_visits";
import { DRESSING_ROOM } from "../rules/game/places";
import { GUEST_ROOM } from "../rules/house/guest_room";
import { BARE } from "../rules/look/look";
import {
  BEACH_DAY,
  FIRST_GUEST,
  GAME_DAY,
  playing,
  visitNamed,
} from "./visits";

/** The pinned storyboard visits, as their visit files write them. */
const PINNED_VISITS = {
  "beach-day": {
    number: 2,
    id: "beach-day",
    name: "Beach day",
    says: "I'm off to the beach. Make me sunny, hat and all, and take me somewhere sunny too.",
    wishes: [
      {
        words: "2 sunny things",
        wish: { kind: "style", style: "sunny", count: 2 },
      },
      { words: "A hat", wish: { kind: "slot", slot: "hat" } },
      { words: "A sunny backdrop", wish: { kind: "place", style: "sunny" } },
    ],
    gift: { kind: "item", id: "swimRing", name: "Swim ring" },
    thanks: "Perfect. Liana wove you a ring too. Mine stays on.",
    arrives: {
      cut: "curly",
      dye: "coral",
      pattern: "plain",
      charge: 1,
      clingers: [],
      backdrop: "plain",
    },
  },
  "game-day": {
    number: 3,
    id: "game-day",
    name: "Game day",
    says: "Big game today. I want to look sporty. Something for my neck, and something to ride in on.",
    wishes: [
      {
        words: "2 sporty things",
        wish: { kind: "style", style: "sporty", count: 2 },
      },
      { words: "Something for the neck", wish: { kind: "slot", slot: "neck" } },
      { words: "A seat", wish: { kind: "slot", slot: "seat" } },
    ],
    gift: { kind: "item", id: "medal", name: "Medal" },
    thanks: "We won! Well, we will. Liana wove you a medal anyway.",
    arrives: {
      cut: "spiky",
      dye: "green",
      pattern: "plain",
      charge: 1,
      clingers: [],
      backdrop: "plain",
    },
  },
  "first-guest": {
    number: 1,
    id: "first-guest",
    name: "First guest",
    says: "I'm staying the night. A bed, a rug, and a window to look out of. That's all I ask.",
    arrives: {
      cut: "curly",
      dye: "teal",
      pattern: "plain",
      charge: 1,
      clingers: [],
      backdrop: "plain",
      hat: { id: "nightcap" },
    },
    thanks: "I slept like a ball of wool. I wove you this. Well, Liana did.",
    wishes: [
      { words: "A bed", wish: { ask: "thing", id: "bed" } },
      { words: "A rug", wish: { ask: "spot", spot: "rug" } },
      { words: "A window", wish: { ask: "spot", spot: "window" } },
    ],
    gift: { kind: "room", id: "flowerRug", name: "Flower rug" },
  },
} as const;

describe("visitNamed", () => {
  it("finds a visit of the game's by its key", () => {
    expect([
      visitNamed("request:first-customer").name,
      visitNamed("guest:stargazer").name,
    ]).toEqual(["First customer", "Stargazer"]);
  });

  it("throws for a key the game has no visit of", () => {
    expect(() => visitNamed("request:gone")).toThrow(RangeError);
  });
});

describe("the storyboards' visits", () => {
  it.each([
    ["beach-day", "request", BEACH_DAY],
    ["game-day", "request", GAME_DAY],
    ["first-guest", "guest", FIRST_GUEST],
  ] as const)(
    "are the game's %s, matching its pinned fields, tagged by its kind",
    (id, tagged, visit) => {
      const { kind, ...written } = visit;

      expect([kind, written]).toEqual([tagged, PINNED_VISITS[id]]);
    },
  );
});

describe("playing", () => {
  it("has a request in play in the dressing room, the hats' shelf open, as it arrived bare", () => {
    const { place, visit } = playing("request:first-customer");

    expect([place, visit]).toEqual([
      DRESSING_ROOM,
      { visit: "request:first-customer", arrived: BARE },
    ]);
  });

  it("has a guest in play in the guest room, the furniture's shelf open", () => {
    const { place, visit } = playing("guest:stargazer");

    expect([place, visit?.visit]).toEqual([
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:stargazer",
    ]);
  });

  it("has the guest room as it starts, so none of the first guest's wishes is granted", () => {
    const game = playing("guest:first-guest");

    expect([game.house[GUEST_ROOM], visiting(game)?.judged.granted]).toEqual([
      ROOMS[GUEST_ROOM].decor,
      [false, false, false],
    ]);
  });
});
