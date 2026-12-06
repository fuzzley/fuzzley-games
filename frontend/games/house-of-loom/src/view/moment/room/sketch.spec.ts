import { ROOMS } from "../../../rules/catalog/rooms";
import type { AnswerMove } from "../../../rules/catalog/room_things";
import { SPOT_IDS, type SpotId, isSpotId } from "../../../rules/catalog/spots";
import { portMarks } from "../../../testing/design_svg";
import { canonicalDigest } from "../../../testing/digest";
import ROOM_MOTION from "../../../testing/fixtures/room_motion.json";
import {
  ANSWERING_THINGS,
  type AnsweringThing,
  type ShortDecor,
  decorOf,
} from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { disc, r1, star } from "../../art/kit";
import { type EffectsFrame, effectsFor, sampleEffects } from "../effects";
import { FEEL } from "../feel";
import type { Moment, MomentFrame, PartFrame, Pivot } from "../moment";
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

/** How far apart the times a moment is checked at are, off the tens every number of the feel falls on, so none falls where a face or a key changes. */
const EVERY_MS = 10;

/** The first time a moment is checked at. */
const FIRST_MS = 3;

/** How many decimal places a moment's numbers keep to the baseline, a curve traced a half frame at a time straying a little from it. */
const PLACES = 2;

/** Describes how many decimal places some of a frame's numbers keep to the baseline, fewer than PLACES, by their names. */
type Loosened = Readonly<Partial<Record<keyof Shift, number>>>;

/** How many decimal places each way of answering loosens its numbers to: a flutter's turn, the quickest curve traced, strays up to 0.02 of a degree between keys half a frame apart. */
const ANSWER_LOOSENED = {
  swing: {},
  rock: {},
  bounce: {},
  flutter: { turn: 1 },
  pulse: {},
} as const satisfies Readonly<Record<AnswerMove, Loosened>>;

/** Describes how a frame moves a room spot's thing: down, its scale, its turn, how much of it shows, its width and its height, and the point it turns about. */
interface Shift {
  readonly dy: number;
  readonly scale: number;
  readonly turn: number;
  readonly alpha: number;
  readonly sx: number;
  readonly sy: number;
  readonly pivot: Pivot;
}

/** Describes the fuzzball in a frame: how far it is lifted, its face and where its eyes look. */
interface Pose {
  readonly lift: number;
  readonly face: string;
  readonly dx: number;
  readonly dy: number;
}

/** Rest shift for an unmoved room spot. */
const REST_SHIFT: Shift = {
  dy: 0,
  scale: 1,
  turn: 0,
  alpha: 1,
  sx: 1,
  sy: 1,
  pivot: "middle",
};

/** Rest pose for an unmoved fuzzball. */
const REST_POSE: Pose = { lift: 0, face: "rest", dx: 0, dy: 0 };

/** Distinct marker colors for star, drop, and steam marks in flying checks. */
const FLYING_COLORS = {
  star: 0x000001,
  drop: 0x000002,
  steam: 0x000003,
} as const;

/** Allowed keys in a serialized Shift token. */
const SHIFT_KEYS = new Set([
  "dy",
  "scale",
  "turn",
  "alpha",
  "sx",
  "sy",
  "pivot",
]);

/** Allowed keys in a serialized Pose token. */
const POSE_KEYS = new Set(["lift", "face", "dx", "dy"]);

/** Parses space-separated key=value pairs, throwing RangeError on malformed entries or unknown keys. */
function parsePairs(
  token: string,
  allowed: ReadonlySet<string>,
): Readonly<Record<string, string>> {
  const values: Record<string, string> = {};
  for (const pair of token.split(" ")) {
    const eq = pair.indexOf("=");
    if (eq <= 0 || eq === pair.length - 1) {
      throw new RangeError(`Malformed fixture token "${pair}" in "${token}".`);
    }
    const key = pair.slice(0, eq);
    if (!allowed.has(key)) {
      throw new RangeError(`Unknown fixture key "${key}" in "${token}".`);
    }
    values[key] = pair.slice(eq + 1);
  }
  return values;
}

/** Parses a finite number from a fixture token, returning fallback when omitted. */
function parseFinite(
  values: Readonly<Record<string, string>>,
  key: string,
  fallback: number,
): number {
  const raw = values[key];
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new RangeError(`Non-finite fixture number "${raw}" for "${key}".`);
  }
  return parsed;
}

/** Parses a space-separated key=value shift token into a Shift with rest defaults. */
function parseShift(token: string): Shift {
  if (token === "-" || token === "") return REST_SHIFT;
  const values = parsePairs(token, SHIFT_KEYS);
  const rawPivot = values["pivot"];
  let pivot: Pivot = "middle";
  if (rawPivot !== undefined) {
    if (rawPivot !== "top" && rawPivot !== "bottom" && rawPivot !== "middle") {
      throw new RangeError(
        `Unknown fixture pivot "${rawPivot}" in "${token}".`,
      );
    }
    pivot = rawPivot;
  }
  return {
    dy: parseFinite(values, "dy", 0),
    scale: parseFinite(values, "scale", 1),
    turn: parseFinite(values, "turn", 0),
    alpha: parseFinite(values, "alpha", 1),
    sx: parseFinite(values, "sx", 1),
    sy: parseFinite(values, "sy", 1),
    pivot,
  };
}

/** Parses a space-separated key=value pose token into a Pose with rest defaults. */
function parsePose(token: string): Pose {
  if (token === "-" || token === "") return REST_POSE;
  const values = parsePairs(token, POSE_KEYS);
  return {
    lift: parseFinite(values, "lift", 0),
    face: values["face"] ?? "rest",
    dx: parseFinite(values, "dx", 0),
    dy: parseFinite(values, "dy", 0),
  };
}

/** Returns how a moment's frame moves a spot's thing. */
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

/** Returns how a moment's frame poses the fuzzball. */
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

/** Returns the times a moment is checked at, until it ends. */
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

/** Parses pinned frame lines into expected Played matchers with numeric tolerances. */
function pinnedFrames(lines: readonly string[]): readonly Played[] {
  return lines.map((line) => {
    const [msPart = "", posePart = "-", shiftsPart = "-"] = line.split(" | ");
    const spotShifts: Partial<Record<SpotId, Shift>> = {};
    if (shiftsPart !== "-") {
      for (const entry of shiftsPart.split("; ")) {
        const space = entry.indexOf(" ");
        if (space <= 0) {
          throw new RangeError(`Malformed spot shift entry "${entry}".`);
        }
        const spot = entry.slice(0, space);
        if (!isSpotId(spot)) {
          throw new RangeError(`Unknown spot "${spot}" in "${entry}".`);
        }
        spotShifts[spot] = parseShift(entry.slice(space + 1));
      }
    }
    return {
      ms: Number(msPart),
      pose: near(parsePose(posePart)),
      ...Object.fromEntries(
        SPOT_IDS.map((spot) => [spot, near(spotShifts[spot] ?? REST_SHIFT)]),
      ),
    };
  });
}

/** Pinned fuzzball gaze [dx, dy] by answering room thing id. */
const PINNED_GAZE: Readonly<Record<string, readonly number[]>> =
  ROOM_MOTION.answerGaze;

/** Builds expected Played matchers for an answering thing from pinned move curves and gaze. */
function pinnedAnswer(
  thing: AnsweringThing,
  loosened: Loosened,
): readonly Played[] {
  const gaze = PINNED_GAZE[thing.id];
  if (gaze === undefined) {
    throw new RangeError(`No pinned answer gaze for ${thing.id}.`);
  }
  const pose = near({
    lift: 0,
    face: "rest",
    dx: gaze[0] ?? 0,
    dy: gaze[1] ?? 0,
  });
  const rest = near(REST_SHIFT, loosened);
  return ROOM_MOTION.answerMoves[thing.answer.move].map((line) => {
    const [msPart = "", shiftPart = "-"] = line.split(" | ");
    return {
      ms: Number(msPart),
      pose,
      ...Object.fromEntries(
        SPOT_IDS.map((spot) => [
          spot,
          spot === thing.spot ? near(parseShift(shiftPart), loosened) : rest,
        ]),
      ),
    };
  });
}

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

/** Returns normalized marks drawn for what flies from a room thing in an effects frame. */
function flyingMarks(effects: EffectsFrame): readonly string[] {
  return portMarks([
    ...effects.stars
      .slice(0, effects.starsDrawn)
      .flatMap(({ x, y, radius, turn }) =>
        star(x, y, radius, FLYING_COLORS.star, turn),
      ),
    ...effects.drops
      .slice(0, effects.dropsDrawn)
      .flatMap(({ x, y, radius }) => disc(x, y, radius, FLYING_COLORS.drop)),
    ...effects.puffs
      .slice(0, effects.puffsDrawn)
      .flatMap(({ x, y, radius, fade }) =>
        disc(x, y, radius, FLYING_COLORS.steam, {
          opacity: r1((1 - fade) * 100) / 100,
        }),
      ),
  ]);
}

/** Pinned flying effect baselines by room thing id. */
const PINNED_FLYING: Readonly<
  Record<
    string,
    {
      readonly untilMs: number;
      readonly nonEmpty: number;
      readonly sha256: string;
    }
  >
> = ROOM_MOTION.flying;

/** Every room thing that answers a tap with something flying from it, in the catalog's order. */
const FLYING_THINGS = ANSWERING_THINGS.filter(
  ({ answer }) => answer.effect !== undefined,
);

describe("the rooms' moments, held to their pinned trajectories", () => {
  describe.each([false, true] as const)(
    "a thing landing, granting a wish: %s",
    (liked) => {
      it.each(SPOT_IDS)(
        "lands in %s along its pinned trajectory once its tile has dipped",
        (spot) => {
          const moment = furnishMoment(
            spot,
            liked,
            tapIn(PARLOR, PARLOR),
            FEEL,
          );

          expect(played(moment)).toEqual(
            pinnedFrames(ROOM_MOTION.furnish[liked ? "true" : "false"][spot]),
          );
        },
      );
    },
  );

  it.each(SPOT_IDS)("dyes %s along its pinned trajectory", (spot) => {
    const moment = tintMoment(spot, tapIn(PARLOR, PARLOR), FEEL);

    expect(played(moment)).toEqual(pinnedFrames(ROOM_MOTION.tint[spot]));
  });

  it.each([
    ["the parlor", "parlor", PARLOR],
    ["a bare room", "bare", BARE],
    ["a room with gaps", "gapped", GAPPED],
  ] as const)(
    "makes %s over along its pinned trajectory, a poof's while after the tap",
    (_, key, room) => {
      const decor = decorOf(room);
      const moment = surpriseRoomMoment(decor, tapIn(BARE, room), FEEL);

      expect(played(moment)).toEqual(pinnedFrames(ROOM_MOTION.surprise[key]));
    },
  );

  it.each(ANSWERING_THINGS)(
    "moves $id and the fuzzball's eyes along their pinned answer trajectory",
    (thing) => {
      const moment = answeredInParlor(thing);

      expect(played(moment)).toEqual(
        pinnedAnswer(thing, ANSWER_LOOSENED[thing.answer.move]),
      );
    },
  );

  it.each(FLYING_THINGS)(
    "sets what flies from $id along its pinned flying marks",
    (thing) => {
      const moment = answeredInParlor(thing);
      const effects = effectsFor();
      const frames = timesUntil(moment.untilMs).map((ms) =>
        flyingMarks(sampleEffects(moment, ms, FEEL, effects)),
      );

      expect({
        untilMs: moment.untilMs,
        nonEmpty: frames.filter((frame) => frame.length > 0).length,
        sha256: canonicalDigest(frames),
      }).toEqual(PINNED_FLYING[thing.id]);
    },
  );
});
