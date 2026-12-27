import { type Grid, coverageOf, shareApart } from "@fz/phaser/testing/pure";
import { SLEEPER_KINDS } from "../../rules/flocks/kinds";
import { bodyDrawing } from "./bodies";
import { BODIES, SLEEPER_FURS } from "./frame_names";
import type { Fuzzball } from "./fuzzballs";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** The grid each outline is taken on, about a body's middle and past the longest fur of any: its points a fiftieth of a width apart. */
const GRID: Grid = {
  from: { x: -0.65 * SPEC_SCALE.unit, y: -0.65 * SPEC_SCALE.unit },
  step: 0.02 * SPEC_SCALE.unit,
  across: 66,
  down: 66,
};

/** How much of what either of two fuzzballs' outlines covers is covered by one alone, at least, as a share, for the two to be told apart at a glance. */
const TOLD_APART = 0.17;

/** How much of it is, at least, between two kinds of sleeper whose fur stands otherwise: less, since a kind's fur, raised, fills its outline out toward another's at rest, but then its eyes are open too. */
const FURS_APART = 0.12;

/** How much of it is, at least, between two steps of your static, which follow one another where they are seen. */
const STEP_APART = 0.08;

/** Describes the outline of a fuzzball's body, whatever its ink, and whose it is. */
interface Outline {
  readonly name: string;
  readonly covered: Uint8Array;
}

/** Returns the outline of a fuzzball's body with its fur at a lift. */
function outlineOf(fuzzball: Fuzzball, lift: number): Outline {
  return {
    name: `${fuzzball} at ${lift.toFixed(2)}`,
    covered: coverageOf(
      bodyDrawing(fuzzball, lift, SPEC_PALETTE, SPEC_SCALE),
      GRID,
    ),
  };
}

/** Returns the pairs of outlines with less than a share of what either covers covered by one alone, and how much each has. */
function alike(
  pairs: readonly (readonly [Outline, Outline])[],
  least: number,
): readonly string[] {
  return pairs
    .map(([one, other]) => ({
      pair: `${one.name} and ${other.name}`,
      apart: shareApart(one.covered, other.covered),
    }))
    .filter(({ apart }) => apart < least)
    .map(({ pair, apart }) => `${pair}: ${apart.toFixed(3)}`);
}

/** Returns the outlines of every kind of sleeper with its fur at a lift, in the kinds' order. */
function sleepersAt(lift: number): readonly Outline[] {
  return SLEEPER_KINDS.map((kind) => outlineOf(kind, lift));
}

/** The outlines of every kind of sleeper with its fur at each lift it is baked at. */
const SLEEPERS = Object.values(SLEEPER_FURS).map(sleepersAt);

/** Your outline at each step of your fur, from no static to full. */
const YOURS = BODIES.you.map(({ lift }) => outlineOf("you", lift));

// A player who can't tell two inks apart still tells two fuzzballs, by
// their outlines.
describe("the fuzzballs' outlines", () => {
  it("tell every two kinds of sleeper apart, their fur alike", () => {
    const pairs = SLEEPERS.flatMap((kinds) =>
      kinds.flatMap((one, i) =>
        kinds.slice(i + 1).map((other) => [one, other] as const),
      ),
    );

    expect(alike(pairs, TOLD_APART)).toEqual([]);
  });

  it("tell every two kinds of sleeper apart, one's fur raised or on end over the other's", () => {
    const pairs = SLEEPERS.flatMap((lower, lift) =>
      SLEEPERS.slice(lift + 1).flatMap((higher) =>
        lower.flatMap((one, kind) =>
          higher
            .filter((_, otherKind) => otherKind !== kind)
            .map((other) => [one, other] as const),
        ),
      ),
    );

    expect(alike(pairs, FURS_APART)).toEqual([]);
  });

  it("tell you from every sleeper, wherever your fur and its stand", () => {
    const pairs = YOURS.flatMap((you) =>
      SLEEPERS.flat().map((sleeper) => [you, sleeper] as const),
    );

    expect(alike(pairs, TOLD_APART)).toEqual([]);
  });

  it("tell each step of your static from the one before", () => {
    const pairs = YOURS.flatMap((step, i) =>
      YOURS.slice(i + 1, i + 2).map((next) => [step, next] as const),
    );

    expect(alike(pairs, STEP_APART)).toEqual([]);
  });
});
