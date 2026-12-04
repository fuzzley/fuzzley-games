// SVG text written as the marks it draws, one line a mark, so a spec holds
// what `svgOf()` writes of the game's art to what the design's own code
// writes, mark for mark: each path, disc, rectangle and group in its turn,
// whatever the two documents differ in that draws nothing different.

import { isRecord } from "@fz/core/json";
import { type Painting, group, svgOf } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import type { DyeId } from "../rules/catalog/dyes";
import { type RoomThingId, isRoomThingId } from "../rules/catalog/room_things";
import type { ThingId } from "../rules/catalog/wardrobe";
import type { ArtPalette, DyeInks } from "../view/art/art_palette";
import type { ThingDrawing } from "../view/art/drawing";
import { boxPath, ovalPath } from "../view/art/kit";
import { designCall, designExport, isFunction } from "./design_files";
import { dyeForDesign, paletteForDesign } from "./design_palette";

/** Describes an element of SVG text: its tag, its attributes and what it holds. */
interface Element {
  readonly tag: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly children: readonly Element[];
}

/** An element's tag, or its end, with its attributes. */
const TAG = /<(\/?)([A-Za-z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g;

/** An attribute of a tag. */
const ATTRIBUTE = /([\w:-]+)="([^"]*)"/g;

/** The attributes that hold one number. */
const NUMBERS = new Set([
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "width",
  "height",
  "stroke-width",
  "opacity",
  "fill-opacity",
  "stroke-opacity",
]);

/** Returns the elements of SVG text, each with what it holds, in their order. */
function elementsOf(svg: string): readonly Element[] {
  const root: Element[] = [];
  const open: { readonly children: Element[] }[] = [{ children: root }];
  for (const [, end = "", tag = "", written = "", empty = ""] of svg.matchAll(
    TAG,
  )) {
    if (end !== "") {
      open.pop();
      continue;
    }
    const attributes = new Map(
      [...written.matchAll(ATTRIBUTE)].map(([, name = "", value = ""]) => [
        name,
        NUMBERS.has(name) ? String(Number(value)) : value,
      ]),
    );
    const element = { tag, attributes, children: [] as Element[] };
    open.at(-1)?.children.push(element);
    if (empty === "") open.push(element);
  }
  return root;
}

/** Returns every clip path of some elements, at any depth, by its id: the outline of the shape it holds. */
function clipsOf(
  elements: readonly Element[],
  clips = new Map<string, string>(),
): ReadonlyMap<string, string> {
  for (const element of elements) {
    const [shape] = element.children;
    const id = element.attributes.get("id");
    if (element.tag === "clipPath" && id !== undefined && shape !== undefined) {
      clips.set(id, clipOutlineOf(shape));
    }
    clipsOf(element.children, clips);
  }
  return clips;
}

/** Returns an attribute of an element, or nothing. */
function attribute(element: Element, name: string): string {
  return element.attributes.get(name) ?? "";
}

/** Returns an attribute of an element as a number, 0 where it has none, as SVG reads one left out. */
function numberOf(element: Element, name: string): number {
  return Number(element.attributes.get(name) ?? 0);
}

/** Returns the outline of a shape: a path's `d`, or a disc's or an oval's as the kit's `ovalPath()` writes one. */
function outlineOf(shape: Element): string {
  const x = numberOf(shape, "cx");
  const y = numberOf(shape, "cy");
  switch (shape.tag) {
    case "circle":
      return ovalPath(x, y, numberOf(shape, "r"), numberOf(shape, "r"));
    case "ellipse":
      return ovalPath(x, y, numberOf(shape, "rx"), numberOf(shape, "ry"));
    default:
      return attribute(shape, "d");
  }
}

/**
 * Returns the outline of the shape a clip holds, a rectangle's as the kit's
 * `boxPath()` writes one, as a clip of the port's is a path.
 *
 * @throws {RangeError} Where the rectangle's corners are round, which no
 *   outline of the kit's writes yet, so a clip that cuts them square can't
 *   pass for it.
 */
function clipOutlineOf(shape: Element): string {
  if (shape.tag !== "rect") return outlineOf(shape);
  if (numberOf(shape, "rx") !== 0 || numberOf(shape, "ry") !== 0) {
    throw new RangeError("A clip with round corners has no outline yet.");
  }
  const [x = 0, y = 0, width = 0, height = 0] = [
    "x",
    "y",
    "width",
    "height",
  ].map((name) => numberOf(shape, name));
  return boxPath(x, y, width, height);
}

/** Returns where a rectangle lies: its corner, then how wide and how tall it is. */
function areaOf(rectangle: Element): string {
  return ["x", "y", "width", "height"]
    .map((name) => attribute(rectangle, name))
    .join(" ");
}

/**
 * Returns a transform as the matrix it is, each number to a thousandth, so
 * the design's `translate()` and `rotate()` read as `svgOf()`'s `matrix()`
 * of them.
 */
function matrixOf(transform: string): string {
  const written = /^matrix\(([^)]*)\)$/.exec(transform.trim())?.[1];
  const numbers =
    written === undefined
      ? group([], { transform }).transform
      : written.split(/[\s,]+/).map(Number);
  return numbers.map((n) => String(Math.round(n * 1000) / 1000 || 0)).join(" ");
}

/** Returns the words of a mark: its kind and its attributes, those it has, in a fixed order. */
function words(
  kind: string,
  pairs: readonly (readonly [string, string])[],
): string {
  return [
    kind,
    ...pairs
      .filter(([, value]) => value !== "")
      .map(([name, value]) => `${name}=${value}`),
  ].join(" ");
}

/** Returns the line of a shape's mark, as what it draws: its outline, its fill and its stroke. */
function shapeLine(element: Element): string {
  const paint: readonly (readonly [string, string])[] = [
    ["fill", attribute(element, "fill")],
    ["rule", attribute(element, "fill-rule")],
    ["fill-opacity", attribute(element, "fill-opacity")],
    ["stroke", attribute(element, "stroke")],
    ["width", attribute(element, "stroke-width")],
    ["stroke-opacity", attribute(element, "stroke-opacity")],
    ["dash", attribute(element, "stroke-dasharray")],
  ];
  switch (element.tag) {
    case "circle":
      return words("disc", [
        ["at", `${attribute(element, "cx")} ${attribute(element, "cy")}`],
        ["r", attribute(element, "r")],
        ...paint,
      ]);
    case "rect":
      return words("box", [
        ["area", areaOf(element)],
        [
          "corner",
          numberOf(element, "rx") === 0 ? "" : attribute(element, "rx"),
        ],
        ...paint,
      ]);
    case "ellipse":
    case "path":
      return words("path", [["d", outlineOf(element)], ...paint]);
    default:
      return words(element.tag, paint);
  }
}

/** The matrix of a transform that moves nothing, as {@link matrixOf} writes it. */
const UNMOVED = "1 0 0 1 0 0";

/** Returns the lines of a group's mark, its words then its marks', each a depth further in, or its marks' alone where it moves, clips and fades nothing. */
function groupLines(
  transform: string,
  opacity: string,
  clip: string,
  inner: readonly string[],
): readonly string[] {
  const matrix = transform === "" ? UNMOVED : matrixOf(transform);
  const head = words("group", [
    ["transform", matrix === UNMOVED ? "" : matrix],
    ["opacity", opacity === "1" ? "" : opacity],
    ["clip", clip],
  ]);
  return head === "group" ? inner : [head, ...inner.map((line) => `  ${line}`)];
}

/** Returns the lines of the marks some elements draw, each with what it holds. */
function linesOf(
  elements: readonly Element[],
  clips: ReadonlyMap<string, string>,
): readonly string[] {
  return elements.flatMap((element): readonly string[] => {
    switch (element.tag) {
      case "defs":
      case "clipPath":
        return [];
      case "svg":
        return linesOf(element.children, clips);
      case "g": {
        const clipped = /^url\(#(.+)\)$/.exec(attribute(element, "clip-path"));
        return groupLines(
          attribute(element, "transform"),
          attribute(element, "opacity"),
          clipped?.[1] === undefined ? "" : (clips.get(clipped[1]) ?? "?"),
          linesOf(element.children, clips),
        );
      }
      default:
        return groupLines(
          attribute(element, "transform"),
          attribute(element, "opacity"),
          "",
          [shapeLine(element)],
        );
    }
  });
}

/**
 * Returns the marks SVG text draws, one line each, a group's marks a depth
 * further in than it: the same lines for the design's text and for what
 * `svgOf()` writes of its port, where the two draw the same.
 *
 * An ellipse reads as the path of the kit's `oval()`, a transform as its
 * matrix and a clip as its shape's outline; a group that moves, clips and
 * fades nothing reads as its marks, and an opacity or a transform on a mark
 * as a group about it; and a stroke's ends and joins, which the kit draws
 * round, are left out.
 */
export function marksOf(svg: string): readonly string[] {
  const elements = elementsOf(svg);
  return linesOf(elements, clipsOf(elements));
}

/** Returns the marks paint commands draw, as `svgOf()` writes them. */
export function portMarks(commands: Painting["commands"]): readonly string[] {
  return marksOf(svgOf({ width: 1, height: 1, commands }));
}

/**
 * Returns the SVG text a drawing of the design's writes, by its module's path
 * under docs/archive/fuzz-dress-up/ and its function's name, called with some
 * arguments.
 *
 * @throws {TypeError} Where the function returns anything but SVG text.
 */
export async function designSvg(
  path: string,
  name: string,
  ...args: readonly unknown[]
): Promise<string> {
  const svg = await designCall(path, name, ...args);
  if (typeof svg !== "string") {
    throw new TypeError(
      `docs/archive/fuzz-dress-up/${path}'s ${name} wrote no SVG.`,
    );
  }
  return svg;
}

/**
 * Returns the marks a drawing of the design's draws, by its module's path
 * under docs/archive/fuzz-dress-up/ and its function's name, called with some
 * arguments.
 *
 * @throws {TypeError} Where the function returns anything but SVG text.
 */
export async function designMarks(
  path: string,
  name: string,
  ...args: readonly unknown[]
): Promise<readonly string[]> {
  return marksOf(`<svg>${await designSvg(path, name, ...args)}</svg>`);
}

/** Describes the marks a thing worn or a room thing draws: its part over the fuzzball or in its spot, and its part behind the fuzzball, none where it has no such part. */
export interface ThingMarks {
  readonly over: readonly string[];
  readonly behind: readonly string[];
}

/** Returns the marks a drawing of a thing worn or a room thing draws in a dye, on a palette, as `svgOf()` writes them. */
export function thingMarks(
  drawing: ThingDrawing,
  dye: DyeInks,
  palette: ArtPalette,
): ThingMarks {
  return {
    over: portMarks(drawing.draw(dye, palette)),
    behind: portMarks(drawing.behind?.(dye, palette) ?? []),
  };
}

/**
 * Returns the marks a thing of the design's wardrobe, art/wardrobe.mjs's
 * `ITEM`, draws over the fuzzball and behind it, or a thing of its house,
 * art/room.mjs's `ROOM_THING`, draws in its spot, in a dye of the design's
 * own palette of a mode.
 *
 * @throws {TypeError} Where the wardrobe or the house has no such thing, or
 *   a part of it writes no SVG.
 */
export async function designThingMarks(
  id: ThingId | RoomThingId,
  dye: DyeId,
  mode: ColorMode,
): Promise<ThingMarks> {
  const [path, name] = isRoomThingId(id)
    ? ["art/room.mjs", "ROOM_THING"]
    : ["art/wardrobe.mjs", "ITEM"];
  const things = await designExport(path, name);
  const thing = isRecord(things) ? things[id] : undefined;
  if (!isRecord(thing)) {
    throw new TypeError(`docs/archive/fuzz-dress-up/${path} has no ${id}.`);
  }
  const inks = [await dyeForDesign(dye, mode), await paletteForDesign(mode)];
  const marks = (part: "draw" | "behind"): readonly string[] => {
    const draw = thing[part];
    if (draw === undefined) return [];
    const svg = isFunction(draw) ? draw(...inks) : undefined;
    if (typeof svg !== "string") {
      throw new TypeError(`The design's ${id} writes no SVG to ${part}.`);
    }
    return marksOf(`<svg>${svg}</svg>`);
  };
  return { over: marks("draw"), behind: marks("behind") };
}
