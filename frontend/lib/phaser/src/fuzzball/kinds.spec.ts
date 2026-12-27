import { createRandom } from "@fz/core/random";
import { type DrawCommand, ORIGIN, circle, extentOf, shifted } from "../shapes";
import { KIND_BODY, KIND_SQUARE } from "./kind_art";
import { FUZZBALL_KINDS, type FuzzballKind, kindArts } from "./kinds";

/** The kinds' art as a game draws them, from `@fz/core`'s seeded random. */
const KINDS = kindArts(createRandom);

/** An ink no kind's art would take for itself. */
const INK = 0x123456;

/** Describes how far a drawing reaches from its middle each way, in the body's radii, to a thousandth. */
interface Reach {
  readonly up: number;
  readonly down: number;
  readonly left: number;
  readonly right: number;
}

/** Every way a drawing reaches from its middle. */
const WAYS = [
  "up",
  "down",
  "left",
  "right",
] as const satisfies readonly (keyof Reach)[];

/** Returns how far a drawing reaches from its middle each way, in the square's units. */
function edgesOf(commands: readonly DrawCommand[]): Reach {
  const areas = commands.map(extentOf);
  return {
    up: -Math.min(...areas.map(({ y }) => y)),
    down: Math.max(...areas.map(({ y, height }) => y + height)),
    left: -Math.min(...areas.map(({ x }) => x)),
    right: Math.max(...areas.map(({ x, width }) => x + width)),
  };
}

/** Returns how far a drawing reaches from its middle each way, in the body's radii, to a thousandth. */
function reachOf(commands: readonly DrawCommand[]): Reach {
  const { up, down, left, right } = edgesOf(commands);
  const inRadii = (units: number): number =>
    Math.round((units / KIND_BODY) * 1000) / 1000;
  return {
    up: inRadii(up),
    down: inRadii(down),
    left: inRadii(left),
    right: inRadii(right),
  };
}

/** Returns how far a drawing spreads from side to side, in the square's units. */
function spreadOf(commands: readonly DrawCommand[]): number {
  const { left, right } = edgesOf(commands);
  return left + right;
}

/** Returns how wide the widest of a drawing's lines is, in the square's units. */
function widestLineIn(commands: readonly DrawCommand[]): number {
  return Math.max(
    ...commands.map((command) => (command.kind === "line" ? command.width : 0)),
  );
}

/** Returns the whole of a kind at rest about its square's middle, its fur and its body set at its seat. */
function wholeOf(kind: FuzzballKind): readonly DrawCommand[] {
  const { seat, fur } = KINDS[kind];
  return [...fur(INK, 0), circle(ORIGIN, KIND_BODY, { color: INK })].map(
    (command) => shifted(command, seat),
  );
}

/** Returns a kind's fur in the specs' ink, standing `lift` of the way to on end. */
function furOf(kind: FuzzballKind, lift: number): readonly DrawCommand[] {
  return KINDS[kind].fur(INK, lift);
}

describe("kindArts", () => {
  it.each(FUZZBALL_KINDS)(
    "draws the %s kind's fur in the ink it is handed alone, at rest and on end",
    (kind) => {
      const colors = new Set(
        [...furOf(kind, 0), ...furOf(kind, 1)].map(({ color }) => color),
      );

      expect(colors).toEqual(new Set([INK]));
    },
  );

  it.each(FUZZBALL_KINDS)(
    "spreads the %s kind's fur wider on end than at rest",
    (kind) => {
      const [rest, onEnd] = [reachOf(furOf(kind, 0)), reachOf(furOf(kind, 1))];

      expect(onEnd.left + onEnd.right).toBeGreaterThan(rest.left + rest.right);
    },
  );

  it.each(FUZZBALL_KINDS)(
    "spreads the %s kind's fur wider still past on end, the wider the higher its lift",
    (kind) => {
      const spreads = [1, 1.25, 1.5, 1.75].map((lift) =>
        spreadOf(furOf(kind, lift)),
      );

      expect(
        spreads.slice(1).every((spread, i) => spread > (spreads[i] ?? NaN)),
      ).toBe(true);
    },
  );

  it.each(["amber", "pink"] as const)(
    "thickens the %s kind's longest strands further past on end",
    (kind) => {
      expect(widestLineIn(furOf(kind, 1.5))).toBeGreaterThan(
        widestLineIn(furOf(kind, 1)),
      );
    },
  );

  it("splays the violet kind's fringe further past on end", () => {
    const [onEnd, past] = [1, 1.5].map((lift) =>
      // Its coat, over its top half alone, reaches nowhere near so low.
      spreadOf(
        furOf("violet", lift).filter(
          (command) => extentOf(command).y > KIND_BODY / 2,
        ),
      ),
    );

    expect(past).toBeGreaterThan(onEnd ?? NaN);
  });

  it.each([
    ["amber", "up"],
    ["pink", "up"],
    ["violet", "down"],
  ] as const)(
    "tells the %s kind by its outline at rest, reaching %s a fifth further than any other way",
    (kind, way) => {
      const reach = reachOf(furOf(kind, 0));

      expect(
        WAYS.filter((other) => other !== way).every(
          (other) => reach[way] > reach[other] * 1.2,
        ),
      ).toBe(true);
    },
  );

  it.each(["blue", "green"] as const)(
    "tells the %s kind by its outline at rest, as round as a disc, reaching every way within 5% of every other",
    (kind) => {
      const reach = reachOf(furOf(kind, 0));
      const ways = WAYS.map((way) => reach[way]);

      expect(Math.max(...ways) / Math.min(...ways)).toBeLessThan(1.05);
    },
  );

  it("tells the red kind by its outline at rest, a star whose long spikes reach up and down further than its short ones to either side", () => {
    const { up, down, left, right } = reachOf(furOf("red", 0));

    expect({
      upAsDown: up === down,
      sides: left === right,
      longer: up > left,
    }).toEqual({
      upAsDown: true,
      sides: true,
      longer: true,
    });
  });

  it("draws each coat and the fringe from the seeded random it is handed, started at a seed of their own", () => {
    const seeds: number[] = [];
    const even = kindArts((seed) => {
      seeds.push(seed);
      return () => 0.5;
    });

    const drawnAnew = FUZZBALL_KINDS.filter(
      (kind) =>
        JSON.stringify(even[kind].fur(INK, 0)) !==
        JSON.stringify(furOf(kind, 0)),
    );

    expect({ drawnAnew, seeds }).toEqual({
      drawnAnew: ["blue", "amber", "violet", "pink"],
      seeds: [11, 23, 37, 41, 53],
    });
  });

  it.each(FUZZBALL_KINDS)(
    "keeps the whole of the %s kind at rest inside its square, fur and all",
    (kind) => {
      const { up, down, left, right } = edgesOf(wholeOf(kind));

      expect(Math.max(up, down, left, right)).toBeLessThanOrEqual(
        KIND_SQUARE / 2,
      );
    },
  );

  it.each(FUZZBALL_KINDS)(
    "seats the %s kind so the whole of it at rest lies centered in its square, to 3% of it",
    (kind) => {
      const { up, down, left, right } = edgesOf(wholeOf(kind));

      expect(
        Math.max(Math.abs(right - left), Math.abs(down - up)) / 2,
      ).toBeLessThanOrEqual(0.03 * KIND_SQUARE);
    },
  );
});
