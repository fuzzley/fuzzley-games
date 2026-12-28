import { type HeapProfiler, Session } from "node:inspector/promises";
import { itemAt } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import type { FieldEvent } from "../../../rules/field/events";
import { SLEEPER_KINDS } from "../../../rules/flocks/kinds";
import {
  type FieldParts,
  builtField,
  eventOf,
} from "../../../testing/built_field";
import { PINNED_FEEL } from "../../feel";
import { LAYOUT } from "../../testing/layout_and_feel";
import { FieldDrawing } from "../field_drawing";

/** How many times each round does its work, enough for what that makes to be sampled evenly. */
const TURNS = 2000;

/** How many rounds are measured, the least of which counts, as the first few run before the code is compiled. */
const ROUNDS = 5;

/**
 * The fewest bytes a record made for each thing takes, a little under the 72
 * of one that holds a place.
 *
 * The engine makes up to half this for each thing of its own, as it hands
 * numbers from one function to another. So a record made for each is told
 * from that, and one made once a frame isn't.
 */
const RECORD_BYTES = 64;

/** How a sleeper of the flock may be at something, for the flock to share out. */
const ACTS = [
  {},
  { stirring: true },
  { stretching: true, yawnIn: 9 },
  { rocking: 8 },
  { staticIn: 8 },
] as const;

/** Returns 30 things to put on a field, each made by its place among them. */
function thirty<T>(make: (at: number) => T): readonly T[] {
  return Array.from({ length: 30 }, (_, at) => make(at));
}

/** A sleeper waking by a spark. */
const WAKE = eventOf((events) => {
  events.addWake({ x: 4, y: 7 }, "deep", 10, "spark");
});

/** A jolt that found no one, which sends a bolt out each way. */
const JOLT = eventOf((events) => {
  events.addJolt({ x: 4, y: 1 }, 0);
});

/** A tumbler that lands with others already there. */
const LAND = eventOf((events) => {
  events.addSleeper("land", { x: 4, y: 0.5 }, "tumbler");
});

/** The engine's own calls that walk a list for a `for…of`, whose records it leaves out once it has compiled the loop. */
const WALKS: readonly string[] = ["values", "next"];

/** Returns how many bytes a profile's calls made in the view's own code, what the engine's own calls made for it among them. */
function bytesOfView(
  { selfSize, callFrame, children }: HeapProfiler.SamplingHeapProfileNode,
  calledByView = false,
): number {
  const { url, functionName } = callFrame;
  const forView =
    url === ""
      ? calledByView && !WALKS.includes(functionName)
      : url.includes("/src/view/");
  return children.reduce(
    (sum, child) => sum + bytesOfView(child, forView),
    forView ? selfSize : 0,
  );
}

/** Returns how many bytes the view's code makes in a round of some work, those the collector has taken since among them. */
async function bytesOfRound(work: () => void): Promise<number> {
  const session = new Session();
  session.connect();
  try {
    await session.post("HeapProfiler.startSampling", {
      samplingInterval: 512,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    });
    for (let i = 0; i < TURNS; i++) work();
    const { profile } = await session.post("HeapProfiler.stopSampling");
    return bytesOfView(profile.head);
  } finally {
    session.disconnect();
  }
}

/** Returns how many bytes the view's code makes each time it does some work, once it is compiled. */
async function bytesMadeBy(work: () => void): Promise<number> {
  const made: number[] = [];
  for (let i = 0; i < ROUNDS; i++) made.push(await bytesOfRound(work));
  return Math.min(...made) / TURNS;
}

describe("bytesMadeBy", () => {
  it.each<{ what: string; make: (at: number) => unknown }>([
    { what: "a place", make: (at) => ({ x: at / 4, y: at / 8 }) },
    {
      what: "a list one of the engine's own calls makes",
      make: () => ACTS.slice(),
    },
  ])(
    "counts $what made for each of 30 things",
    async ({ make }) => {
      const kept: unknown[] = [];

      const made = await bytesMadeBy(() => {
        for (let at = 0; at < 30; at++) kept[at] = make(at);
      });

      expect(made).toBeGreaterThan(RECORD_BYTES * 30);
    },
    SIM_TIMEOUT_MS,
  );
});

describe("a steady frame", () => {
  it.each<{
    what: string;
    parts?: FieldParts;
    /** What happens every frame, so as much of what it sets off shows at once as may. */
    events?: readonly FieldEvent[];
    /** How many of the thing a frame draws, at the fewest. */
    count: number;
  }>([
    {
      what: "sleeper of the flock",
      parts: {
        sleepers: thirty((at) => ({
          x: 1 + (at % 6),
          y: 8 + Math.floor(at / 6),
          lastX: 1.01 + (at % 6),
          kind: itemAt(SLEEPER_KINDS, at % SLEEPER_KINDS.length),
          ...ACTS[at % ACTS.length],
        })),
      },
      count: 30,
    },
    {
      what: "tumbler falling",
      parts: { tumblers: thirty((at) => ({ x: at / 4, y: 5, steps: at })) },
      count: 30,
    },
    {
      what: "yawn",
      parts: { yawns: thirty((at) => ({ x: at / 4, y: 5, steps: at })) },
      count: 30,
    },
    {
      what: "spark",
      parts: { sparks: thirty((at) => ({ x: at / 4, y: 5 })) },
      count: 30,
    },
    {
      what: "napper",
      parts: { rug: thirty((at) => ({ x: at / 4, pushed: at })) },
      count: 30,
    },
    {
      what: "napper coming over to its place",
      parts: { tumblers: [{ x: 5, y: 0.6 }], rug: thirty(() => ({ x: 4 })) },
      events: [LAND],
      count: 30,
    },
    { what: "tuft", events: [WAKE], count: 100 },
    { what: "corner of a bolt", events: [JOLT], count: 200 },
  ])(
    "makes no record for each $what",
    async ({ parts, events = [], count }) => {
      const drawing = new FieldDrawing();
      const fieldFrame = { field: builtField(parts), alpha: 0.5, playMs: 0 };

      const made = await bytesMadeBy(() => {
        fieldFrame.playMs += 1000 / 60;
        for (const event of events) drawing.hear(event, fieldFrame.playMs);
        drawing.draw(fieldFrame, LAYOUT, PINNED_FEEL);
      });

      expect(made).toBeLessThan(RECORD_BYTES * count);
    },
    SIM_TIMEOUT_MS,
  );
});
