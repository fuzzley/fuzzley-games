import { type ArtFrame, type DrawCommand, extentOf } from "../../shapes";

/** Describes how far a drawing reaches each way from its origin, below 0 where it stops short of it. */
export interface Reach {
  readonly up: number;
  readonly down: number;
  readonly left: number;
  readonly right: number;
}

/** How far past its frame a command may reach and still lie within it, for a rounding. */
const SLACK = 1e-9;

/** Returns the frame of those given that has a name, throwing when none has. */
export function frameNamed(
  frames: readonly ArtFrame[],
  name: string,
): ArtFrame {
  const frame = frames.find((each) => each.name === name);
  if (!frame) throw new Error(`No frame "${name}"`);
  return frame;
}

/** Returns the commands of a frame that draw in a color, of a kind. */
export function drawnIn(
  frame: ArtFrame,
  kind: DrawCommand["kind"],
  color: number,
): readonly DrawCommand[] {
  return frame.commands.filter(
    (command) => command.kind === kind && command.color === color,
  );
}

/** Returns each color a drawing takes, once. */
export function colorsIn(
  commands: readonly DrawCommand[],
): ReadonlySet<number> {
  return new Set(commands.map(({ color }) => color));
}

/**
 * Returns how far a drawing reaches each way from its origin, the point it
 * is drawn about or its frame's top left corner, in its own units.
 */
export function reachOf(commands: readonly DrawCommand[]): Reach {
  const areas = commands.map(extentOf);
  return {
    up: 0 - Math.min(...areas.map(({ y }) => y)),
    down: Math.max(...areas.map(({ y, height }) => y + height)),
    left: 0 - Math.min(...areas.map(({ x }) => x)),
    right: Math.max(...areas.map(({ x, width }) => x + width)),
  };
}

/** Returns whether all a frame draws lies within it, give or take a rounding. */
export function drawsWithin({ width, height, commands }: ArtFrame): boolean {
  const { up, down, left, right } = reachOf(commands);
  return Math.max(up, left, down - height, right - width) <= SLACK;
}
