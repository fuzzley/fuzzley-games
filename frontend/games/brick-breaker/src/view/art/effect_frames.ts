import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  centered,
  circle,
  frameAround,
  line,
  lineWidth,
  polygon,
  ring,
  roundRect,
  within,
} from "@fz/phaser/shapes";
import {
  BALL_RADIUS,
  BOLT_LENGTH,
  BRICK_HEIGHT,
  BRICK_WIDTH,
} from "../../rules/tuning";
import type { BricksPalette } from "../colors/palette";

/** The names of the bolt, seeking sight, glow, and flourish frames. */
export const FRAMES = {
  /** A laser's bolt, in the cannons' color. */
  bolt: "bolt",
  /** A broken brick's shard, white, so the scene tints it as the brick was. */
  shard: "shard",
  /** A fire ball's ember. */
  ember: "ember",
  /** A blast's ring, at its widest. */
  ring: "ring",
  /**
   * A seeking ball's sight, about its middle, as the Seeker's symbol is
   * drawn: a ring round the ball, clear of its fur, and four ticks out from
   * it.
   */
  sight: "sight",
  /** The frame around each of the last bricks a level needs, once they glow. */
  glow: "glow",
} as const;

/** How wide a blast's ring is at its widest, in field units. */
const RING_SIZE = 4;

/**
 * A seeking ball's sight, as shares of a ball's radius: how far its ring
 * lies from the ball's middle, clear of fur on end and its sparks, and how
 * far out its ticks reach.
 */
const SIGHT = { ring: 1.7, ticks: 2.4 } as const;

/** The ways a sight's ticks point: up, right, down and left. */
const SIGHT_WAYS: readonly Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/** How big a shard is, in field units. */
const SHARD_SIZE = 0.35;

/** How big an ember is, in field units. */
const EMBER_SIZE = 0.2;

/** How wide a bolt is, in field units. */
const BOLT_WIDTH = 0.14;

/**
 * Returns a seeking ball's sight about the ball's middle, in a good
 * capsule's color, as the Seeker's is: a ring round the ball and a tick out
 * from it each way, up, right, down and left, outlined as a ball is, so it
 * shows over a brick of any tint.
 */
function sightCommands(
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const width = lineWidth(scale);
  const radius = SIGHT.ring * BALL_RADIUS * scale.unit;
  const reach = SIGHT.ticks * BALL_RADIUS * scale.unit;
  // Each outline reaches past its tick's end, as the tick is cut square.
  const drawn = (color: number, wider: number): readonly DrawCommand[] => {
    const style = { color, width: width + 2 * wider };
    return [
      ring(ORIGIN, radius, style),
      ...SIGHT_WAYS.map(({ x, y }) =>
        line(
          { x: x * radius, y: y * radius },
          { x: x * (reach + wider), y: y * (reach + wider) },
          style,
        ),
      ),
    ];
  };
  return [...drawn(palette.outline, width), ...drawn(palette.capsules.good, 0)];
}

/** Returns the frames of the bolts, seeking sight, glow, and flourishes. */
export function effectFrames(
  palette: BricksPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const line = lineWidth(scale);
  const bolt = {
    x: 0,
    y: 0,
    width: Math.max(2 * line, Math.round(BOLT_WIDTH * scale.unit)),
    height: Math.round(BOLT_LENGTH * scale.unit),
  };
  const shard = Math.max(2, Math.round(SHARD_SIZE * scale.unit));
  const ember = Math.max(2, Math.round(EMBER_SIZE * scale.unit));
  const blastRing = Math.round(RING_SIZE * scale.unit);
  const glow = {
    x: 0,
    y: 0,
    width: Math.round(BRICK_WIDTH * scale.unit) + 2 * line,
    height: Math.round(BRICK_HEIGHT * scale.unit) + 2 * line,
  };
  return [
    {
      name: FRAMES.bolt,
      width: bolt.width,
      height: bolt.height,
      commands: [
        roundRect(bolt, bolt.width / 2, { color: palette.paddleInks.cannon }),
      ],
    },
    {
      name: FRAMES.shard,
      width: shard,
      height: shard,
      commands: [
        polygon(
          within({ x: 0, y: 0, width: shard, height: shard }, [
            [0, 1],
            [1, 0.6],
            [0.35, 0],
          ]),
          { color: 0xffffff },
        ),
      ],
    },
    {
      name: FRAMES.ember,
      width: ember,
      height: ember,
      commands: [
        circle({ x: ember / 2, y: ember / 2 }, ember / 2, {
          color: palette.balls.fire,
        }),
      ],
    },
    {
      name: FRAMES.ring,
      width: blastRing,
      height: blastRing,
      commands: [
        ring({ x: blastRing / 2, y: blastRing / 2 }, blastRing / 2 - line, {
          color: palette.bricks.blast,
          width: 2 * line,
        }),
      ],
    },
    centered(FRAMES.sight, sightCommands(palette, scale)),
    {
      name: FRAMES.glow,
      width: glow.width,
      height: glow.height,
      commands: frameAround(glow, { color: palette.glow, width: 2 * line }),
    },
  ];
}
