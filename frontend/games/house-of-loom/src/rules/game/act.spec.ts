import { createRandom } from "@fz/core/random";
import { recordOf } from "@fz/core/records";
import { stepsOf, withStep } from "@fz/core/undo";
import { NO_TURN, type WishTurn } from "@fz/dress-up/rules/wishes";
import { type ShortLook, lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { ROOM_IDS } from "../catalog/rooms";
import { ROOM_THING_IDS } from "../catalog/room_things";
import { START } from "../catalog/start";
import { WARDROBE_IDS, type WardrobeId } from "../catalog/wardrobe";
import { BARE, type Look } from "../look/look";
import { ownedByKind, surpriseLook } from "../look/surprise";
import type { Kept } from "../visits/visit";
import { type Tap, type TapRules, act, gameBegun } from "./act";
import { type Game, type Part, UNDO_DEPTH } from "./game";

/** A house each of whose rooms is painted, on boards. */
const HOUSE = recordOf(ROOM_IDS, () =>
  decorOf({ walls: "paint", floor: "boards" }),
);

/** The rules of a player who owns every tile, with no visit in play. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_TURN,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_TURN,
};

/** Returns a game begun, in the dressing room with a part's shelf open, its look written short. */
function gameOf(look: ShortLook, part: Part = "hat"): Game {
  return {
    ...gameBegun(HOUSE),
    place: { kind: "dressingRoom", part },
    look: lookOf(look),
  };
}

/** Returns the rules of a request in play that keeps parts of its look. */
function keeping(...keeps: readonly Kept[]): TapRules {
  return { ...FREE, keeps };
}

/** Returns the rules of a player who owns every tile but some. */
function lacking(...tiles: readonly WardrobeId[]): TapRules {
  return {
    ...FREE,
    owned: new Set(WARDROBE_IDS.filter((tile) => !tiles.includes(tile))),
  };
}

/** Returns the game each tap leads to, played in turn, one that changes nothing leaving it as it was. */
function played(game: Game, ...taps: readonly Tap[]): Game {
  return taps.reduce((at, tap) => act(at, tap, FREE)?.game ?? at, game);
}

describe("gameBegun", () => {
  it("begins in the dressing room, the hats' shelf open, the plain fuzzball on the stage, the house as handed, nothing played and Liana's welcome waiting", () => {
    expect(gameBegun(HOUSE)).toEqual({
      place: { kind: "dressingRoom", part: "hat" },
      look: BARE,
      house: HOUSE,
      visit: undefined,
      undo: {
        look: stepsOf(UNDO_DEPTH),
        rooms: recordOf(ROOM_IDS, () => stepsOf(UNDO_DEPTH)),
      },
      progress: { stars: {}, woven: undefined },
      album: [],
      welcomed: false,
    });
  });
});

describe("act", () => {
  describe("a tile", () => {
    it("puts a thing on, keeping a step for Undo and saying what it did to the wishes", () => {
      const game = gameOf({});

      expect(act(game, { kind: "thing", id: "beanie" }, FREE)).toEqual({
        game: {
          ...game,
          look: lookOf({ hat: "beanie" }),
          undo: { ...game.undo, look: withStep(game.undo.look, game.look) },
        },
        change: {
          kind: "wear",
          slot: "hat",
          was: undefined,
          is: { id: "beanie" },
          wishes: NO_TURN,
        },
      });
    });

    it("says what the visit's rules say a change did to its wishes, from the look before to the look after", () => {
      const granted: WishTurn = { ticked: [0], unticked: [], minded: false };
      const turns: (readonly [Look, Look])[] = [];
      const rules: TapRules = {
        ...FREE,
        turn: (was, is) => {
          turns.push([was, is]);
          return granted;
        },
      };

      const tapped = act(gameOf({}), { kind: "thing", id: "crown" }, rules);

      expect(tapped?.change).toMatchObject({ wishes: granted });
      expect(turns).toEqual([[lookOf({}), lookOf({ hat: "crown" })]]);
    });

    it.each([
      [{ kind: "cut", id: "mohawk" }, { cut: "mohawk" }, "cut"],
      [{ kind: "dye", id: "gold" }, { dye: "gold" }, "dye"],
      [{ kind: "pattern", id: "spots" }, { pattern: "spots" }, "pattern"],
      [{ kind: "charge", id: 3 }, { charge: 3 }, "charge"],
      [{ kind: "backdrop", id: "space" }, { backdrop: "space" }, "backdrop"],
      [
        { kind: "backdrop", id: "room:bath" },
        { backdrop: "room:bath" },
        "backdrop",
      ],
      [{ kind: "thing", id: "star" }, { clingers: ["star"] }, "cling"],
    ] as const)("plays %j", (tap, look, kind) => {
      const tapped = act(gameOf({}), tap, FREE);

      expect(tapped?.game.look).toEqual(lookOf(look));
      expect(tapped?.change.kind).toBe(kind);
    });

    it("changes nothing where the fur has what the tile puts on", () => {
      expect(
        act(gameOf({ cut: "curly" }), { kind: "cut", id: "curly" }, FREE),
      ).toBeNull();
    });

    it.each([
      [{ kind: "thing", id: "crown" }, "crown"],
      [{ kind: "cut", id: "mohawk" }, "cut:mohawk"],
      [{ kind: "pattern", id: "spots" }, "pattern:spots"],
      [{ kind: "backdrop", id: "space" }, "backdrop:space"],
    ] as const)(
      "refuses %j while it is locked, the game as it was",
      (tap, tile) => {
        const game = gameOf({});

        expect(act(game, tap, lacking(tile))).toEqual({
          game,
          change: { kind: "refused", refusal: { why: "locked" } },
        });
      },
    );

    it("refuses a thing worn while it is locked, as the request it came with left it", () => {
      const game = gameOf({ glasses: "monocle" }, "glasses");

      expect(
        act(game, { kind: "thing", id: "monocle" }, lacking("monocle"))?.change,
      ).toEqual({ kind: "refused", refusal: { why: "locked" } });
    });

    it.each([
      [{ kind: "backdrop", id: "room:loomRoom" }, "backdrop"],
      [{ kind: "dye", id: "lime" }, "dye"],
      [{ kind: "charge", id: 0 }, "charge"],
    ] as const)("never locks %j", (tap, kind) => {
      const rules = { ...FREE, owned: new Set<WardrobeId>() };

      expect(act(gameOf({}), tap, rules)?.change.kind).toBe(kind);
    });

    it("refuses a clinger with every place in the fur filled, keeping no step", () => {
      const game = gameOf({
        clingers: [
          "daisy",
          "leaf",
          "ladybug",
          "star",
          "moon",
          "bow",
          "button",
          "shell",
        ],
      });

      expect(act(game, { kind: "thing", id: "heart" }, FREE)).toEqual({
        game,
        change: { kind: "refused", refusal: { why: "clingersFull" } },
      });
    });
  });

  describe("a request's keeps", () => {
    it.each([
      [{ kind: "thing", id: "crown" }, "hat"],
      [{ kind: "thing", id: "partyHat" }, "hat"],
      [{ kind: "cut", id: "mohawk" }, "fur"],
      [{ kind: "dye", id: "gold" }, "fur"],
      [{ kind: "pattern", id: "spots" }, "fur"],
      [{ kind: "charge", id: 3 }, "fur"],
      [{ kind: "step" }, "fur"],
      [{ kind: "hold" }, "fur"],
    ] as const)(
      "refuse %j where the request keeps its %s, the game as it was",
      (tap, kept) => {
        const game = gameOf({ hat: "partyHat" });

        expect(act(game, tap, keeping(kept))).toEqual({
          game,
          change: { kind: "refused", refusal: { why: "kept", kept } },
        });
      },
    );

    it.each([
      ["hat", { kind: "nothing" }, "hat"],
      ["hat", { kind: "swatch", dye: "teal" }, "hat"],
      ["pattern", { kind: "swatch", dye: "teal" }, "fur"],
    ] as const)(
      "refuse on the %s shelf %j where the request keeps its %s",
      (part, tap, kept) => {
        const game = gameOf({ hat: "partyHat", pattern: "tips" }, part);

        expect(act(game, tap, keeping(kept))?.change).toEqual({
          kind: "refused",
          refusal: { why: "kept", kept },
        });
      },
    );

    it("refuse a locked tile as locked, before what the request keeps", () => {
      const rules = { ...keeping("hat"), owned: new Set<WardrobeId>() };

      expect(
        act(gameOf({}), { kind: "thing", id: "crown" }, rules)?.change,
      ).toEqual({
        kind: "refused",
        refusal: { why: "locked" },
      });
    });

    it("let by a tap on a shelf the request doesn't keep", () => {
      const tapped = act(
        gameOf({ hat: "partyHat" }),
        { kind: "thing", id: "scarf" },
        keeping("hat", "fur"),
      );

      expect(tapped?.game.look).toEqual(
        lookOf({ hat: "partyHat", neck: "scarf" }),
      );
    });
  });

  describe("the open shelf", () => {
    it("empties its slot with Nothing", () => {
      const tapped = act(
        gameOf({ neck: "scarf" }, "neck"),
        { kind: "nothing" },
        FREE,
      );

      expect(tapped?.game.look).toEqual(lookOf({}));
    });

    it.each(["clingers", "cut", "backdrop"] as const)(
      "has no Nothing on the %s shelf",
      (part) => {
        expect(
          act(gameOf({ hat: "crown" }, part), { kind: "nothing" }, FREE),
        ).toBeNull();
      },
    );

    it("dyes what it has on with a swatch", () => {
      const tapped = act(
        gameOf({ seat: "cloud" }, "seat"),
        { kind: "swatch", dye: "pink" },
        FREE,
      );

      expect(tapped?.change).toEqual({
        kind: "dye",
        part: "seat",
        was: "cotton",
        is: "pink",
        wishes: NO_TURN,
      });
    });

    it("opens another part's shelf", () => {
      const game = gameOf({}, "hat");

      expect(act(game, { kind: "shelf", part: "clingers" }, FREE)).toEqual({
        game: { ...game, place: { kind: "dressingRoom", part: "clingers" } },
        change: { kind: "shelf", part: "clingers" },
      });
    });

    it("changes nothing for the shelf already open", () => {
      expect(
        act(gameOf({}, "neck"), { kind: "shelf", part: "neck" }, FREE),
      ).toBeNull();
    });
  });

  describe("the fuzzball", () => {
    it("shakes every clinger off", () => {
      const tapped = act(
        gameOf({ clingers: ["star", "moon"] }),
        { kind: "shake" },
        FREE,
      );

      expect(tapped?.game.look).toEqual(lookOf({}));
    });

    it("steps the charge up a level for Enter or C", () => {
      const tapped = act(gameOf({ charge: 2 }), { kind: "step" }, FREE);

      expect(tapped?.game.look.charge).toBe(3);
    });

    it("begins a hold from the charge it has, the game as it was", () => {
      const game = gameOf({ charge: 2 });

      expect(act(game, { kind: "hold" }, FREE)).toEqual({
        game,
        change: { kind: "hold", from: 2 },
      });
    });

    it("springs to the nearest level as a hold lets go", () => {
      const tapped = act(
        gameOf({ charge: 1 }),
        { kind: "letGo", reached: 2.6 },
        FREE,
      );

      expect(tapped?.change).toEqual({
        kind: "charge",
        was: 1,
        is: 3,
        wishes: NO_TURN,
      });
    });

    it("lets go at the charge it had where the hold reached no other level", () => {
      const game = gameOf({ charge: 1 });

      expect(act(game, { kind: "letGo", reached: 1.2 }, FREE)).toEqual({
        game,
        change: { kind: "letGo" },
      });
    });

    it("lets go with nothing changed where the request keeps the fur", () => {
      const game = gameOf({ charge: 1 });

      expect(act(game, { kind: "letGo", reached: 3 }, keeping("fur"))).toEqual({
        game,
        change: { kind: "letGo" },
      });
    });

    it("doesn't hop where the request keeps the fur, which refused the hold", () => {
      expect(act(gameOf({}), { kind: "hop" }, keeping("fur"))).toBeNull();
    });

    it("hops where it is tapped", () => {
      const game = gameOf({});

      expect(act(game, { kind: "hop" }, FREE)).toEqual({
        game,
        change: { kind: "hop" },
      });
    });
  });

  describe("Restart", () => {
    it("takes off what is worn and what clings, keeping a step for Undo", () => {
      const game = gameOf({ dye: "pink", hat: "crown", clingers: ["star"] });

      const tapped = act(game, { kind: "restart" }, FREE);

      expect(tapped?.game.look).toEqual(lookOf({ dye: "pink" }));
      expect(tapped?.game.undo.look.states).toEqual([game.look]);
    });

    it("puts a request's fuzzball back as it arrived", () => {
      const arrived = lookOf({ dye: "cocoa", hat: "partyHat" });
      const game: Game = {
        ...gameOf({ dye: "cocoa", hat: "partyHat", neck: "scarf" }),
        visit: { visit: "request:serious", arrived },
      };

      expect(act(game, { kind: "restart" }, keeping("hat"))?.game.look).toBe(
        arrived,
      );
    });
  });

  describe("Restart, with a guest in play", () => {
    it("undresses the fuzzball, as with no request", () => {
      const game: Game = {
        ...gameOf({ hat: "crown" }),
        visit: {
          visit: "guest:first-guest",
          arrived: lookOf({ hat: "nightcap" }),
        },
      };

      expect(act(game, { kind: "restart" }, FREE)?.game.look).toEqual(
        lookOf({}),
      );
    });
  });

  describe("Surprise me", () => {
    it("makes the look over from what is owned, by the random handed, keeping a step for Undo", () => {
      const game = gameOf({ hat: "crown", clingers: ["star"] });
      const owned = new Set(START.things);
      const rolled = surpriseLook(game.look, {
        owned: ownedByKind(owned),
        arrived: undefined,
        keeps: [],
        random: createRandom(13),
      });
      const rules: TapRules = { ...FREE, owned, random: createRandom(13) };

      const tapped = act(game, { kind: "surprise" }, rules);

      expect(tapped).toEqual({
        game: {
          ...game,
          look: rolled.look,
          undo: { ...game.undo, look: withStep(game.undo.look, game.look) },
        },
        change: { ...rolled.change, wishes: NO_TURN },
      });
    });

    it("makes over the look a request arrived in, leaving what it keeps as it came", () => {
      const arrived = lookOf({ cut: "fringe", dye: "lint", hat: "witchHat" });
      const game: Game = {
        ...gameOf({ cut: "mohawk", dye: "gold" }),
        visit: { visit: "request:witch", arrived },
      };

      const tapped = act(game, { kind: "surprise" }, keeping("fur", "hat"));

      expect(tapped?.game.look).toEqual(
        surpriseLook(game.look, {
          owned: ownedByKind(FREE.owned),
          arrived,
          keeps: ["fur", "hat"],
          random: () => 0.5,
        }).look,
      );
      expect(tapped?.game.look).toMatchObject({
        cut: "fringe",
        dye: "lint",
        hat: { id: "witchHat" },
      });
    });

    it("plays a roll that lands on the look shown, keeping a step for Undo, as the design does", () => {
      const shown = surpriseLook(BARE, {
        owned: ownedByKind(FREE.owned),
        arrived: undefined,
        keeps: [],
        random: () => 0.5,
      }).look;
      const game: Game = { ...gameOf({}), look: shown };

      const tapped = act(game, { kind: "surprise" }, FREE);

      expect(tapped?.game.undo.look.states).toEqual([shown]);
      expect(tapped?.change).toEqual({
        kind: "look",
        how: "surprise",
        was: shown,
        is: shown,
        wishes: NO_TURN,
      });
    });
  });

  describe("Undo", () => {
    it("steps the look back before its last change, keeping no step of its own", () => {
      const begun = gameOf({});
      const game = played(
        begun,
        { kind: "thing", id: "crown" },
        { kind: "thing", id: "scarf" },
      );

      const tapped = act(game, { kind: "undo" }, FREE);

      expect(tapped?.game).toEqual(
        played(begun, { kind: "thing", id: "crown" }),
      );
      expect(tapped?.change).toEqual({
        kind: "look",
        how: "undo",
        was: lookOf({ hat: "crown", neck: "scarf" }),
        is: lookOf({ hat: "crown" }),
        wishes: NO_TURN,
      });
    });

    it("steps back over Restart, to the look it started again", () => {
      const game = played(gameOf({ hat: "crown", clingers: ["star"] }), {
        kind: "restart",
      });

      expect(act(game, { kind: "undo" }, FREE)?.game.look).toEqual(
        lookOf({ hat: "crown", clingers: ["star"] }),
      );
    });

    it("steps back over Surprise me, to the look it made over", () => {
      const game = played(gameOf({ hat: "crown", clingers: ["star"] }), {
        kind: "surprise",
      });

      expect(act(game, { kind: "undo" }, FREE)?.game.look).toEqual(
        lookOf({ hat: "crown", clingers: ["star"] }),
      );
    });

    it("says what stepping back did to the wishes, from the look before to the look after", () => {
      const broken: WishTurn = { ticked: [], unticked: [1], minded: true };
      const turns: (readonly [Look, Look])[] = [];
      const rules: TapRules = {
        ...FREE,
        turn: (was, is) => {
          turns.push([was, is]);
          return broken;
        },
      };
      const game = played(gameOf({}), { kind: "thing", id: "crown" });

      const tapped = act(game, { kind: "undo" }, rules);

      expect(tapped?.change).toMatchObject({ wishes: broken });
      expect(turns).toEqual([[lookOf({ hat: "crown" }), lookOf({})]]);
    });

    it("changes nothing with no change to step back from", () => {
      expect(act(gameOf({ hat: "crown" }), { kind: "undo" }, FREE)).toBeNull();
    });
  });

  it("plays no tap of the dressing room's where the player is somewhere else", () => {
    const game: Game = { ...gameOf({}), place: { kind: "houseCard" } };

    expect(act(game, { kind: "thing", id: "crown" }, FREE)).toBeNull();
  });

  it("leaves the game it is handed as it was", () => {
    const game = gameOf({ hat: "crown", clingers: ["star"] }, "clingers");
    const before = structuredClone(game);

    act(game, { kind: "thing", id: "moon" }, FREE);
    act(game, { kind: "swatch", dye: "teal" }, FREE);
    act(game, { kind: "restart" }, FREE);
    act(game, { kind: "surprise" }, FREE);
    act(game, { kind: "shelf", part: "hat" }, FREE);

    expect(game).toEqual(before);
  });
});
