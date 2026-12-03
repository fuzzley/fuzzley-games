import { withStep } from "@fz/core/undo";
import type { WishTurn } from "@fz/dress-up/rules/wishes";
import { lookOf } from "../../testing/looks";
import { ROOM_THING_IDS } from "../catalog/room_things";
import { WARDROBE_IDS } from "../catalog/wardrobe";
import { NEW_HOUSE } from "../house/new_house";
import { ALBUM_MOST } from "../look/album";
import { BARE, type Look } from "../look/look";
import { NO_WISHES, type TapRules, act, gameBegun } from "./act";
import { isLooksTap } from "./act_looks";
import type { Game, Place } from "./game";

/** The rules of a player who owns everything, with no visit in play. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_WISHES,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_WISHES,
};

/** A look kept first, in a beanie. */
const BEANIE = lookOf({ hat: "beanie" });

/** A look kept next, gold in a crown. */
const CROWN = lookOf({ dye: "gold", hat: "crown" });

/** The look on the stage, in round glasses. */
const SPECS = lookOf({ glasses: "roundSpecs" });

/** The parlor, its rug's shelf open. */
const IN_THE_PARLOR: Place = { kind: "room", room: "parlor", part: "rug" };

/** A game in the dressing room, the fuzzball in round glasses, 2 looks kept, oldest first. */
const KEPT: Game = {
  ...gameBegun(NEW_HOUSE),
  look: SPECS,
  album: [BEANIE, CROWN],
};

/** Returns a game with as many looks kept as the album keeps at most. */
function albumFull(): Game {
  return { ...KEPT, album: Array.from({ length: ALBUM_MOST }, () => BEANIE) };
}

describe("isLooksTap", () => {
  it.each(["keep", "wearKept", "deleteKept", "picture"])(
    "holds for %s",
    (kind) => {
      expect(isLooksTap({ kind })).toBe(true);
    },
  );

  it.each(["thing", "shelf", "toString"])("doesn't hold for %s", (kind) => {
    expect(isLooksTap({ kind })).toBe(false);
  });
});

describe("act, on the album", () => {
  describe("Keep this look", () => {
    it("keeps the look shown as the album's newest", () => {
      expect(act(KEPT, { kind: "keep" }, FREE)).toEqual({
        game: { ...KEPT, album: [BEANIE, CROWN, SPECS] },
        change: { kind: "kept" },
      });
    });

    it("refuses a look where the album keeps the most it may, the game as it was", () => {
      const full = albumFull();

      expect(act(full, { kind: "keep" }, FREE)).toEqual({
        game: full,
        change: { kind: "refused", refusal: { why: "albumFull" } },
      });
    });
  });

  describe("a look kept", () => {
    it("puts it on again, the whole look changed at once, keeping a step for Undo", () => {
      expect(act(KEPT, { kind: "wearKept", at: 1 }, FREE)).toEqual({
        game: {
          ...KEPT,
          look: CROWN,
          undo: { ...KEPT.undo, look: withStep(KEPT.undo.look, SPECS) },
        },
        change: {
          kind: "look",
          how: "album",
          was: SPECS,
          is: CROWN,
          wishes: NO_WISHES,
        },
      });
    });

    it("says what the visit's rules say it did to the wishes, from the look shown to the look kept", () => {
      const granted: WishTurn = { ticked: [1], unticked: [], minded: false };
      const turns: (readonly [Look, Look])[] = [];
      const rules: TapRules = {
        ...FREE,
        turn: (was, is) => {
          turns.push([was, is]);
          return granted;
        },
      };

      const tapped = act(KEPT, { kind: "wearKept", at: 0 }, rules);

      expect(tapped?.change).toMatchObject({ wishes: granted });
      expect(turns).toEqual([[SPECS, BEANIE]]);
    });

    it.each([-1, 2, 0.5])(
      "changes nothing at %d, where the album holds none",
      (at) => {
        expect(act(KEPT, { kind: "wearKept", at }, FREE)).toBeNull();
      },
    );

    it("changes nothing while a request is in play, which keeps the look it is judged on", () => {
      const game: Game = {
        ...KEPT,
        visit: { visit: "request:first-customer", arrived: BARE },
      };

      expect(act(game, { kind: "wearKept", at: 0 }, FREE)).toBeNull();
    });

    it("puts it on while a guest stays, whose room is judged", () => {
      const game: Game = {
        ...KEPT,
        visit: { visit: "guest:first-guest", arrived: BARE },
      };

      expect(act(game, { kind: "wearKept", at: 0 }, FREE)?.game.look).toBe(
        BEANIE,
      );
    });
  });

  describe("a look deleted", () => {
    it("deletes the look at its place, keeping the rest in order", () => {
      expect(act(KEPT, { kind: "deleteKept", at: 0 }, FREE)).toEqual({
        game: { ...KEPT, album: [CROWN] },
        change: { kind: "deleted" },
      });
    });

    it("changes nothing where the album holds no look at that place", () => {
      expect(act(KEPT, { kind: "deleteKept", at: 2 }, FREE)).toBeNull();
    });
  });

  describe("Picture", () => {
    it("takes a picture of the stage at rest, the game as it was", () => {
      expect(act(KEPT, { kind: "picture" }, FREE)).toEqual({
        game: KEPT,
        change: { kind: "picture" },
      });
    });

    it("takes one with a request in play, the request as it was", () => {
      const game: Game = {
        ...KEPT,
        visit: { visit: "request:first-customer", arrived: BARE },
      };

      expect(act(game, { kind: "picture" }, FREE)?.game).toBe(game);
    });

    it("takes one in a room, the fuzzball standing in it, the game as it was", () => {
      const game: Game = { ...KEPT, place: IN_THE_PARLOR };

      expect(act(game, { kind: "picture" }, FREE)).toEqual({
        game,
        change: { kind: "picture" },
      });
    });

    it.each<Place>([
      { kind: "houseCard", over: IN_THE_PARLOR },
      { kind: "frontDoor" },
    ])("takes none at $kind, a card over the stage", (place) => {
      expect(act({ ...KEPT, place }, { kind: "picture" }, FREE)).toBeNull();
    });
  });

  it.each<Place>([IN_THE_PARLOR, { kind: "houseCard" }, { kind: "frontDoor" }])(
    "changes nothing in the album away from the dressing room, at $kind",
    (place) => {
      const game: Game = { ...KEPT, place };

      expect([
        act(game, { kind: "keep" }, FREE),
        act(game, { kind: "wearKept", at: 0 }, FREE),
        act(game, { kind: "deleteKept", at: 0 }, FREE),
      ]).toEqual([null, null, null]);
    },
  );
});
