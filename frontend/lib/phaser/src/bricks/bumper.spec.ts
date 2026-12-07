import { mixColors } from "../color";
import {
  type Area,
  type DrawCommand,
  type Point,
  circle,
  ring,
  stroke,
  turned,
} from "../shapes";
import { bumperMark } from "./bumper";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const RATIO = 2;
const BUMPER_INKS = { ticks: 0x110000, disc: 0x220000, ring: 0x330000 };

describe("bumperMark", () => {
  const inks = BUMPER_INKS;
  const bumper = bumperMark(SQUARE, inks, RATIO);

  /** Returns the four ticks a bumper in the square tile kicks out, the first the way given, the others mirroring it, from 0.435 of the square from its middle to 0.495. */
  function ticks({ x, y }: Point): readonly DrawCommand[] {
    const tick = (across: number, down: number) =>
      stroke(
        [0.435, 0.495].map((reach) => ({
          x: 31 + across * (reach * 62),
          y: 31 + down * (reach * 62),
        })),
        { color: inks.ticks, width: 3 },
      );
    return [...tick(x, y), ...tick(-x, y), ...tick(-x, -y), ...tick(x, -y)];
  }

  it("kicks four ticks out toward its square's corners first, from the bottom right clockwise, round at their ends", () => {
    expect(bumper.slice(0, 12)).toEqual(
      ticks({ x: Math.SQRT1_2, y: Math.SQRT1_2 }),
    );
  });

  it("kicks its ticks out the way a game gives, the other three mirroring it", () => {
    const way = turned({ x: 1, y: 0 }, 35);

    expect(bumperMark(SQUARE, inks, RATIO, way).slice(0, 12)).toEqual(
      ticks(way),
    );
  });

  it("stands its disc a little above its middle on a shadow darker, then cuts its ring out, under a cap lighter", () => {
    const disc = { x: 31, y: 0.485 * 62 };

    expect(bumper.slice(12)).toEqual([
      circle({ x: 31, y: 0.485 * 62 + 0.035 * 62 }, 0.37 * 62, {
        color: mixColors(0x000000, inks.disc, 0.28),
      }),
      circle(disc, 0.37 * 62, { color: inks.disc }),
      ring(disc, 0.24 * 62, { color: inks.ring, width: 5 }),
      circle(disc, 0.105 * 62, { color: mixColors(0xffffff, inks.disc, 0.52) }),
    ]);
  });
});
