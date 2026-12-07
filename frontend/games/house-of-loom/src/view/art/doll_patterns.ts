// The fuzzball's tufts and 6 patterns painted on the kit: tufts grouped by
// width into strokes and filled shapes, which tufts a pattern ends in its
// second dye, and what each pattern paints over the fur and the disc.

import { type PaintCommand, rect } from "@fz/phaser/shapes";
import type { PatternId } from "../../rules/catalog/patterns";
import {
  type Fur,
  type Tuft,
  type TuftPath,
  inSpan,
  tuftPath,
} from "./doll_cuts";
import {
  type Art,
  boxPath,
  disc,
  group,
  oval,
  ovalPath,
  r1,
  shape,
  stroke,
} from "./kit";

/** Describes the tufts' paths of one width, filled or stroked alone, which are drawn as one path. */
interface SameWidth {
  readonly filled: boolean;
  readonly width: number;
  readonly paths: string[];
}

/** Describes fur as it is drawn for a frame: its tufts and its radius, and the degrees it leans. */
export interface SwayingFur extends Fur {
  readonly sway: number;
}

/** Where Dipped's lower half begins across the disc and its rim. */
const DIPPED_Y = 20;

/** Where the stripes of Stripes lie, each 20 units tall, across the disc. */
const STRIPES = [-70, 26, 62] as const satisfies readonly number[];

/** Where each spot of Spots lies, and how big it is. */
const SPOTS = [
  [-54, -46, 13],
  [42, -58, 10],
  [64, 22, 14],
  [-62, 32, 11],
  [-10, 62, 13],
  [32, 68, 9],
] as const satisfies readonly (readonly [x: number, y: number, size: number])[];

/**
 * Returns tufts' paths drawn in one color, as few paths as their widths
 * allow, each drawn so much wider than itself on every side.
 */
export function drawTufts(
  tufts: readonly TuftPath[],
  color: number,
  grow = 0,
): Art {
  const byWidth = new Map<string, SameWidth>();
  for (const { d, width, filled } of tufts) {
    const rounded = r1(width);
    const key = `${filled ? "f" : "s"}${String(rounded)}`;
    const same = byWidth.get(key);
    if (same === undefined) {
      byWidth.set(key, { filled, width: rounded, paths: [d] });
    } else {
      same.paths.push(d);
    }
  }
  const out: PaintCommand[] = [];
  for (const { filled, width: drawn, paths } of byWidth.values()) {
    const width = drawn + grow * 2;
    out.push(
      ...(filled
        ? shape(paths.join(" "), color, { stroke: { color, width } })
        : stroke(paths.join(" "), color, width)),
    );
  }
  return out;
}

/** Returns whether a tuft lies in the fur's lower half, which Dipped dyes. */
function low(tuft: Tuft): boolean {
  return tuft.kind === "dot" ? tuft.y > 18 : inSpan(tuft.a - 180, -78, 78);
}

/** Returns whether a tuft's end takes the second dye in Tips: all but a bunch's middle. */
function tipped(tuft: Tuft): boolean {
  return tuft.kind !== "dot" || tuft.w < 30;
}

/** Returns which tufts a pattern ends in its second dye, whose rim is that dye's. */
export function endsIn(pattern: PatternId): (tuft: Tuft) => boolean {
  switch (pattern) {
    case "tips":
      return tipped;
    case "dipped":
      return low;
    case "plain":
    case "stripes":
    case "spots":
    case "patch":
      return () => false;
  }
}

/** Returns the clipped disc rim a pattern paints in its second dye's rim where it needs one, such as Dipped's lower half between the tufts. */
export function patternDiscRim(
  pattern: PatternId,
  radius: number,
  rimWidth: number,
  secondRim: number | undefined,
): Art {
  if (pattern !== "dipped" || secondRim === undefined) return [];
  return group("", disc(0, 0, radius + rimWidth, secondRim), {
    clip: { d: boxPath(-140, DIPPED_Y, 280, 140) },
  });
}

/** Returns the fur's tufts painted in the coat's main dye, or split between main and second dyes where the pattern dyes whole tufts in its second dye. */
export function paintFurTufts(
  pattern: PatternId,
  laid: readonly (readonly [Tuft, TuftPath])[],
  main: number,
  second: number,
): Art {
  if (pattern === "dipped") {
    const pathsOf = (keep: (tuft: Tuft) => boolean): readonly TuftPath[] =>
      laid.flatMap(([tuft, path]) => (keep(tuft) ? [path] : []));
    return [
      ...drawTufts(
        pathsOf((tuft) => !low(tuft)),
        main,
      ),
      ...drawTufts(pathsOf(low), second),
    ];
  }
  return drawTufts(
    laid.map(([, path]) => path),
    main,
  );
}

/** Returns what a pattern draws over the fur and the disc, in its second dye, `stripes`, `patch` and `dipped` clipped to the disc. */
export function patternOver(
  pattern: PatternId,
  fur: SwayingFur,
  second: number,
): Art {
  const { tufts, radius, sway } = fur;
  const onDisc = (inner: Art): Art =>
    group("", inner, {
      clip: { d: ovalPath(0, 0, radius - 0.5, radius - 0.5) },
    });
  switch (pattern) {
    case "plain":
      return [];
    case "tips":
      return drawTufts(
        tufts.filter(tipped).map((tuft) => tuftPath(tuft, radius, sway, 0.58)),
        second,
      );
    case "stripes":
      return onDisc(
        STRIPES.map((y) =>
          rect({ x: -120, y, width: 240, height: 20 }, { color: second }),
        ),
      );
    case "spots":
      return SPOTS.flatMap(([x, y, size]) => disc(x, y, size, second));
    case "patch":
      return onDisc(oval(0, 62, 56, 46, second));
    case "dipped":
      return onDisc([
        rect(
          { x: -120, y: DIPPED_Y, width: 240, height: 120 },
          { color: second },
        ),
      ]);
  }
}
