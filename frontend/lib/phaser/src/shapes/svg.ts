// A drawing's commands written as SVG, so a page shows the drawing a scene
// bakes, as an image or a mask, from the one list of commands.

import { cssHex } from "../color";
import type {
  ArtFrame,
  Clip,
  DrawCommand,
  FillStyle,
  GroupCommand,
  LineStyle,
  Matrix,
  PaintCommand,
  PathCommand,
  Point,
  WashCommand,
  WashStop,
} from "./shapes";

/** Describes a drawing as `svgOf()` writes it: its size in the commands' own pixels, and its shapes. */
export type Drawing = Pick<ArtFrame, "width" | "height" | "commands">;

/**
 * Describes a picture as `svgOf()` writes it, a drawing's or a painting's: its
 * size in the commands' own pixels, and its paint commands, washes among
 * them, each over those before it.
 */
export interface Painting {
  readonly width: number;
  readonly height: number;
  readonly commands: readonly PaintCommand[];
}

/**
 * Returns a drawing, or any picture of paint commands, written as an SVG
 * document, its size its own and each shape over those before it, as
 * `atlasFrameOf()` plays the commands into a canvas: a line's ends cut
 * straight across and a polyline's corners mitred, as far as a canvas
 * mitres them, a shape at part alpha at its fill's or its stroke's opacity,
 * a wash as an ellipse filled with a radial gradient of its stops, a path
 * as a `<path>` of its `d`, and a group as a `<g>` of its commands, its
 * transform its matrix and its alpha its opacity, clipped by a `<clipPath>`
 * of its own: the gradients and the clips are numbered in the order they
 * lie, and the document's `<defs>` hold them.
 *
 * Its size is in the commands' own pixels, which a page reads as CSS
 * pixels, so a drawing in device pixels is shown at its size over the pixel
 * ratio; and its colors are written `#rrggbb`, so it goes into a `data:` URL
 * through `encodeURIComponent()`, as {@link svgImageOf} writes it. Its numbers are written to a thousandth
 * of a pixel.
 */
export function svgOf({ width, height, commands }: Painting): string {
  const size = `width="${num(width)}" height="${num(height)}"`;
  const box = `viewBox="0 0 ${num(width)} ${num(height)}"`;
  const defs: Defs = { gradients: [], clips: [] };
  const shapes = writtenAll(commands, defs);
  const held = [...defs.gradients, ...defs.clips];
  const written = held.length > 0 ? `<defs>${held.join("")}</defs>` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} ${box}>` +
    written +
    shapes +
    "</svg>"
  );
}

/** Returns a painting as an image's address, `svgOf()` written into a `data:` URL, as an `<img>`'s `src` takes it. */
export function svgImageOf(painting: Painting): string {
  return `data:image/svg+xml,${encodeURIComponent(svgOf(painting))}`;
}

/** Returns a painting as a CSS image, `url()` of {@link svgImageOf}, as a mask or a background takes it. */
export function svgCssImageOf(painting: Painting): string {
  return `url("${svgImageOf(painting)}")`;
}

/** Holds what a document's `<defs>` gather as its commands are written: each wash's gradient and each group's clip, in turn. */
interface Defs {
  readonly gradients: string[];
  readonly clips: string[];
}

/** Returns commands written as SVG, each after those before it, gathering their gradients and clips into the defs. */
function writtenAll(commands: readonly PaintCommand[], defs: Defs): string {
  return commands.map((command) => writtenOne(command, defs)).join("");
}

/** Returns a command written as SVG, gathering its gradients and clips into the defs. */
function writtenOne(command: PaintCommand, defs: Defs): string {
  switch (command.kind) {
    case "wash": {
      const id = `wash-${String(defs.gradients.length)}`;
      defs.gradients.push(gradientOf(id, command.stops));
      return washOf(command, id);
    }
    case "path":
      return pathOf(command);
    case "group":
      return groupOf(command, defs);
    default:
      return elementOf(command);
  }
}

/** How far a canvas lets a mitred corner reach, in the line's widths, which SVG's own default (4) would cut shorter. */
const CANVAS_MITER_LIMIT = 10;

/** Returns the SVG element that draws a command. */
function elementOf(command: DrawCommand): string {
  switch (command.kind) {
    case "rect":
      return element("rect", {
        x: command.x,
        y: command.y,
        width: command.width,
        height: command.height,
        ...fillOf(command),
      });
    case "roundRect":
      return element("rect", {
        x: command.x,
        y: command.y,
        width: command.width,
        height: command.height,
        rx: command.radius,
        ...fillOf(command),
      });
    case "circle":
      return element("circle", {
        cx: command.x,
        cy: command.y,
        r: command.radius,
        ...fillOf(command),
      });
    case "ring":
      return element("circle", {
        cx: command.x,
        cy: command.y,
        r: command.radius,
        fill: "none",
        ...strokeOf(command),
      });
    case "line":
      return element("line", {
        x1: command.from.x,
        y1: command.from.y,
        x2: command.to.x,
        y2: command.to.y,
        ...strokeOf(command),
      });
    case "polyline":
      return element("polyline", {
        points: pointsOf(command.points),
        fill: "none",
        ...strokeOf(command),
        "stroke-miterlimit": CANVAS_MITER_LIMIT,
      });
    case "polygon":
      return element("polygon", {
        points: pointsOf(command.points),
        ...fillOf(command),
      });
  }
}

/**
 * Returns the ellipse a wash fills, in the gradient of an id, which its
 * bounds lay out, so the gradient's edge is the ellipse's, before it is
 * turned.
 */
function washOf(command: WashCommand, id: string): string {
  const { x, y, radiusX, radiusY, turn, alpha } = command;
  const degrees = (turn * 180) / Math.PI;
  return element("ellipse", {
    cx: x,
    cy: y,
    rx: radiusX,
    ry: radiusY,
    fill: `url(#${id})`,
    ...(alpha === undefined ? {} : { "fill-opacity": alpha }),
    ...(turn === 0
      ? {}
      : { transform: `rotate(${num(degrees)} ${num(x)} ${num(y)})` }),
  });
}

/**
 * Returns a path as SVG's `<path>`, its `d` as it is: filled in its color
 * by its rule, or not filled, and stroked round at its ends and its
 * corners, dashed where it has a dash, each at its alpha. A stroke whose
 * width is not above 0 is left out, as `paint` leaves it, since SVG takes a
 * width below nothing, or one that is no number, as none given, and
 * strokes it 1 wide.
 */
function pathOf({ d, fill, stroke, alpha }: PathCommand): string {
  return element("path", {
    d,
    ...(fill === undefined ? { fill: "none" } : fillOf(atAlpha(fill, alpha))),
    ...(fill?.rule === "evenodd" ? { "fill-rule": "evenodd" } : {}),
    ...(stroke !== undefined && stroke.width > 0
      ? {
          ...strokeOf(atAlpha(stroke, alpha)),
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          ...(stroke.dash === undefined
            ? {}
            : { "stroke-dasharray": stroke.dash.map(num).join(" ") }),
        }
      : {}),
  });
}

/**
 * Returns a group as SVG's `<g>` of its commands: moved by its matrix but
 * where that leaves every point where it is, at its alpha as its opacity,
 * and clipped by a `<clipPath>` of its own, which the defs gather.
 */
function groupOf(command: GroupCommand, defs: Defs): string {
  const { transform, clip, alpha } = command;
  const attributes: Attributes = {
    ...(isIdentity(transform) ? {} : { transform: matrixAttribute(transform) }),
    ...(alpha === undefined ? {} : { opacity: alpha }),
    ...(clip === undefined
      ? {}
      : { "clip-path": `url(#${clipOf(clip, defs)})` }),
  };
  return `<g${attributesOf(attributes)}>${writtenAll(command.commands, defs)}</g>`;
}

/** Gathers a clip into the defs as a `<clipPath>` of its own, and returns its id. */
function clipOf({ d, rule }: Clip, defs: Defs): string {
  const id = `clip-${String(defs.clips.length)}`;
  const outline = element("path", {
    d,
    ...(rule === "evenodd" ? { "clip-rule": "evenodd" } : {}),
  });
  defs.clips.push(`<clipPath id="${id}">${outline}</clipPath>`);
  return id;
}

/** Returns a path's fill or stroke as a shape's style at the path's alpha, which it leaves out where the path gives none. */
function atAlpha<Style extends object>(
  style: Style,
  alpha: number | undefined,
): Style & { readonly alpha?: number } {
  return alpha === undefined ? style : { ...style, alpha };
}

/** Returns whether a matrix leaves every point where it is. */
function isIdentity([a, b, c, d, e, f]: Matrix): boolean {
  return a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0;
}

/**
 * Returns a matrix as SVG's `matrix()` writes it: its move to a thousandth
 * of a pixel, and the rest to a millionth, so a point a thousand pixels
 * from the origin lies within a thousandth of one too.
 */
function matrixAttribute([a, b, c, d, e, f]: Matrix): string {
  const turn = [a, b, c, d].map((value) =>
    String(Math.round(value * 1e6) / 1e6),
  );
  return `matrix(${[...turn, num(e), num(f)].join(" ")})`;
}

/** Returns a radial gradient of an id through a wash's stops. */
function gradientOf(id: string, stops: readonly WashStop[]): string {
  const written = stops.map(({ at, color, alpha }) =>
    element("stop", {
      offset: at,
      "stop-color": cssHex(color),
      "stop-opacity": alpha,
    }),
  );
  return `<radialGradient id="${id}">${written.join("")}</radialGradient>`;
}

/** Describes an element's attributes, by name. */
type Attributes = Readonly<Record<string, string | number>>;

/** Returns the attributes that fill a shape in a style. */
function fillOf({ color, alpha }: FillStyle): Attributes {
  return {
    fill: cssHex(color),
    ...(alpha === undefined ? {} : { "fill-opacity": alpha }),
  };
}

/** Returns the attributes that stroke a line in a style. */
function strokeOf({ color, width, alpha }: LineStyle): Attributes {
  return {
    stroke: cssHex(color),
    "stroke-width": width,
    ...(alpha === undefined ? {} : { "stroke-opacity": alpha }),
  };
}

/** Returns an empty element of a name with its attributes. */
function element(name: string, attributes: Attributes): string {
  return `<${name}${attributesOf(attributes)}/>`;
}

/**
 * Returns attributes as a tag writes them, each after a space, each number
 * written as {@link num} writes it, and each value's `&`, `<` and `"`
 * escaped, so a path's `d` made by hand, which `path()` never checked, can't
 * break the document.
 */
function attributesOf(attributes: Attributes): string {
  return Object.entries(attributes)
    .map(
      ([key, value]) =>
        ` ${key}="${escaped(typeof value === "number" ? num(value) : value)}"`,
    )
    .join("");
}

/** Returns text with its `&`, `<` and `"` escaped, as an attribute's value in double quotes holds them. */
function escaped(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}

/** Returns points as a `points` attribute lists them. */
function pointsOf(points: readonly Point[]): string {
  return points.map(({ x, y }) => `${num(x)},${num(y)}`).join(" ");
}

/** Returns a number written to a thousandth, with no trailing zeros; `String()` writes -0 as 0. */
function num(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
