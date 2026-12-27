import type { Field } from "../../rules/field/field";
import { STEP_S, stepsIn } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { fullStatic } from "../../rules/you/static";
import { STILL } from "../../rules/you/steer";
import { builtField } from "../built_field";
import { type PictureOptions, fieldFrom, playSteps } from "../field_picture";
import { Bot } from "./bot";
import type { Player } from "./players";

/** A player who looks once a second, lines up dead on, notices everything, never idles and sends up no sparks. */
const KEEN: Player = {
  lookMs: 1000,
  aimOff: 0,
  lead: 0,
  pace: 0.5,
  notices: 1,
  noticeMs: 1000,
  idles: 0,
  sparksWithin: 0,
  joltsAt: 3,
  sinkersFirst: false,
};

/** How many steps `KEEN` goes between two looks, on a roll of the middle. */
const LOOK_STEPS = stepsIn(KEEN.lookMs);

/** How far a step of your full slide takes you, in widths. */
const FULL_SLIDE = PINNED_TUNING.slideSpeed * STEP_S;

/** A flock that sways 0.8 widths to each side, and is a quarter of its sway on, at its farthest right, by the time a spark has climbed to it in {@link under}. */
const SWAYING: PictureOptions = { flock: { swayWidth: 0.8, swaySteps: 132 } };

/** Returns dice that roll the numbers given, in turn, and then the middle for good. */
function rolling(...rolls: number[]): () => number {
  return () => rolls.shift() ?? 0.5;
}

/** Returns a bot that plays as `KEEN` does, but for what is given. */
function botLike(player: Partial<Player> = {}, roll = rolling()): Bot {
  return new Bot({ ...KEEN, ...player }, roll);
}

/** Returns a field with a flock 6 widths over the rug, in rows from the top, and you in the place an `@` draws. */
function under(
  flock: readonly string[],
  you: string,
  options?: PictureOptions,
): Field {
  const sky = Array.from({ length: 5 }, () => ".........");
  return fieldFrom([...flock, ...sky, you], options);
}

/** Has a bot play a field on by some steps, and returns where you were after each. */
function placesIn(bot: Bot, field: Field, steps: number): readonly number[] {
  return Array.from({ length: steps }, () => {
    playSteps(field, 1, bot.steer(field));
    return field.you.x;
  });
}

/** Returns where a bot has slid you to by its second look. */
function placeSettled(bot: Bot, field: Field): number | undefined {
  return placesIn(bot, field, LOOK_STEPS).at(-1);
}

/** Has a field's static be full. */
function charged(field: Field): Field {
  field.you.static = fullStatic(field.tuning);
  return field;
}

describe("a bot", () => {
  it("starts a game that waits with a spark, and nothing else", () => {
    const field = builtField({ waiting: true });

    expect(botLike().steer(field)).toEqual({ ...STILL, sparks: true });
  });

  it.each([
    { as: "dodges and clears the rug", air: "S..o.*...", rug: "d..@....s" },
    { as: "lines up and seeks a jolt", air: "S....*...", rug: "d..@....." },
  ])("changes nothing on the field as it $as", ({ air, rug }) => {
    const field = charged(
      fieldFrom(["sykdtsykd", air, ".........", rug], SWAYING),
    );
    const before = JSON.stringify(field);

    botLike({ lead: 1, sparksWithin: 1 }).steer(field);

    expect(JSON.stringify(field)).toBe(before);
  });
});

describe("where a bot slides", () => {
  it("is under a sleeper, at its pace", () => {
    const field = under(["..s......"], "....@....");

    const places = placesIn(botLike(), field, LOOK_STEPS);

    expect(places[0]).toBeCloseTo(4.5 - FULL_SLIDE / 2, 10);
    expect(places.at(-1)).toBeCloseTo(2.5, 10);
  });

  it.each([
    { draw: "the nearest", flock: ["..s...s.."], you: "...@.....", to: 2.5 },
    {
      draw: "one farther off in the lowest row",
      flock: [".....s...", "..s......"],
      you: "....@....",
      to: 2.5,
    },
    {
      draw: "no sinker before one nearer",
      flock: ["..k..s..."],
      you: "....@....",
      to: 5.5,
    },
    {
      draw: "a sinker first, for a player who goes for those",
      flock: ["..k..s..."],
      you: "....@....",
      to: 2.5,
      player: { sinkersFirst: true },
    },
  ])("is under $draw", ({ flock, you, to, player }) => {
    const field = under(flock, you);

    expect(placeSettled(botLike(player), field)).toBeCloseTo(to, 10);
  });

  it("is under one farther off that rocks", () => {
    const field = under(["..s..s..."], "....@....");
    field.flock?.sleepers.slice(0, 1).forEach((sleeper) => {
      sleeper.rocking = 0;
    });

    expect(placeSettled(botLike(), field)).toBeCloseTo(2.5, 10);
  });

  it("allows for a share of how far a sleeper swings before a spark is there", () => {
    const field = under(["....s...."], "....@....", SWAYING);

    const place = placeSettled(botLike({ lead: 0.5 }), field);

    expect(place).toBeCloseTo(4.5 + 0.8 / 2, 10);
  });

  it("is off its line by its dice, rolled anew for each sleeper that draws it more", () => {
    const field = under([".s...s..."], "....@....");
    const look = [0.5, 0.5];
    const first = [0, 0, 0, 0];
    const second = [0.75, 0.75, 0.75, 0.75];
    const bot = botLike({ aimOff: 0.4 }, rolling(...look, ...first, ...second));

    expect(placeSettled(bot, field)).toBeCloseTo(5.5 + 0.4, 10);
  });

  it("is settled only as it looks", () => {
    const field = fieldFrom(["....@...."]);
    const bot = botLike({ noticeMs: 5000 });
    placesIn(bot, field, 1);
    field.yawns.push(...builtField({ yawns: [{ x: 4.5, y: 5 }] }).yawns);

    const places = placesIn(bot, field, LOOK_STEPS);

    expect(places.findIndex((x) => x !== 4.5)).toBe(LOOK_STEPS - 1);
  });

  it("is where you are until its next look, on a roll that idles", () => {
    const field = under(["..s......"], "....@....");
    const bot = botLike({ idles: 0.4 }, rolling(0.5, 0.3));

    const places = placesIn(bot, field, LOOK_STEPS + 1);

    expect(places.findIndex((x) => x !== 4.5)).toBe(LOOK_STEPS);
  });
});

describe("how a bot dodges", () => {
  it("is as fast as it can, even on a roll that idles", () => {
    const field = builtField({
      you: { x: 4.5 },
      yawns: [{ x: 4.3, y: 2.5 }],
    });

    const [first] = placesIn(botLike({ idles: 1 }), field, 1);

    expect(first).toBeCloseTo(4.5 + FULL_SLIDE, 10);
  });

  it("is clear of the last thing it notices", () => {
    const field = builtField({
      you: { x: 4.5 },
      yawns: [{ x: 4.3, y: 2.5 }],
      tumblers: [{ x: 4.5, y: 2, toX: 4.7, fallSteps: 60, steps: 30 }],
    });

    const [first] = placesIn(botLike(), field, 1);

    expect(first).toBeCloseTo(4.5 - FULL_SLIDE, 10);
  });

  it("is not at all from what it failed to notice, however often it looks", () => {
    const field = fieldFrom(["....o....", ".........", "....@...."]);
    const missed = [0.5, 0.5, 0.9];
    const again = [0.5, 0.5, 0];
    const bot = botLike(
      { lookMs: 100, notices: 0.4 },
      rolling(...missed, ...again),
    );

    const places = placesIn(bot, field, stepsIn(200));

    expect(new Set(places)).toEqual(new Set([4.5]));
  });
});

describe("when a bot sends up sparks", () => {
  it("is all the time for a player who lines none up, with no one to wake", () => {
    const { sparks } = botLike({ sparksWithin: null }).steer(builtField());

    expect(sparks).toBe(true);
  });

  it.each([
    { near: "within reach of your line", you: "....@....", sparks: true },
    { near: "farther off", you: "...@.....", sparks: false },
  ])("is $sparks with a sleeper $near", ({ you, sparks }) => {
    const field = under(["....s...."], you);

    const steer = botLike({ sparksWithin: 0.5 }).steer(field);

    expect(steer.sparks).toBe(sparks);
  });

  it("allows for a sleeper's swing", () => {
    const field = under(["....s...."], ".....@...", SWAYING);

    const steer = botLike({ sparksWithin: 0.5, lead: 1 }).steer(field);

    expect(steer.sparks).toBe(true);
  });
});

describe("when a bot fires its jolt", () => {
  it.each([
    { at: "as many as it waits for", flock: ["...sss..."], jolt: true },
    { at: "fewer", flock: ["...ss...."], jolt: false },
  ])("is $jolt with $at to wake", ({ flock, jolt }) => {
    const field = charged(under(flock, "....@...."));

    expect(botLike().steer(field).jolt).toBe(jolt);
  });

  it.each([
    { who: "one sleeper of a low flock", flock: "....s....", jolt: true },
    { who: "no one of a low flock", flock: "..s......", jolt: false },
  ])("is $jolt with $who above you", ({ flock, jolt }) => {
    const field = charged(
      fieldFrom([flock, ".........", ".........", "....@...."]),
    );

    expect(botLike().steer(field).jolt).toBe(jolt);
  });

  it.each([
    { nappers: 2, rug: "s...@...s", jolt: true },
    { nappers: 1, rug: "s...@....", jolt: false },
  ])("is $jolt with $nappers on the rug", ({ rug, jolt }) => {
    const field = charged(fieldFrom([rug]));

    expect(botLike().steer(field).jolt).toBe(jolt);
  });

  it("is not at a flock still over the sky", () => {
    const sleepers = [3.5, 4.5, 5.5].map((x) => ({ x, y: 14.1 }));
    const field = charged(builtField({ you: { x: 4.5 }, sleepers }));

    expect(botLike().steer(field).jolt).toBe(false);
  });

  it("is not before its static is full", () => {
    const field = under(["...sss..."], "....@....");

    expect(botLike().steer(field).jolt).toBe(false);
  });
});
