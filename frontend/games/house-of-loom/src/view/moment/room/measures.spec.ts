import { ROOMS } from "../../../rules/catalog/rooms";
import { SPOT_IDS } from "../../../rules/catalog/spots";
import type { Change } from "../../../rules/game/change";
import { NO_TURN } from "../../../rules/judge/judged";
import {
  ANSWERING_THINGS,
  type ShortDecor,
  decorOf,
} from "../../../testing/rooms";
import { dressedUpIn, tapIn } from "../../../testing/taps";
import type { StageAtTap } from "../build";
import {
  type EffectsFrame,
  POOLS,
  effectsFor,
  sampleEffects,
} from "../effects";
import { FEEL } from "../feel";
import { MOTIONS } from "../less_motion";
import type { Moment } from "../moment";
import { momentOf } from "../moment_of";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** A bare room: its walls and floor alone. */
const BARE: ShortDecor = { walls: "paint", floor: "boards" };

/** A wish ticked by a change. */
const A_WISH = { ticked: [1], unticked: [], minded: false } as const;

/** Describes a tap in a room: what it changed, and the stage as it landed. */
interface Tap {
  readonly name: string;
  readonly change: Change;
  readonly stage: StageAtTap;
}

/** Returns a tap in a room by its name, the parlor shown. */
function tap(name: string, change: Change, stage = tapIn(PARLOR, PARLOR)): Tap {
  return { name, change, stage };
}

/** Every kind of tap in a room that plays a moment: a thing put in or taken out of each spot, each spot's thing dyed, a whole room made over, each thing that answers, a hop and Dress up. */
const ROOM_TAPS: readonly Tap[] = [
  ...SPOT_IDS.map((spot) =>
    tap(`a thing put in ${spot}`, {
      kind: "place",
      room: "parlor",
      spot,
      was: undefined,
      is: PARLOR[spot],
      wishes: A_WISH,
    }),
  ),
  tap("a thing taken out", {
    kind: "place",
    room: "parlor",
    spot: "big",
    was: { id: "sofa" },
    is: undefined,
    wishes: NO_TURN,
  }),
  ...SPOT_IDS.map((spot) =>
    tap(`${spot} dyed`, {
      kind: "tint",
      room: "parlor",
      spot,
      was: "teal",
      is: "coral",
      wishes: NO_TURN,
    }),
  ),
  ...(["surprise", "restart", "undo"] as const).map((how) =>
    tap(
      `the room made over by ${how}`,
      {
        kind: "decor",
        how,
        room: "parlor",
        was: decorOf(BARE),
        is: PARLOR,
        wishes: NO_TURN,
      },
      tapIn(BARE, PARLOR),
    ),
  ),
  ...ANSWERING_THINGS.map(({ id, spot, answer }) =>
    tap(`${id} answering`, {
      kind: "answer",
      room: "parlor",
      spot,
      thing: id,
      answer,
      lit: answer.light === undefined ? undefined : true,
    }),
  ),
  tap("a hop", { kind: "hop" }),
  tap(
    "Dress up",
    { kind: "dressedUp", room: "parlor", was: "plain" },
    dressedUpIn("parlor", PARLOR),
  ),
];

/** How many times over the game's pools a spec's records hold, so it counts every piece a moment would draw. */
const ROOMY = 10;

/** Describes how many stars, drops and puffs of steam are drawn at once. */
interface Pieces {
  stars: number;
  drops: number;
  puffs: number;
}

/** Returns records to sample effects into that hold many times what the pools do. */
function roomyEffects(): EffectsFrame {
  const pools = Array.from({ length: ROOMY }, effectsFor);
  return {
    ...effectsFor(),
    stars: pools.flatMap((pool) => pool.stars),
    drops: pools.flatMap((pool) => pool.drops),
    puffs: pools.flatMap((pool) => pool.puffs),
  };
}

/** Returns the most stars, drops and puffs of steam some moments' effects draw at once at any frame, however many the pools hold. */
function mostPiecesOf(moments: readonly Moment[]): Pieces {
  const into = roomyEffects();
  const most: Pieces = { stars: 0, drops: 0, puffs: 0 };
  for (const moment of moments) {
    for (let ms = 0; ms <= moment.untilMs; ms += 1000 / 60) {
      sampleEffects(moment, ms, FEEL, into);
      most.stars = Math.max(most.stars, into.starsDrawn);
      most.drops = Math.max(most.drops, into.dropsDrawn);
      most.puffs = Math.max(most.puffs, into.puffsDrawn);
    }
  }
  return most;
}

describe("the rooms' measures", () => {
  describe.each(MOTIONS)("in %s motion", (motion) => {
    it.each(ROOM_TAPS)(
      "draws no more stars, drops and puffs of steam at once than the pools hold, every frame of $name",
      ({ change, stage }) => {
        const most = mostPiecesOf([momentOf(change, stage, FEEL, motion)]);

        expect(most.stars).toBeLessThanOrEqual(POOLS.stars);
        expect(most.drops).toBeLessThanOrEqual(POOLS.drops);
        expect(most.puffs).toBeLessThanOrEqual(POOLS.puffs);
      },
    );
  });

  it("draws 4 stars, 5 drops and 3 puffs of steam at once at the most, of any tap in a room", () => {
    const most = mostPiecesOf(
      ROOM_TAPS.map(({ change, stage }) =>
        momentOf(change, stage, FEEL, "full"),
      ),
    );

    expect(most).toEqual({ stars: 4, drops: 5, puffs: 3 });
  });

  it.each(ROOM_TAPS)(
    "spawns nothing but a lamp switched with Less motion for $name",
    ({ change, stage }) => {
      const effects = momentOf(change, stage, FEEL, "less").effects;

      expect(effects.filter((effect) => effect.kind !== "light")).toEqual([]);
    },
  );
});
