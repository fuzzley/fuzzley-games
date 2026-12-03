import { itemAt } from "@fz/core/records";
import { NO_TURN } from "@fz/dress-up/rules/wishes";
import type { Change } from "../../rules/game/change";
import { type ShortLook, lookOf } from "../../testing/looks";
import { type TapMore, tapOn } from "../../testing/taps";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "../../testing/visits";
import { type StageAtTap, effectEnd } from "./build";
import { type EffectsFrame, POOLS, effectsFor, sampleEffects } from "./effects";
import { FEEL } from "./feel";
import { MOTIONS } from "./less_motion";
import type { Moment } from "./moment";
import { momentOf } from "./moment_of";

/** Where a tapped tile lies, in the fuzzball's units. */
const TILE = [-150, 400] as const;

/** A look in every slot, as the busiest look the design dresses. */
const DRESSED: ShortLook = {
  hat: "crown",
  glasses: "goggles",
  neck: "scarf",
  face: "cheeks",
  seat: "cushion",
};

/** Eight clingers, as many as the fur holds. */
const EIGHT: ShortLook = {
  clingers: ["daisy", "leaf", "star", "moon", "bow", "heart", "shell", "bolt"],
};

/** Describes a tap of the dressing room: what it changed, and the stage as it landed. */
interface Tap {
  readonly name: string;
  readonly change: Change;
  readonly stage: StageAtTap;
}

/** Returns a tap of the dressing room by its name. */
function tap(
  name: string,
  change: Change,
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
): Tap {
  return { name, change, stage: tapOn(was, is, more) };
}

/** Returns a whole look's change from one look written short to another. */
function madeOver(
  how: "surprise" | "restart" | "album" | "undo",
  was: ShortLook,
  is: ShortLook,
): Change {
  return {
    kind: "look",
    how,
    was: lookOf(was),
    is: lookOf(is),
    wishes: NO_TURN,
  };
}

/** Every kind of tap of the dressing room that puts something on the stage. */
const PUTS_ON: readonly Tap[] = [
  tap(
    "a hat put on",
    {
      kind: "wear",
      slot: "hat",
      was: undefined,
      is: { id: "crown" },
      wishes: NO_TURN,
    },
    {},
    { hat: "crown" },
    { tile: TILE },
  ),
  tap(
    "a hat swapped",
    {
      kind: "wear",
      slot: "hat",
      was: { id: "beanie" },
      is: { id: "crown" },
      wishes: NO_TURN,
    },
    { hat: "beanie" },
    { hat: "crown" },
    { tile: TILE },
  ),
  tap(
    "a hat taken off",
    {
      kind: "wear",
      slot: "hat",
      was: { id: "crown" },
      is: undefined,
      wishes: NO_TURN,
    },
    { hat: "crown" },
    {},
    { tile: TILE },
  ),
  tap(
    "a clinger stuck",
    {
      kind: "cling",
      clingers: [itemAt(lookOf({ clingers: ["daisy"] }).clingers, 0)],
      on: true,
      wishes: NO_TURN,
    },
    {},
    { clingers: ["daisy"] },
    { tile: TILE },
  ),
  tap(
    "Shake off",
    { kind: "shake", clingers: lookOf(EIGHT).clingers, wishes: NO_TURN },
    EIGHT,
    {},
  ),
  tap(
    "a dye",
    { kind: "dye", part: "fur", was: "blue", is: "gold", wishes: NO_TURN },
    {},
    { dye: "gold" },
  ),
  tap(
    "a hat dyed",
    { kind: "dye", part: "hat", was: "blue", is: "gold", wishes: NO_TURN },
    { hat: "crown" },
    { hat: { id: "crown", dye: "gold" } },
  ),
  tap(
    "a pattern",
    { kind: "pattern", was: "plain", is: "tips", wishes: NO_TURN },
    {},
    { pattern: "tips", second: "cotton" },
  ),
  tap(
    "a cut",
    { kind: "cut", was: "round", is: "mohawk", wishes: NO_TURN },
    {},
    { cut: "mohawk" },
  ),
  tap(
    "a charge",
    { kind: "charge", was: 0, is: 3, wishes: NO_TURN },
    { charge: 0 },
    { charge: 3 },
  ),
  tap(
    "a finger lifted",
    { kind: "charge", was: 1, is: 3, wishes: NO_TURN },
    { charge: 1 },
    { charge: 3 },
    { held: 3 },
  ),
  tap(
    "Surprise me into 8 clingers",
    madeOver("surprise", DRESSED, { ...DRESSED, ...EIGHT }),
    DRESSED,
    { ...DRESSED, ...EIGHT },
  ),
  tap("Restart", madeOver("restart", DRESSED, {}), DRESSED, {}),
  tap("a look from the album", madeOver("album", {}, DRESSED), {}, DRESSED),
  tap("Undo", madeOver("undo", DRESSED, {}), DRESSED, {}),
];

/** Every other kind of tap of the dressing room that plays a moment. */
const PLAYS: readonly Tap[] = [
  tap("a hold", { kind: "hold", from: 0 }, { charge: 0 }, { charge: 0 }),
  tap("a hop", { kind: "hop" }, {}, {}),
  tap("a refusal", { kind: "refused", refusal: { why: "locked" } }, {}, {}),
  tap("a picture", { kind: "picture" }, DRESSED, DRESSED),
];

/** Every kind of tap of a visit that plays a moment of its own. */
const VISITS: readonly Tap[] = [
  tap(
    "all 3 wishes granted at once",
    {
      kind: "backdrop",
      was: "plain",
      is: "beach",
      wishes: { ticked: [0, 1, 2], unticked: [], minded: false },
    },
    {},
    { backdrop: "beach" },
    { judged: { granted: [true, true, true], stars: 3 } },
  ),
  tap(
    "a thing it won't wear",
    {
      kind: "wear",
      slot: "face",
      was: undefined,
      is: { id: "mustache" },
      wishes: { ticked: [], unticked: [0], minded: true },
    },
    {},
    { face: "mustache" },
    { judged: { granted: [false, true, true], stars: 2 } },
  ),
  tap(
    "a visit done with 3 stars and a gift",
    {
      kind: "judged",
      visit: BEACH_DAY,
      judged: { granted: [true, true, true], stars: 3 },
      gift: { gift: BEACH_DAY.gift, isNew: true },
    },
    DRESSED,
    DRESSED,
  ),
  tap(
    "a visitor arriving after a visit",
    { kind: "begin", visit: GAME_DAY, left: lookOf(DRESSED) },
    DRESSED,
    { cut: "spiky", dye: "green" },
  ),
  tap(
    "a guest arriving",
    { kind: "begin", visit: FIRST_GUEST, left: undefined },
    {},
    { cut: "curly", dye: "teal", hat: "nightcap" },
  ),
];

/** Returns when a moment first shows what its tap led to: the stage showing it, or it soaking up the fur. */
function onAtMs(moment: Moment): number {
  const shown = moment.shows.at(-1)?.atMs ?? 0;
  const soaking = moment.soak?.fromY[0]?.atMs ?? shown;
  return Math.min(shown, soaking);
}

/** How many times over the game's pools a spec's records hold, so it counts every piece a moment would draw. */
const ROOMY = 10;

/** Describes how many tufts, rings and sparks of crackle are drawn at once. */
interface Pieces {
  tufts: number;
  rings: number;
  bolts: number;
}

/** Returns records to sample effects into that hold many times what the pools do. */
function roomyEffects(): EffectsFrame {
  const pools = Array.from({ length: ROOMY }, effectsFor);
  return {
    ...effectsFor(),
    tufts: pools.flatMap((pool) => pool.tufts),
    rings: pools.flatMap((pool) => pool.rings),
    bolts: pools.flatMap((pool) => pool.bolts),
  };
}

/** Returns the most tufts, rings and sparks of crackle a moment's effects draw at once at any frame until the last is over, however many the pools hold: a hold's moment, never over, spawns nothing past then. */
function mostPiecesOf(moment: Moment): Pieces {
  const into = roomyEffects();
  const most: Pieces = { tufts: 0, rings: 0, bolts: 0 };
  const overMs = Math.max(
    0,
    ...moment.effects.map((effect) => effectEnd(effect, FEEL)),
  );
  for (let ms = 0; ms <= overMs; ms += 1000 / 60) {
    sampleEffects(moment, ms, FEEL, into);
    most.tufts = Math.max(most.tufts, into.tuftsDrawn);
    most.rings = Math.max(most.rings, into.ringsDrawn);
    most.bolts = Math.max(most.bolts, into.boltsDrawn);
  }
  return most;
}

describe("the dressing room's measures", () => {
  describe.each(MOTIONS)("in %s motion", (motion) => {
    it.each(PUTS_ON)(
      "puts $name on within 330 of the tap",
      ({ change, stage }) => {
        expect(
          onAtMs(momentOf(change, stage, FEEL, motion)),
        ).toBeLessThanOrEqual(330);
      },
    );

    it.each([...PUTS_ON, ...PLAYS, ...VISITS])(
      "flashes once at the most, for 110 at the most, for $name",
      ({ change, stage }) => {
        const lives = momentOf(change, stage, FEEL, motion)
          .effects.filter((effect) => effect.kind === "flash")
          .map((flash) => flash.lifeMs);

        expect(lives.length).toBeLessThanOrEqual(1);
        expect(Math.max(0, ...lives)).toBeLessThanOrEqual(110);
      },
    );

    it.each([...PUTS_ON, ...PLAYS, ...VISITS])(
      "draws no more of each effect at once than the pools hold, every frame of $name",
      ({ change, stage }) => {
        const most = mostPiecesOf(momentOf(change, stage, FEEL, motion));

        expect(most.tufts).toBeLessThanOrEqual(POOLS.tufts);
        expect(most.rings).toBeLessThanOrEqual(POOLS.rings);
        expect(most.bolts).toBeLessThanOrEqual(POOLS.bolts);
      },
    );
  });

  it.each([...PUTS_ON, ...PLAYS, ...VISITS])(
    "flashes and spawns nothing with Less motion for $name",
    ({ change, stage }) => {
      expect(momentOf(change, stage, FEEL, "less").effects).toEqual([]);
    },
  );
});
