import { TestBed } from "@angular/core/testing";
import { createRandom } from "@fz/core/random";
import { NO_TURN } from "@fz/dress-up/rules/wishes";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { NOW } from "@fz/game-ui/stopwatch";
import { AnnouncerService } from "@fz/ui/announcer";
import { act, gameBegun } from "../../rules/game/act";
import type { Change } from "../../rules/game/change";
import type { Game } from "../../rules/game/game";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import { type ShortLook, lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { type TapMore, tapOn } from "../../testing/taps";
import { playing } from "../../testing/visits";
import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import type { Motion } from "../../view/moment/less_motion";
import type { Moment } from "../../view/moment/moment";
import { momentOf } from "../../view/moment/moment_of";
import { DebugService } from "../debug/debug.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { GameService, TAP_MOST_MS } from "./game.service";
import { SettingsService } from "./settings.service";
import { VIEW_KIT } from "./view_kit";
import { ViewKitService } from "./view_kit.service";

/** The seed of the random Surprise me draws from in a spec's game. */
const SEED = 7;

/** Says whether the view's parts have arrived for a spec's game, or are still loading. */
type KitState = "arrived" | "loading";

/** Returns the game service, the view's parts arrived unless a spec says they are still loading, in full motion unless a spec asks for less, Surprise me drawing from a seeded random, and a hold and a visit's result timed by the spec's clock. */
async function gameIn(
  kit: KitState = "arrived",
  motion: Motion = "full",
): Promise<GameService> {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: LOAD_VIEW_KIT,
        useValue: () =>
          kit === "arrived"
            ? Promise.resolve(VIEW_KIT)
            : new Promise<never>(() => undefined),
      },
      { provide: GAME_RANDOM, useValue: createRandom(SEED) },
      { provide: NOW, useValue: () => clockMs },
    ],
  });
  TestBed.inject(SettingsService).update({ lessMotion: motion === "less" });
  const game = TestBed.inject(GameService);
  if (kit === "arrived") await TestBed.inject(ViewKitService).arrived;
  return game;
}

/** Returns the moment a change plays as in the dressing room, from a look to another, written short, tapped where a spec says, in a motion. */
function momentFrom(
  change: Change,
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
  motion: Motion = "full",
): Moment {
  return momentOf(change, tapOn(was, is, more), FEEL, motion);
}

/** Returns what the announcer last said. */
function said(): string {
  return TestBed.inject(AnnouncerService).message();
}

/** The time on the clock a spec's game times a hold and a visit's result by, in milliseconds, which stands still until a spec moves it. */
let clockMs = 0;

/** Stands the clock a spec's game times a hold and a visit's result by at a time, in milliseconds, and returns a way to move it on. */
function clockAt(ms: number): { set: (to: number) => void } {
  clockMs = ms;
  return {
    set: (to) => {
      clockMs = to;
    },
  };
}

/** A game in the parlor, its steps for Undo begun afresh, as going into a room begins them. */
const IN_PARLOR: Game = {
  ...gameBegun(NEW_HOUSE),
  place: { kind: "room", room: "parlor", part: "big" },
};

/** A game with the request that won't have its fur touched in play. */
const FUR_KEPT: Game = playing("request:dont-touch-the-fur");

describe("GameService", () => {
  it("begins in the dressing room with the plain fuzzball, the hats' shelf open", async () => {
    const game = await gameIn();

    expect(game.game()).toStrictEqual(gameBegun(NEW_HOUSE));
  });

  it("plays a tap through the rules once, keeping the game it leads to", async () => {
    const game = await gameIn();

    game.play({ kind: "step" });

    expect(game.game().look.charge).toBe(2);
  });

  it("hands the stage the moment a tap's change plays as", async () => {
    const game = await gameIn();

    game.play({ kind: "step" });

    expect(game.moment()).toStrictEqual(
      momentFrom(
        { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
        {},
        { charge: 2 },
      ),
    );
  });

  it("says the last tap played, its change, its moment and when, on the game's clock", async () => {
    const game = await gameIn();
    clockAt(1200);

    game.play({ kind: "step" });

    expect(game.lastPlayed()).toStrictEqual({
      change: { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
      moment: game.moment(),
      atMs: 1200,
    });
  });

  it("cheers a wish a tap grants, ringing its bell, as the visit in play judges it", async () => {
    const game = await gameIn();
    game.play({ kind: "visit", visit: "request:first-customer" });

    game.play({ kind: "thing", id: "crown" });

    expect(game.moment()?.cues).toContainEqual(
      expect.objectContaining({ kind: "play", sound: "wish-1" }),
    );
  });

  it("has the visitor mind a thing it won't wear, which stays on, its wish broken", async () => {
    const game = await gameIn();
    game.takeUp({
      ...playing("request:nothing-silly"),
      look: lookOf({ hat: "crown" }),
    });

    game.play({ kind: "thing", id: "mustache" });

    expect([
      game.game().look.face?.id,
      game
        .moment()
        ?.cues.some((cue) => cue.kind === "play" && cue.sound === "dislike"),
    ]).toEqual(["mustache", true]);
  });

  it("cheers a guest's wish a thing put in the guest room grants, ringing its bell", async () => {
    const game = await gameIn();
    game.takeUp(playing("guest:first-guest"));

    game.play({ kind: "roomThing", id: "bed" });

    expect(game.moment()?.cues).toContainEqual(
      expect.objectContaining({ kind: "play", sound: "wish-1" }),
    );
  });

  it("has the guest mind a thing it minds, which stays in the room", async () => {
    const game = await gameIn();
    game.takeUp(playing("guest:team-colors"));

    game.play({ kind: "roomThing", id: "tapestry" });

    expect([
      game.game().house[GUEST_ROOM].hanging?.id,
      game
        .moment()
        ?.cues.some((cue) => cue.kind === "play" && cue.sound === "dislike"),
    ]).toEqual(["tapestry", true]);
  });

  it("builds the moment at the feel the debug menu tuned", async () => {
    const game = await gameIn();
    TestBed.inject(DebugService).tuningFrom(FEEL).tune("chargeMs", 560);

    game.play({ kind: "step" });

    expect(game.moment()).toStrictEqual(
      momentOf(
        { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
        tapOn({}, { charge: 2 }),
        { ...FEEL, chargeMs: 560 },
        "full",
      ),
    );
  });

  it("puts on a gift to come where the debug menu owns everything", async () => {
    const game = await gameIn();
    TestBed.inject(DebugService).ownEverything(true);

    game.play({ kind: "thing", id: "nightcap" });

    expect(game.game().look.hat).toEqual({ id: "nightcap" });
  });

  it("builds the moment with Less motion where the player asks for less", async () => {
    const game = await gameIn("arrived", "less");

    game.play({ kind: "step" });

    expect(game.moment()).toStrictEqual(
      momentFrom(
        { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
        {},
        { charge: 2 },
        {},
        "less",
      ),
    );
  });

  it("has a thing put on fly from the tile tapped", async () => {
    const game = await gameIn();

    game.play({ kind: "thing", id: "crown" }, [40, 300]);

    expect(game.moment()).toStrictEqual(
      momentFrom(
        {
          kind: "wear",
          slot: "hat",
          was: undefined,
          is: { id: "crown" },
          wishes: NO_TURN,
        },
        {},
        { hat: "crown" },
        { tile: [40, 300] },
      ),
    );
  });

  it("hands the stage the decor of the room being decorated", async () => {
    const game = await gameIn();
    game.takeUp(IN_PARLOR);

    game.play({ kind: "restart" });

    const decor = NEW_HOUSE.parlor;
    const bare = decorOf({ walls: decor.walls, floor: decor.floor });
    expect(game.moment()?.shows[0].decor).toStrictEqual(bare);
  });

  it("plays a tap with no moment while the view's parts load", async () => {
    const game = await gameIn("loading");

    game.play({ kind: "step" });

    expect([game.game().look.charge, game.moment()]).toEqual([2, null]);
  });

  it("says the change", async () => {
    const game = await gameIn();

    game.play({ kind: "step" });

    expect(said()).toBe("Static: Fluffy.");
  });

  it("says the change, then what it turned of the visit's wishes", async () => {
    const game = await gameIn();
    game.takeUp(playing("request:first-customer"));

    game.play({ kind: "thing", id: "beanie" });

    expect(said()).toBe("Beanie on. A hat: granted. 1 of 3.");
  });

  it("says a thing put in the guest room, then what it turned of the guest's wishes", async () => {
    const game = await gameIn();
    game.takeUp(playing("guest:first-guest"));

    game.play({ kind: "roomThing", id: "bed" });

    expect(said()).toBe("Bed in. A bed: granted. 1 of 3.");
  });

  it("says nothing of a hop, which changes nothing", async () => {
    const game = await gameIn();

    game.play({ kind: "hop" });

    expect(said()).toBe("");
  });

  it("changes nothing for a tap the rules play as nothing", async () => {
    const game = await gameIn();
    const begun = game.game();

    game.play({ kind: "undo" });

    expect([game.game(), game.moment()]).toEqual([begun, null]);
  });

  it("draws Surprise me from the game's random", async () => {
    const game = await gameIn();

    game.play({ kind: "surprise" });

    const begun = gameBegun(NEW_HOUSE);
    const rules = tapRulesOf(begun, createRandom(SEED));
    const drawn = act(begun, { kind: "surprise" }, rules)?.game.look;
    expect(game.game().look).toStrictEqual(drawn);
  });

  describe("a change that moves nothing on the stage", () => {
    it("leaves the moment playing, so a thing put on lands as a tab opens", async () => {
      const game = await gameIn();
      game.play({ kind: "thing", id: "crown" });
      const flying = game.moment();

      game.play({ kind: "shelf", part: "glasses" });

      expect(game.moment()).toBe(flying);
    });

    it("leaves the fur charging as a tab opens during a hold", async () => {
      const game = await gameIn();
      clockAt(0);
      game.hold();
      const charging = game.moment();

      game.play({ kind: "shelf", part: "glasses" });

      expect(game.moment()).toBe(charging);
    });

    it("hands the stage its moment as an aside, the tab's sound heard beside the moment playing", async () => {
      const game = await gameIn();
      game.play({ kind: "thing", id: "crown" });

      game.play({ kind: "shelf", part: "glasses" });

      const crowned = { look: lookOf({ hat: "crown" }), decor: undefined };
      const stage = { ...tapOn({}, {}), was: crowned, is: crowned };
      expect(game.aside()).toStrictEqual(
        momentOf({ kind: "shelf", part: "glasses" }, stage, FEEL, "full"),
      );
    });

    it.each([
      ["the dressing room", gameBegun(NEW_HOUSE)],
      ["a room", IN_PARLOR],
    ])(
      "sounds nothing as the player goes back to %s from a house card never shown, whose failure the page says",
      async (_, opened) => {
        const game = await gameIn();
        game.takeUp(opened);
        game.play({ kind: "house" });

        game.play({ kind: "unshown" });

        expect(game.aside()?.cues).toEqual([]);
      },
    );

    it("hands the stage no aside for a change that moves it", async () => {
      const game = await gameIn();

      game.play({ kind: "thing", id: "crown" });

      expect(game.aside()).toBeNull();
    });
  });

  describe("a press of the page's own", () => {
    it("is heard as an aside, beside the moment playing", async () => {
      const game = await gameIn();
      game.play({ kind: "thing", id: "crown" });
      const flying = game.moment();

      game.soundPress("page");

      const crowned = { look: lookOf({ hat: "crown" }), decor: undefined };
      expect([game.moment(), game.aside()]).toStrictEqual([
        flying,
        stillMoment(crowned, FEEL, "page"),
      ]);
    });

    it("is heard not at all while the view's parts load", async () => {
      const game = await gameIn("loading");

      game.soundPress("button");

      expect(game.aside()).toBeNull();
    });
  });

  describe("what stands on the stage", () => {
    it("is the look on its backdrop in the dressing room, with the house", async () => {
      const game = await gameIn();

      game.play({ kind: "thing", id: "crown" });

      expect(game.onStage()).toStrictEqual({
        kind: "look",
        look: lookOf({ hat: "crown" }),
        house: NEW_HOUSE,
      });
    });

    it("is the fuzzball standing in the room being decorated", async () => {
      const game = await gameIn();

      game.takeUp(IN_PARLOR);

      expect(game.onStage()).toStrictEqual({
        kind: "room",
        room: "parlor",
        decor: NEW_HOUSE.parlor,
        look: BARE,
      });
    });

    it("is the room the house card was opened in, under the card", async () => {
      const game = await gameIn();
      game.takeUp(IN_PARLOR);

      game.play({ kind: "house" });

      expect(game.onStage()).toStrictEqual({
        kind: "room",
        room: "parlor",
        decor: NEW_HOUSE.parlor,
        look: BARE,
      });
    });

    it("hands the stage no move to play where the house card opens over the stage as it was, sounding it beside", async () => {
      const game = await gameIn();

      game.play({ kind: "house" });

      expect([game.moment(), game.aside()?.cues]).toEqual([
        null,
        [{ kind: "play", sound: "house", atMs: 0 }],
      ]);
    });
  });

  describe("Undo", () => {
    it("has nothing to go back through as a game begins", async () => {
      const game = await gameIn();

      expect(game.canUndo()).toBe(false);
    });

    it("has a step once the look has changed", async () => {
      const game = await gameIn();

      game.play({ kind: "step" });

      expect(game.canUndo()).toBe(true);
    });

    it("goes back through the room's steps in a room, not the look's", async () => {
      const game = await gameIn();
      game.play({ kind: "step" });

      game.takeUp({ ...game.game(), place: IN_PARLOR.place });

      expect(game.canUndo()).toBe(false);
    });

    it("has nothing to go back through at the house card", async () => {
      const game = await gameIn();
      game.play({ kind: "step" });

      game.play({ kind: "house" });

      expect(game.canUndo()).toBe(false);
    });

    it("has nothing to go back through at the front door", async () => {
      const game = await gameIn();
      game.play({ kind: "step" });

      game.takeUp({ ...game.game(), place: { kind: "frontDoor" } });

      expect(game.canUndo()).toBe(false);
    });
  });

  describe("a hold", () => {
    it("charges the fur as the finger stays down", async () => {
      const game = await gameIn();
      clockAt(0);

      game.hold();

      expect(game.moment()).toStrictEqual(
        momentFrom({ kind: "hold", from: 1 }, {}, {}),
      );
    });

    it("hops the fuzzball where the finger lifts soon enough to be a tap", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(TAP_MOST_MS);
      game.letGo();

      const held = 1 + TAP_MOST_MS / FEEL.holdALevelMs;
      expect([game.game().look.charge, game.moment()]).toStrictEqual([
        1,
        momentFrom({ kind: "hop" }, {}, {}, { held }),
      ]);
    });

    it.each([
      [500, 2, "Static: Fluffy."],
      [2000, 3, "Static: Frizzy."],
      [FEEL.holdMostMs * 2, 3, "Static: Frizzy."],
    ])(
      "springs the fur to the level nearest the one a hold of %i ms reached",
      async (heldMs, charge, words) => {
        const game = await gameIn();
        const clock = clockAt(0);
        game.hold();

        clock.set(heldMs);
        game.letGo();

        expect([game.game().look.charge, said()]).toEqual([charge, words]);
      },
    );

    it("plays the fur springing from the charge the hold reached", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(500);
      game.letGo();

      const held = 1 + 500 / FEEL.holdALevelMs;
      expect(game.moment()).toStrictEqual(
        momentFrom(
          { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
          {},
          { charge: 2 },
          { held },
        ),
      );
    });

    it("leaves the fur as it was where the touch on it is taken away", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(500);
      game.cancelHold();

      const held = 1 + 500 / FEEL.holdALevelMs;
      expect([game.game().look.charge, game.moment()]).toStrictEqual([
        1,
        momentFrom({ kind: "letGo" }, {}, {}, { held }),
      ]);
    });

    it("leaves the fur as it was where the stage played no charging", async () => {
      const game = await gameIn("loading");
      const clock = clockAt(0);
      game.hold();

      clock.set(2000);
      game.letGo();

      expect(game.game().look.charge).toBe(1);
    });

    it("is refused where the request in play keeps the fur, so a lift does nothing", async () => {
      const game = await gameIn();
      game.takeUp(FUR_KEPT);
      const clock = clockAt(0);
      game.hold();
      const refused = game.moment();

      clock.set(2000);
      game.letGo();

      expect([game.game().look.charge, game.moment()]).toEqual([1, refused]);
    });

    it.each([50, 2000])(
      "hops the fuzzball in a room, where static isn't charged, for a press of %i ms",
      async (heldMs) => {
        const game = await gameIn();
        game.takeUp(IN_PARLOR);
        const clock = clockAt(0);
        game.hold();

        clock.set(heldMs);
        game.letGo();

        const standing = { look: BARE, decor: NEW_HOUSE.parlor };
        const stage = { ...tapOn({}, {}), was: standing, is: standing };
        expect(game.moment()).toStrictEqual(
          momentOf({ kind: "hop" }, stage, FEEL, "full"),
        );
      },
    );

    it("plays nothing in a room as the touch on the fuzzball is taken away", async () => {
      const game = await gameIn();
      game.takeUp(IN_PARLOR);
      clockAt(0);
      game.hold();

      game.cancelHold();

      expect([game.game(), game.moment()]).toEqual([IN_PARLOR, null]);
    });

    it("is let go of as House takes the player to the house card, the fur springing from the charge it reached", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(500);
      game.play({ kind: "house" });

      const held = 1 + 500 / FEEL.holdALevelMs;
      expect([game.game().place.kind, game.moment()]).toStrictEqual([
        "houseCard",
        momentFrom(
          { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
          {},
          { charge: 2 },
          { held },
        ),
      ]);
    });

    it("takes a press only while no finger holds it", async () => {
      const game = await gameIn();

      const taken = [game.hold(), game.hold()];

      expect(taken).toEqual([true, false]);
    });

    it("keeps the first finger's hold while it is held again", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(400);
      game.hold();
      clock.set(1000);
      game.letGo();

      expect(game.game().look.charge).toBe(3);
    });

    it.each([
      ["a lift", "letGo"],
      ["a touch taken away", "cancelHold"],
    ] as const)("plays nothing for %s with no hold", async (_, lift) => {
      const game = await gameIn();

      game[lift]();

      expect([game.game(), game.moment()]).toEqual([
        gameBegun(NEW_HOUSE),
        null,
      ]);
    });
  });

  describe("a visit done", () => {
    it("plays no tap until its result rises over the room", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });
      const done = game.game();

      clock.set(FEEL.cardAfterMs - 1);
      game.play({ kind: "thing", id: "crown" });

      expect(game.game()).toBe(done);
    });

    it("takes no hold until its result rises over the room", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });

      clock.set(FEEL.cardAfterMs - 1);
      const took = game.hold();

      expect(took).toBe(false);
    });

    it("lets go of a hold held through it to nothing, the look as it was judged", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.hold();
      game.play({ kind: "done" });
      const done = game.game();

      clock.set(FEEL.cardAfterMs + 1000);
      game.letGo();

      expect(game.game()).toBe(done);
    });

    it("plays taps where the clock is set back before it", async () => {
      const game = await gameIn();
      const clock = clockAt(10_000);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });

      clock.set(5000);
      game.play({ kind: "thing", id: "crown" });

      expect(game.game().look.hat?.id).toBe("crown");
    });

    it("plays taps again as its result rises", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });

      clock.set(FEEL.cardAfterMs);
      game.play({ kind: "thing", id: "crown" });

      expect(game.game().look.hat?.id).toBe("crown");
    });

    it("plays taps at once with Less motion, its result shown at once", async () => {
      const game = await gameIn("arrived", "less");
      clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });

      game.play({ kind: "thing", id: "crown" });

      expect(game.game().look.hat?.id).toBe("crown");
    });

    it("plays taps at once in a game taken up after it", async () => {
      const game = await gameIn();
      clockAt(0);
      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "done" });

      game.takeUp(playing("request:first-customer"));
      game.play({ kind: "thing", id: "crown" });

      expect(game.game().look.hat?.id).toBe("crown");
    });
  });

  describe("looking away", () => {
    it("lets go of a hold, springing the fur as a lifted finger does", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      clock.set(500);
      game.lookAway();

      expect(game.game().look.charge).toBe(2);
    });

    it("lands the moment playing at once", async () => {
      const game = await gameIn();
      game.play({ kind: "surprise" });

      game.lookAway();

      const { look } = game.game();
      expect(game.moment()).toStrictEqual(
        stillMoment({ look, decor: undefined }, FEEL),
      );
    });

    it("plays no moment while the view's parts load", async () => {
      const game = await gameIn("loading");

      game.lookAway();

      expect(game.moment()).toBeNull();
    });
  });

  describe("a game taken up", () => {
    it("is the game in play, at rest", async () => {
      const game = await gameIn();
      game.play({ kind: "step" });

      game.takeUp(IN_PARLOR);

      expect([game.game(), game.moment()]).toEqual([IN_PARLOR, null]);
    });

    it("hands the stage no aside of the game before", async () => {
      const game = await gameIn();
      game.play({ kind: "shelf", part: "glasses" });

      game.takeUp(IN_PARLOR);

      expect(game.aside()).toBeNull();
    });

    it("has played no tap", async () => {
      const game = await gameIn();
      game.play({ kind: "step" });

      game.takeUp(IN_PARLOR);

      expect(game.lastPlayed()).toBeNull();
    });

    it("lets go of a hold, which no finger lifting ends", async () => {
      const game = await gameIn();
      const clock = clockAt(0);
      game.hold();

      game.takeUp(gameBegun(NEW_HOUSE));
      clock.set(2000);
      game.letGo();

      expect(game.game().look.charge).toBe(1);
    });
  });

  describe("a new game", () => {
    it("begins as a game begins, at rest", async () => {
      const game = await gameIn();
      game.takeUp(IN_PARLOR);
      game.play({ kind: "step" });

      game.newGame();

      expect([game.game(), game.moment()]).toEqual([
        gameBegun(NEW_HOUSE),
        null,
      ]);
    });
  });
});
