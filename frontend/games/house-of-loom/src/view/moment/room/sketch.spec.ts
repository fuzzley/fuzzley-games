import { isListOf, isRecord } from "@fz/core/json";
import { ROOMS } from "../../../rules/catalog/rooms";
import type { Answer, AnswerMove } from "../../../rules/catalog/room_things";
import { SPOT_IDS, type SpotId, isSpotId } from "../../../rules/catalog/spots";
import { designExport, isFunction } from "../../../testing/design_files";
import { paletteForDesign } from "../../../testing/design_palette";
import {
  ANSWERING_THINGS,
  type ShortDecor,
  decorOf,
} from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame, PartFrame, Pivot } from "../moment";
import { ROOM_ART } from "../../art/room/room_art";
import { frameFor, sampleAt } from "../sample";
import { answerMoment } from "./answer";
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

/** Returns how frames move each spot's thing, the fuzzball left out. */
function spotsIn(frames: readonly Played[]): readonly Played[] {
  return frames.map(({ pose: _pose, ...spots }) => spots);
}

/** Returns how a room thing answers a tap, as the sketch's answer() takes it, what flies from it named its fx. */
function sketchAnswer({ move, effect }: Answer): unknown {
  return { move, ...(effect === undefined ? {} : { fx: effect }) };
}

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
    "moves $id as it answers a tap as the sketch's answer() does",
    async ({ id, spot, answer: how }) => {
      const answer = await sketchMotion("answer");
      const palette = await paletteForDesign("dark");
      const moment = answerMoment(spot, how, tapIn(PARLOR, PARLOR), FEEL);
      const now = {
        look: {},
        spot,
        view: ROOM_ART[id].view,
        how: sketchAnswer(how),
        palette,
      };

      expect(spotsIn(played(moment))).toEqual(
        spotsIn(
          sketched(
            moment.untilMs,
            (ms) => answer(now, ms),
            ANSWER_LOOSENED[how.move],
          ),
        ),
      );
    },
  );
});
