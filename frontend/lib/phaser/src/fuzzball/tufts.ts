// A tuft of a fuzzball's fluff, which a gathered fuzzball throws, as a
// curved strand of its fur, on the kinds' square: in a kind's ink for its
// fluff, or in any other for a tuft of a game's own.

import { type DrawCommand, quadraticPoints, stroke } from "../shapes";

/**
 * Says how a tuft is drawn at the largest a gathered fuzzball throws one,
 * which a game draws smaller, in the square's units: how long and how
 * wide it is, and how far above its ends its curve's control lies, as a
 * share of its length.
 */
const TUFT = { length: 18, width: 9.5, control: 0.4 } as const;

/** Returns a tuft of fur in an ink, a curved strand round at its ends, about its middle. */
export function tuftOf(ink: number): readonly DrawCommand[] {
  const { length, width, control } = TUFT;
  const from = { x: -length / 2, y: 0 };
  return stroke(
    [
      from,
      ...quadraticPoints(
        from,
        { x: 0, y: -length * control },
        { x: length / 2, y: 0 },
      ),
    ],
    { color: ink, width },
  );
}
