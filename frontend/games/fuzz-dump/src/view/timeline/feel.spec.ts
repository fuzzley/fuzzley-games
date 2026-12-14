import { PINNED_TIMING } from "../../rules/timing";
import { type Feel, PINNED_FEEL, feelFor } from "./feel";

describe("PINNED_FEEL", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the feel's numbers as the design and its sketch pin them", () => {
    expect(PINNED_FEEL).toEqual({
      blink: { blinkMs: 120, blinkLeastMs: 3000, blinkMostMs: 8000 },

      glideMs: 32,
      enterFromSquares: 0.6,
      turnScale: 0.88,
      turnMs: 110,
      squeeze: 0.14,
      squeezeMs: 160,
      bulge: 0.6,
      breath: 0.03,
      breathRadianMs: 60,

      squash: 0.2,
      squashMs: 220,
      squashTurnAt: 0.27,
      squashSpringHalfTurns: 1.5,
      footSink: 0.4,
      dropWeight: 1,
      setDownWeight: 0.6,
      fallWeight: 0.8,
      landBlinkAfterMs: 40,
      dropFluffRows: 3,
      dropTufts: 1,
      dropFluffBelow: 0.4,

      boltPast: 0.4,
      boltFadeMs: 140,
      boltFlickerMs: 45,
      hopRise: 0.5,
      hopSwell: 1.28,
      hopFadeFrom: 0.3,
      hopTufts: 4,
      hopGain: 0.7,
      hopGainPerColumn: 0.04,
      scoreMs: 800,
      scoreAbove: 0.2,
      scoreRise: 0.7,
      scoreFadeFrom: 0.7,
      chainAbove: 0.9,
      rowShakeCssPx: [0, 0, 2.5, 5],
      shakeCssPx: 7,
      shakeHalfMs: 80,
      shakeStopCssPx: 0.05,

      fallStretch: 0.06,
      landGain: 0.9,

      tumbleTurnPerRow: Math.PI / 2,
      tumbleRungs: 3,
      tumbleGain: 0.8,
      loudTumbles: 6,
      quietTumbleEvery: 3,
      quietTumbleGain: 0.6,

      tuftLeastMs: 420,
      tuftMostMs: 680,
      tuftSpeed: 1.2,
      tuftSpeedSpread: 2.2,
      tuftLift: 1.2,
      tuftDrag: 5,
      tuftFall: 0.9,
      mostTufts: 132,
      lessMotionFluff: 0.25,
    } satisfies Feel);
  });

  it("names no number as the rules' timings name one, which they hold alone", () => {
    const shared = Object.keys(PINNED_FEEL).filter((key) =>
      Object.hasOwn(PINNED_TIMING, key),
    );

    expect(shared).toEqual([]);
  });

  it("limits the tufts at once to as many as four rows' 32 hops and a long drop's four landings throw", () => {
    const { hopTufts, dropTufts, mostTufts } = PINNED_FEEL;

    expect(mostTufts).toBe(32 * hopTufts + 4 * dropTufts);
  });
});

describe("feelFor()", () => {
  it("plays a feel as it is for a player who welcomes motion", () => {
    expect(feelFor(PINNED_FEEL, true)).toBe(PINNED_FEEL);
  });

  // A long drop's one tuft is a quarter of itself rounded up, so it stays.
  it("plays Less motion with no board shake, no tumbling spin, a still bolt, a flat hop and a quarter of the fluff", () => {
    const less = feelFor(PINNED_FEEL, false);

    expect(changedFrom(PINNED_FEEL, less)).toEqual({
      rowShakeCssPx: [0, 0, 0, 0],
      shakeCssPx: 0,
      tumbleTurnPerRow: 0,
      boltFlickerMs: Number.POSITIVE_INFINITY,
      hopRise: 0,
      hopSwell: 1,
      hopTufts: 1,
    });
  });

  it("keeps a tuned feel's numbers with Less motion, and quarters its tufts", () => {
    const tuned: Feel = { ...PINNED_FEEL, squashMs: 300, hopTufts: 8 };

    const less = feelFor(tuned, false);

    expect({ squashMs: less.squashMs, hopTufts: less.hopTufts }).toEqual({
      squashMs: 300,
      hopTufts: 2,
    });
  });
});

/** Returns each number of a feel that differs from another's, by its name. */
function changedFrom(from: Feel, to: Feel): Partial<Feel> {
  return Object.fromEntries(
    Object.entries(to).filter(
      ([key, value]) =>
        JSON.stringify(value) !== JSON.stringify(from[key as keyof Feel]),
    ),
  );
}
