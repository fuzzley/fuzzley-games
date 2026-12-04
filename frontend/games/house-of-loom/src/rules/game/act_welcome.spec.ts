import { NO_TURN } from "@fz/dress-up/rules/wishes";
import { ROOM_THING_IDS } from "../catalog/room_things";
import { WARDROBE_IDS } from "../catalog/wardrobe";
import { NEW_HOUSE } from "../house/new_house";
import { REQUESTS } from "../visits/requests";
import { type TapRules, act, gameBegun } from "./act";
import { WELCOME_ANSWERS, type WelcomeAnswer } from "./act_welcome";
import type { Game } from "./game";
import { DRESSING_ROOM } from "./places";

/** The rules of a player who owns everything, with no visit in play. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_TURN,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_TURN,
};

/** A game begun anew, Liana's welcome waiting on the player. */
const BEGUN = gameBegun(NEW_HOUSE);

/** Returns a game with Liana's welcome answered. */
function answered(answer: WelcomeAnswer): Game | undefined {
  return act(BEGUN, { kind: "welcome", answer }, FREE)?.game;
}

describe("act, at Liana's welcome", () => {
  it("waits on the player in a game begun anew", () => {
    expect(BEGUN.welcomed).toBe(false);
  });

  it("begins the first request at Grant wishes, in the dressing room, as its tile at the front door does, for a player with no star", () => {
    const first = REQUESTS[0]?.data;

    const tapped = act(BEGUN, { kind: "welcome", answer: "grantWishes" }, FREE);

    expect(tapped).toEqual({
      game: {
        ...BEGUN,
        look: first?.arrives,
        visit: {
          visit: "request:first-customer",
          arrived: first?.arrives,
          home: { look: BEGUN.look, house: BEGUN.house },
        },
        welcomed: true,
      },
      change: { kind: "begin", visit: first, left: undefined },
    });
  });

  it("goes to the front door at Grant wishes for a player with a star, over the place they are at", () => {
    const starred: Game = {
      ...BEGUN,
      progress: {
        ...BEGUN.progress,
        stars: { "request:first-customer": 1 },
      },
    };

    const tapped = act(
      starred,
      { kind: "welcome", answer: "grantWishes" },
      FREE,
    );

    expect(tapped?.game).toEqual({
      ...starred,
      place: { kind: "frontDoor", over: DRESSING_ROOM },
      welcomed: true,
    });
  });

  it("opens the house card over the dressing room at Just play", () => {
    const tapped = act(BEGUN, { kind: "welcome", answer: "justPlay" }, FREE);

    expect(tapped).toEqual({
      game: {
        ...BEGUN,
        place: { kind: "houseCard", over: DRESSING_ROOM },
        welcomed: true,
      },
      change: {
        kind: "moved",
        from: BEGUN.place,
        to: { kind: "houseCard", over: DRESSING_ROOM },
      },
    });
  });

  it("leaves the player in the dressing room as it closes with no choice", () => {
    const tapped = act(BEGUN, { kind: "welcome", answer: "close" }, FREE);

    expect(tapped).toEqual({
      game: { ...BEGUN, welcomed: true },
      change: { kind: "welcomed" },
    });
  });

  it("leaves the player where they are as it closes, as in the parlor where a game kept while it waited stood", () => {
    const inParlor: Game = {
      ...BEGUN,
      place: { kind: "room", room: "parlor", part: "rug" },
    };

    const tapped = act(inParlor, { kind: "welcome", answer: "close" }, FREE);

    expect(tapped?.game.place).toEqual({
      kind: "room",
      room: "parlor",
      part: "rug",
    });
  });

  it.each(WELCOME_ANSWERS)(
    "is answered once, %s doing nothing after",
    (answer) => {
      const welcomed = { ...BEGUN, welcomed: true };

      expect(act(welcomed, { kind: "welcome", answer }, FREE)).toBeNull();
    },
  );

  it.each(WELCOME_ANSWERS)("waits no longer once answered %s", (answer) => {
    expect(answered(answer)?.welcomed).toBe(true);
  });

  it("is answered still where Just play finds the house card open, closing it with no choice", () => {
    const atCard: Game = {
      ...BEGUN,
      place: { kind: "houseCard", over: DRESSING_ROOM },
    };

    const tapped = act(atCard, { kind: "welcome", answer: "justPlay" }, FREE);

    expect(tapped).toEqual({
      game: { ...atCard, welcomed: true },
      change: { kind: "welcomed" },
    });
  });
});
