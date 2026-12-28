// What this game leaves to others, at its owner's word, each held by playing
// it: any of them could come back with a change that only means to help.
// Unless the owner asks for one, the change is then put right, not what its
// spec holds.

import { fieldFrom, playSteps } from "../../testing/field_picture";
import type { Flock } from "../flock/flock";
import { stepsIn } from "../stepper";
import { landingAt, yawnLowAt } from "../testing/hazards";
import { closeTo } from "../testing/numbers";
import { PINNED_TUNING } from "../tuning";
import { type Field, layOut } from "./field";
import { NEAREST_WALL, SKY_WIDTH } from "./sky";

/** The waves, past the last with a flock of its own to some that go round again. */
const WAVES = Array.from({ length: 30 }, (_, at) => at + 1);

/** A field and the flock on it. */
interface Wave {
  readonly field: Field;
  readonly flock: Flock;
}

/** Returns a field with its flock, or throws for one without. */
function waveOn(field: Field): Wave {
  if (field.flock === null) throw new Error("No flock is on the field.");
  return { field, flock: field.flock };
}

/** Returns a field in play as a wave's flock sets out. */
function waveComing(wave: number): Wave {
  const field = layOut(wave, "normal", PINNED_TUNING);
  Object.assign(field, { waiting: false, wave: wave - 1, flock: null, gap: 1 });
  playSteps(field, 1);
  return waveOn(field);
}

/** Returns a field in play as a wave's flock has just come in. */
function waveIn(wave: number): Wave {
  const { field, flock } = waveComing(wave);
  for (let step = 0; flock.coming && step < stepsIn(2000); step++) {
    playSteps(field, 1);
  }
  if (flock.coming) throw new Error("The flock never came in.");
  return { field, flock };
}

/** Plays a field on by some steps, and returns what is seen after each. */
function watch<T>(field: Field, steps: number, see: () => T): readonly T[] {
  return Array.from({ length: steps }, () => {
    playSteps(field, 1);
    return see();
  });
}

/** Returns how far a flock sinks in each of some steps. */
function sinksIn({ field, flock }: Wave, steps: number): readonly number[] {
  let last = flock.y;
  return watch(field, steps, () => {
    const sunk = last - flock.y;
    last = flock.y;
    return sunk;
  });
}

describe("a flock", () => {
  it.each(WAVES)("touches no wall as it sways, on wave %i", (wave) => {
    const { field, flock } = waveIn(wave);

    const offs = watch(field, flock.swaySteps, () =>
      flock.sleepers.map(({ x }) => Math.abs(x - SKY_WIDTH / 2)),
    );

    const farthest = Math.max(...offs.flat());
    expect(farthest).toBeLessThan(SKY_WIDTH / 2 - NEAREST_WALL);
  });

  it.each(WAVES)("sinks evenly, with no step down, on wave %i", (wave) => {
    const coming = waveIn(wave);

    const sinks = sinksIn(coming, coming.flock.swaySteps);

    expect(Math.max(...sinks) - Math.min(...sinks)).toBeCloseTo(0, 10);
  });

  it.each(WAVES)("sinks no faster as it thins, on wave %i", (wave) => {
    const whole = waveIn(wave);
    const before = sinksIn(whole, 1);
    const { sleepers } = whole.flock;
    const sinkers = sleepers.filter(({ kind }) => kind === "sinker");
    const others = sleepers.filter(({ kind }) => kind !== "sinker");
    sleepers.splice(0, sleepers.length, ...sinkers, ...others.slice(0, 1));

    const after = sinksIn(whole, 1);

    expect(after).toEqual(closeTo(before));
  });

  it("sinks no faster than its own speed once its sinkers are gone", () => {
    const wave = waveOn(
      fieldFrom(["sk.k.....", ".........", ".........", "....@...."], {
        flock: { sinkSpeed: 1.2 },
      }),
    );
    const before = sinksIn(wave, 1);
    wave.flock.sleepers.splice(1);

    const after = sinksIn(wave, 1);

    expect([...before, ...after]).toEqual(closeTo([0.03, 0.02]));
  });

  it("starts at the same height, whichever the wave", () => {
    const comes = WAVES.map((wave) => waveComing(wave).flock.y);
    const sinks = WAVES.map((wave) => waveIn(wave).flock.y);

    expect([new Set(comes), new Set(sinks)]).toEqual([
      new Set([PINNED_TUNING.enterY]),
      new Set([PINNED_TUNING.startY]),
    ]);
  });
});

describe("a tumbler", () => {
  /** Returns a field whose flock is all tumblers, one after another rolling out. */
  function tumbling(): Wave {
    const sky = Array.from({ length: 6 }, () => ".........");
    return waveOn(
      fieldFrom(["ttttttttt", ...sky, "....@...."], {
        tuning: { tumbleEveryMs: 500 },
        flock: { tumbleIn: 1 },
      }),
    );
  }

  it("never goes back to its flock, but only down", () => {
    const { field, flock } = tumbling();

    const seen = watch(field, stepsIn(6000), () => ({
      asleep: flock.sleepers.length,
      climbs: field.tumblers.some(({ y, lastY }) => y >= lastY),
    }));

    const counts = seen.map(({ asleep }) => asleep);
    expect(counts).toEqual([...counts].sort((one, other) => other - one));
    expect(seen.some(({ climbs }) => climbs)).toBe(false);
    expect(field.tally.landed).toBeGreaterThan(4);
  });

  it("sends nothing down on its way", () => {
    const { field } = tumbling();

    const yawns = watch(field, stepsIn(6000), () => field.yawns.length);

    expect(Math.max(...yawns)).toBe(0);
  });
});

describe("a sleeper", () => {
  it.each(WAVES)("sends nothing down but a yawner, on wave %i", (wave) => {
    const { field, flock } = waveIn(wave);
    const others = flock.sleepers.filter(({ kind }) => kind !== "yawner");
    flock.sleepers.splice(0, flock.sleepers.length, ...others);

    const yawns = watch(field, stepsIn(12_000), () => field.yawns.length);

    expect(Math.max(...yawns)).toBe(0);
  });
});

describe("the game", () => {
  it.each<[string, (field: Field) => void]>([
    ["yawns reach you", ({ yawns, you }) => yawns.push(yawnLowAt(you.x))],
    ["tumblers bump you", (field) => field.tumblers.push(landingAt(4.5))],
  ])("goes on, however many %s", (_, send) => {
    const field = fieldFrom(["s........", ".........", "....@...."]);
    const spellMs = PINNED_TUNING.drowsyMs + PINNED_TUNING.wideMs;

    for (let times = 0; times < 50; times++) {
      send(field);
      playSteps(field, stepsIn(spellMs) + 1);
    }

    expect(field).toMatchObject({ over: false, tally: { drowsy: 50 } });
  });
});
