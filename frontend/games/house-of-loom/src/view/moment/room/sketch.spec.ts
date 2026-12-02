import { isListOf, isRecord } from "@fz/core/json";
import { ROOMS } from "../../../rules/catalog/rooms";
import type { Answer, AnswerMove } from "../../../rules/catalog/room_things";
import { SPOT_IDS, type SpotId, isSpotId } from "../../../rules/catalog/spots";
import { designExport, isFunction } from "../../../testing/design_files";
import {
  ANSWERING_THINGS,
  type AnsweringThing,
  type ShortDecor,
  decorOf,
} from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { type EffectsFrame, effectsFor, sampleEffects } from "../effects";
import { FEEL } from "../feel";
import type { Moment, MomentFrame, PartFrame, Pivot } from "../moment";
import { ROOM_ART } from "../../art/room/room_art";
import { frameFor, sampleAt } from "../sample";
import { type Answered, answerMoment } from "./answer";
import { furnishMoment } from "./landing";
import { surpriseRoomMoment } from "./made_over";
import { tintMoment } from "./tint";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** A bare room: its walls and floor alone. */
const BARE: ShortDecor = { walls: "paint", floor: "boards" };

/** A room with things in some of its spots, between others left bare. */
const GAPPED: ShortDecor = {
  walls: "dots",
  floor: "carpet",
  above: "chandelier",
  corner: "cactus",
};

/** How far apart the times a moment is held to the sketch at are, off the tens every number of the feel falls on, so none falls where a face or a key changes. */
const EVERY_MS = 10;

/** The first time a moment is held to the sketch at. */
const FIRST_MS = 3;

/** How many decimal places a moment's numbers keep to the sketch's, a curve traced a half frame at a time straying a little from it. */
const PLACES = 2;

/** Describes how many decimal places some of a frame's numbers keep to the sketch's, fewer than PLACES, by their names. */
type Loosened = Readonly<Partial<Record<keyof Shift, number>>>;

/** How many decimal places each way of answering loosens its numbers to: a flutter's turn, the quickest curve traced, strays up to 0.02 of a degree between keys half a frame apart. */
const ANSWER_LOOSENED = {
  swing: {},
  rock: {},
  bounce: {},
  flutter: { turn: 1 },
  pulse: {},
} as const satisfies Readonly<Record<AnswerMove, Loosened>>;

/** Describes how a frame moves a room spot's thing, as the sketch's Shift says it: down, its scale, its turn, how much of it shows, its width and its height, and the point it turns about. */
interface Shift {
  readonly dy: number;
  readonly scale: number;
  readonly turn: number;
  readonly alpha: number;
  readonly sx: number;
  readonly sy: number;
  readonly pivot: Pivot;
}

/** Describes the fuzzball in a frame as the sketch's pose says it: how far it is lifted, its face and where its eyes look. */
interface Pose {
  readonly lift: number;
  readonly face: string;
  readonly dx: number;
  readonly dy: number;
}

/** Returns a function of the sketch's room motion by its name, which plays a moment's frame at a time. */
async function sketchMotion(
  name: string,
): Promise<(now: unknown, ms: number) => unknown> {
  const motion = await designExport("sketch/room/motion.mjs", name);
  if (!isFunction(motion)) {
    throw new TypeError(`The sketch's ${name} is no function.`);
  }
  return (now, ms) => motion(now, ms);
}

/** Returns the spots in the order the sketch draws a room, back to front, as its art/room-plan.mjs lists them. */
async function sketchSpotOrder(): Promise<readonly SpotId[]> {
  const order = await designExport("art/room-plan.mjs", "SPOT_ORDER");
  if (!isListOf(order, isSpotId)) {
    throw new TypeError("The sketch's SPOT_ORDER is no list of spots.");
  }
  return order;
}

/** Returns a record's number by a key, or what it stands at where the record leaves it out. */
function numberIn(
  record: Readonly<Record<string, unknown>>,
  key: string,
  at: number,
): number {
  const value = record[key];
  return typeof value === "number" ? value : at;
}

/** Returns how a frame of the sketch's moves a spot's thing, each number at rest where the frame leaves it out. */
function sketchShift(frame: unknown, spot: SpotId): Shift {
  const shifts = isRecord(frame) ? frame["shifts"] : undefined;
  const shift = isRecord(shifts) && isRecord(shifts[spot]) ? shifts[spot] : {};
  const pivot = shift["pivot"];
  return {
    dy: numberIn(shift, "dy", 0),
    scale: numberIn(shift, "scale", 1),
    turn: numberIn(shift, "turn", 0),
    alpha: numberIn(shift, "alpha", 1),
    sx: numberIn(shift, "sx", 1),
    sy: numberIn(shift, "sy", 1),
    pivot: pivot === "top" || pivot === "bottom" ? pivot : "middle",
  };
}

/** Returns how a frame of the sketch's poses the fuzzball, at rest where the frame leaves a number out. */
function sketchPose(frame: unknown): Pose {
  const pose = isRecord(frame) && isRecord(frame["pose"]) ? frame["pose"] : {};
  const gaze = isRecord(pose["gaze"]) ? pose["gaze"] : {};
  const face = pose["face"];
  return {
    lift: numberIn(pose, "lift", 0),
    face: typeof face === "string" ? face : "rest",
    dx: numberIn(gaze, "dx", 0),
    dy: numberIn(gaze, "dy", 0),
  };
}

/** Returns how a moment's frame moves a spot's thing, as the sketch's Shift says it. */
function shiftOf(moment: Moment, part: PartFrame, spot: SpotId): Shift {
  return {
    dy: part.y,
    scale: part.scale,
    turn: part.turn,
    alpha: 1 - part.fade,
    sx: part.widen,
    sy: part.squash,
    pivot: moment.spots[spot]?.about ?? "middle",
  };
}

/** Returns how a moment's frame poses the fuzzball, as the sketch's pose says it. */
function poseOf(frame: MomentFrame): Pose {
  return {
    lift: -frame.body.y,
    face: frame.face,
    dx: frame.gazeX,
    dy: frame.gazeY,
  };
}

/** Returns a record whose every number need only be close to its own, to PLACES decimal places or as few as it is loosened to. */
function near(
  record: object,
  loosened: Readonly<Partial<Record<string, number>>> = {},
): Readonly<Record<string, unknown>> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]: [string, unknown]) => [
      key,
      typeof value === "number"
        ? expect.closeTo(value, loosened[key] ?? PLACES)
        : value,
    ]),
  );
}

/** Returns the times a moment is held to the sketch at, until it ends. */
function timesUntil(untilMs: number): readonly number[] {
  return Array.from(
    { length: Math.ceil((untilMs - FIRST_MS) / EVERY_MS) },
    (_, index) => FIRST_MS + index * EVERY_MS,
  );
}

/** Describes how a frame moves the fuzzball and each spot's thing, at its time. */
type Played = Readonly<Record<string, unknown>>;

/** Returns how a moment moves the fuzzball and each spot's thing at each time until it ends. */
function played(moment: Moment): readonly Played[] {
  const frame = frameFor();
  return timesUntil(moment.untilMs).map((ms) => {
    sampleAt(moment, ms, frame);
    return {
      ms,
      pose: poseOf(frame),
      ...Object.fromEntries(
        SPOT_IDS.map((spot) => [
          spot,
          shiftOf(moment, frame.spots[spot], spot),
        ]),
      ),
    };
  });
}

/** Returns how the sketch's frames move the fuzzball and each spot's thing at each time until a moment ends, a spot's numbers to as few decimal places as they are loosened to. */
function sketched(
  untilMs: number,
  sketch: (ms: number) => unknown,
  loosened: Loosened = {},
): readonly Played[] {
  return timesUntil(untilMs).map((ms) => {
    const drawn = sketch(ms);
    return {
      ms,
      pose: near(sketchPose(drawn)),
      ...Object.fromEntries(
        SPOT_IDS.map((spot) => [
          spot,
          near(sketchShift(drawn, spot), loosened),
        ]),
      ),
    };
  });
}

/** Returns how a room thing answers a tap, as the sketch's answer() takes it, what flies from it named its fx. */
function sketchAnswer({ move, effect }: Answer): unknown {
  return { move, ...(effect === undefined ? {} : { fx: effect }) };
}

/** A palette for the sketch's answer() to color what flies with, each color named for what it fills, which the scene colors and a moment leaves alone. */
const FLYING_FILLS = {
  warning: "star",
  dyes: { blue: { light: "drop" }, cotton: { main: "steam" } },
} as const;

/** Returns a tap on a thing in its spot of the parlor's, which it answers, switching no lamp. */
function tapOnThing({ id, spot, answer }: AnsweringThing): Answered {
  return {
    kind: "answer",
    room: "parlor",
    spot,
    thing: id,
    answer,
    lit: undefined,
  };
}

/** Returns the moment a room thing answers a tap in, in its spot of the parlor's. */
function answeredInParlor(thing: AnsweringThing): Moment {
  return answerMoment(tapOnThing(thing), tapIn(PARLOR, PARLOR), FEEL);
}

/** Returns the sketch's answer() for a room thing, which plays its frame at a time, its view as the house's art draws it. */
async function sketchAnswering({
  id,
  spot,
  answer,
}: AnsweringThing): Promise<(ms: number) => unknown> {
  const answering = await sketchMotion("answer");
  const now = {
    look: {},
    spot,
    view: ROOM_ART[id].view,
    how: sketchAnswer(answer),
    palette: FLYING_FILLS,
  };
  return (ms) => answering(now, ms);
}

/** Returns what a frame of the sketch's draws over the room, in its units, or nothing where it draws nothing. */
function sketchRoomFx(frame: unknown): string {
  const fx = isRecord(frame) ? frame["roomFx"] : undefined;
  return typeof fx === "string" ? fx : "";
}

/** Draws SVG text as a drawing of the design's kit does, from its numbers and a fill. */
type KitDrawing = (...args: readonly (number | string)[]) => string;

/** Returns a drawing of the design's kit by its name. */
async function kitDrawing(name: string): Promise<KitDrawing> {
  const drawing = await designExport("art/kit.mjs", name);
  if (!isFunction(drawing)) {
    throw new TypeError(`The kit's ${name} is no function.`);
  }
  return (...args) => {
    const drawn = drawing(...args);
    if (typeof drawn !== "string") {
      throw new TypeError(`The kit's ${name} drew no text.`);
    }
    return drawn;
  };
}

/** Returns the design's kit's rounding to a tenth, with which the sketch writes a puff's opacity. */
async function kitTenth(): Promise<(value: number) => number> {
  const r1 = await designExport("art/kit.mjs", "r1");
  if (!isFunction(r1)) {
    throw new TypeError("The kit's r1 is no function.");
  }
  return (value) => {
    const rounded = r1(value);
    if (typeof rounded !== "number") {
      throw new TypeError("The kit's r1 gave no number.");
    }
    return rounded;
  };
}

/** Returns a function that draws what flies from a room thing in a frame of effects as the sketch's flying() draws it, with the design's kit: stars, then drops, then puffs of steam, each filled as FLYING_FILLS names it. */
async function flyingDrawn(): Promise<(effects: EffectsFrame) => string> {
  const star = await kitDrawing("star");
  const disc = await kitDrawing("disc");
  const tenth = await kitTenth();
  return (effects) =>
    [
      ...effects.stars
        .slice(0, effects.starsDrawn)
        .map(({ x, y, radius, turn }) => star(x, y, radius, "star", turn)),
      ...effects.drops
        .slice(0, effects.dropsDrawn)
        .map(({ x, y, radius }) => disc(x, y, radius, "drop")),
      ...effects.puffs
        .slice(0, effects.puffsDrawn)
        .map(({ x, y, radius, fade }) =>
          disc(
            x,
            y,
            radius,
            "steam",
            `opacity="${tenth((1 - fade) * 100) / 100}"`,
          ),
        ),
    ].join("");
}

/** Every room thing that answers a tap with something flying from it, in the catalog's order. */
const FLYING_THINGS = ANSWERING_THINGS.filter(
  ({ answer }) => answer.effect !== undefined,
);

describe("the rooms' moments, held to the sketch's own", () => {
  describe.each([false, true])(
    "a thing landing, granting a wish: %s",
    (liked) => {
      it.each(SPOT_IDS)(
        "lands in %s as the sketch's furnish() does, once its tile has dipped",
        async (spot) => {
          const furnish = await sketchMotion("furnish");
          const moment = furnishMoment(
            spot,
            liked,
            tapIn(PARLOR, PARLOR),
            FEEL,
          );

          expect(played(moment)).toEqual(
            sketched(moment.untilMs, (ms) =>
              furnish({ look: {}, spot, liked }, ms - FEEL.pressMs),
            ),
          );
        },
      );
    },
  );

  it.each(SPOT_IDS)("dyes %s as the sketch's tint() does", async (spot) => {
    const tint = await sketchMotion("tint");
    const moment = tintMoment(spot, tapIn(PARLOR, PARLOR), FEEL);

    expect(played(moment)).toEqual(
      sketched(moment.untilMs, (ms) => tint({ look: {}, spot }, ms)),
    );
  });

  it.each([
    ["the parlor", PARLOR],
    ["a bare room", BARE],
    ["a room with gaps", GAPPED],
  ] as const)(
    "makes %s over as the sketch's furnishAll() does, a poof's while after the tap",
    async (_, room) => {
      const furnishAll = await sketchMotion("furnishAll");
      const decor = decorOf(room);
      const spots = (await sketchSpotOrder()).filter(
        (spot) => decor[spot] !== undefined,
      );
      const moment = surpriseRoomMoment(decor, tapIn(BARE, room), FEEL);

      expect(played(moment)).toEqual(
        sketched(moment.untilMs, (ms) =>
          furnishAll({ look: {}, spots }, ms - FEEL.poofMs),
        ),
      );
    },
  );

  it.each(ANSWERING_THINGS)(
    "moves $id and the fuzzball's eyes as it answers a tap as the sketch's answer() does",
    async (thing) => {
      const sketch = await sketchAnswering(thing);
      const moment = answeredInParlor(thing);

      expect(played(moment)).toEqual(
        sketched(moment.untilMs, sketch, ANSWER_LOOSENED[thing.answer.move]),
      );
    },
  );

  it.each(FLYING_THINGS)(
    "sets what flies from $id flying as it answers a tap as the sketch's answer() draws it",
    async (thing) => {
      const sketch = await sketchAnswering(thing);
      const drawn = await flyingDrawn();
      const moment = answeredInParlor(thing);
      const effects = effectsFor();

      expect(
        timesUntil(moment.untilMs).map((ms) =>
          drawn(sampleEffects(moment, ms, FEEL, effects)),
        ),
      ).toEqual(
        timesUntil(moment.untilMs).map((ms) => sketchRoomFx(sketch(ms))),
      );
    },
  );
});
