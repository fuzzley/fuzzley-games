// Paint commands painted on a canvas's 2D context, the shapes as a
// `Graphics` draws them, and what a `Graphics` can't draw: a wash through
// the canvas's own gradient, a path through its own `Path2D`, and a group
// through its transform and clip. It knows no Phaser, so the scene and the
// shell both take it, but it makes canvases, which reads the page, so a
// game's view can't.

import type {
  DrawCommand,
  GroupCommand,
  PaintCommand,
  Painting,
  PathCommand,
  Point,
  WashCommand,
} from "../shapes";

/** A turn, in radians. */
const TURN = 2 * Math.PI;

/** A quarter of a turn, in radians. */
const QUARTER = Math.PI / 2;

/**
 * Paints commands on a canvas's 2D context, each over those before it: a
 * shape as `atlasFrameOf()` has a `Graphics` draw it on a canvas, call for
 * call, a wash with the context's own radial gradient, a path through the
 * canvas's own `Path2D` of its `d`, and a group through the context's
 * transform and clip, each at its alpha under the context's own.
 *
 * A group at part alpha is painted on a canvas apart, the context's size,
 * and laid down on the context at its alpha, so where its commands
 * overlap, as a stroke's joints or a path's fill and stroke do, they show
 * one alpha, as SVG's `<g>` at an opacity does. A call makes one such
 * canvas for each depth of groups at part alpha inside one another, and
 * clears it for each group it paints there.
 */
export function paintCommands(
  context: CanvasRenderingContext2D,
  commands: readonly PaintCommand[],
): void {
  paintAll(context, commands, [], 0);
}

/**
 * Returns a new canvas of a size, in pixels, with a picture painted on it
 * as large as fits and in its middle, as an image of `svgOf()` of the
 * picture is drawn at that size, for a page to save or show. A picture of
 * no width or no height paints nothing, as SVG draws none.
 *
 * @throws {Error} Where the page gives the canvas no 2D context.
 */
export function paintedCanvas(
  painting: Painting,
  width: number,
  height: number,
): HTMLCanvasElement {
  const { canvas, context } = newCanvas(width, height);
  if (painting.width <= 0 || painting.height <= 0) return canvas;
  const scale = Math.min(width / painting.width, height / painting.height);
  context.translate(
    (width - painting.width * scale) / 2,
    (height - painting.height * scale) / 2,
  );
  context.scale(scale, scale);
  paintCommands(context, painting.commands);
  return canvas;
}

/** A canvas and its 2D context. */
interface Surface {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
}

/**
 * Paints commands on a context as `paintCommands()` does, each group at
 * part alpha among them on the painting's canvas apart at a depth, which
 * it makes where `apart`, the painting's canvases by depth, has none yet.
 */
function paintAll(
  context: CanvasRenderingContext2D,
  commands: readonly PaintCommand[],
  apart: Surface[],
  depth: number,
): void {
  for (const command of commands) {
    switch (command.kind) {
      case "wash":
        paintWash(context, command);
        break;
      case "path":
        paintPath(context, command);
        break;
      case "group":
        paintGroup(context, command, apart, depth);
        break;
      default:
        paintShape(context, command);
    }
  }
}

/**
 * Paints a shape as Phaser's canvas renderer plays the `Graphics` commands
 * `atlasFrameOf()` gives it: in a fill or a stroke style of its color at its
 * alpha, 1 where it has none, and through the same path.
 */
function paintShape(
  context: CanvasRenderingContext2D,
  command: DrawCommand,
): void {
  switch (command.kind) {
    case "rect":
      context.fillStyle = rgbaOf(command.color, command.alpha);
      context.fillRect(command.x, command.y, command.width, command.height);
      return;
    case "roundRect": {
      const { x, y, width, height, radius } = command;
      context.fillStyle = rgbaOf(command.color, command.alpha);
      context.beginPath();
      context.moveTo(x + radius, y);
      context.lineTo(x + width - radius, y);
      context.arc(x + width - radius, y + radius, radius, -QUARTER, 0, false);
      context.lineTo(x + width, y + height - radius);
      context.arc(
        x + width - radius,
        y + height - radius,
        radius,
        0,
        QUARTER,
        false,
      );
      context.lineTo(x + radius, y + height);
      context.arc(
        x + radius,
        y + height - radius,
        radius,
        QUARTER,
        Math.PI,
        false,
      );
      context.lineTo(x, y + radius);
      context.arc(x + radius, y + radius, radius, -Math.PI, -QUARTER, false);
      context.fill();
      return;
    }
    case "circle":
      context.fillStyle = rgbaOf(command.color, command.alpha);
      context.beginPath();
      context.arc(command.x, command.y, command.radius, 0, TURN, false);
      context.fill();
      return;
    case "ring":
      strokeIn(context, command.width, command.color, command.alpha);
      context.beginPath();
      context.arc(command.x, command.y, command.radius, 0, TURN, false);
      context.stroke();
      return;
    case "line":
      strokeIn(context, command.width, command.color, command.alpha);
      tracePath(context, [command.from, command.to]);
      context.stroke();
      return;
    case "polyline":
      strokeIn(context, command.width, command.color, command.alpha);
      tracePath(context, command.points);
      context.stroke();
      return;
    case "polygon":
      context.fillStyle = rgbaOf(command.color, command.alpha);
      // A Graphics closes a polygon's shape back to its first point.
      tracePath(context, [...command.points, ...command.points.slice(0, 1)]);
      context.fill();
      return;
  }
}

/**
 * Paints a wash: a circle of radius 1 about the origin, filled with a radial
 * gradient of its stops out to that radius, stretched to its radii and
 * turned about its middle, at its alpha under the context's. A wash with no
 * width or no height paints nothing, as SVG draws none.
 */
function paintWash(context: CanvasRenderingContext2D, wash: WashCommand): void {
  if (wash.radiusX === 0 || wash.radiusY === 0) return;
  context.save();
  context.translate(wash.x, wash.y);
  context.rotate(wash.turn);
  context.scale(wash.radiusX, wash.radiusY);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const stop of wash.stops) {
    gradient.addColorStop(stop.at, rgbaOf(stop.color, stop.alpha));
  }
  context.fillStyle = gradient;
  context.globalAlpha *= wash.alpha ?? 1;
  context.beginPath();
  context.arc(0, 0, 1, 0, TURN, false);
  context.fill();
  context.restore();
}

/**
 * Paints a path through a `Path2D` of its `d`: filled in its color by its
 * rule, then stroked over that, round at its ends and its corners and
 * dashed where it has a dash, each at its alpha, leaving the context's
 * line as it was. A stroke whose width is not above 0 is left out, as
 * `svgOf()` leaves it, since a context keeps its last width for such a
 * width.
 */
function paintPath(
  context: CanvasRenderingContext2D,
  { d, fill, stroke, alpha }: PathCommand,
): void {
  const outline = new Path2D(d);
  context.save();
  if (fill !== undefined) {
    context.fillStyle = rgbaOf(fill.color, alpha);
    context.fill(outline, fill.rule ?? "nonzero");
  }
  if (stroke !== undefined && stroke.width > 0) {
    strokeIn(context, stroke.width, stroke.color, alpha);
    context.lineCap = "round";
    context.lineJoin = "round";
    if (stroke.dash !== undefined) context.setLineDash(stroke.dash);
    context.stroke(outline);
  }
  context.restore();
}

/**
 * Paints a group's commands under its transform and inside its clip: on
 * the context itself where it is at whole alpha, nowhere at no alpha, as
 * SVG draws none, or else on the painting's canvas apart of its depth,
 * cleared, and laid down on the context at its alpha.
 *
 * A canvas apart's context is changed only between its `save()` and its
 * `restore()`, so each group finds it as a new canvas's, its transform the
 * identity and nothing clipped.
 */
function paintGroup(
  context: CanvasRenderingContext2D,
  group: GroupCommand,
  apart: Surface[],
  depth: number,
): void {
  const alpha = group.alpha ?? 1;
  if (alpha <= 0) return;
  if (alpha === 1) {
    context.save();
    layDown(context, group, apart, depth);
    context.restore();
    return;
  }
  const { width, height } = context.canvas;
  const own = (apart[depth] ??= newCanvas(width, height));
  own.context.save();
  own.context.clearRect(0, 0, width, height);
  own.context.setTransform(context.getTransform());
  layDown(own.context, group, apart, depth + 1);
  own.context.restore();
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha *= alpha;
  context.drawImage(own.canvas, 0, 0);
  context.restore();
}

/**
 * Paints a group's commands on a context, moved by its transform and
 * inside its clip, from where the context stands, a group at part alpha
 * among them on the painting's canvas apart of a depth.
 */
function layDown(
  context: CanvasRenderingContext2D,
  { transform, clip, commands }: GroupCommand,
  apart: Surface[],
  depth: number,
): void {
  context.transform(...transform);
  if (clip !== undefined) {
    context.clip(new Path2D(clip.d), clip.rule ?? "nonzero");
  }
  paintAll(context, commands, apart, depth);
}

/**
 * Returns a new canvas of a size, in pixels, and its 2D context.
 *
 * @throws {Error} Where the page gives it none.
 */
function newCanvas(width: number, height: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null)
    throw new Error("The page gave a canvas no 2D context.");
  return { canvas, context };
}

/** Sets the context's line to a width and a color at an alpha, as a `Graphics` line style does. */
function strokeIn(
  context: CanvasRenderingContext2D,
  width: number,
  color: number,
  alpha: number | undefined,
): void {
  context.strokeStyle = rgbaOf(color, alpha);
  context.lineWidth = width;
}

/** Starts a path through points in turn, as a `Graphics` traces one. */
function tracePath(
  context: CanvasRenderingContext2D,
  points: readonly Point[],
): void {
  context.beginPath();
  points.forEach((point, i) => {
    if (i === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  });
}

/** Returns a color at an alpha, 1 where it has none, as Phaser's canvas renderer writes a style. */
function rgbaOf(color: number, alpha: number | undefined): string {
  const red = (color >> 16) & 0xff;
  const green = (color >> 8) & 0xff;
  const blue = color & 0xff;
  return `rgba(${String(red)},${String(green)},${String(blue)},${String(alpha ?? 1)})`;
}
