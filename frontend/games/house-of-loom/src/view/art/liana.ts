// Liana, the fuzzball who keeps the house, docs/fuzz-dress-up/art/liana.mjs
// ported line for line on the kit: a little girl of the family, her fur
// brushed into a fringe and two braids, with three ribbons, lashes and rosy
// cheeks. Her color and her cut are on no shelf, so no player's fuzzball
// can look like her. She is drawn in her mode's colors alone, none of the
// palette's roles, so each of her pictures is drawn once in each mode: the
// shell shows `svgOf()` of one as an image, and the scene never draws her.

import type { PaintCommand, Painting } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import { berryInks, dyeInks } from "../colors/dyes";
import { STAGE_INKS } from "../colors/inks";
import type { DyeInks } from "./art_palette";
import { body, furOf, tuftPath } from "./doll";
import { type View, pictureOf } from "./drawing";
import {
  EYES,
  type EyeInks,
  type EyeKind,
  type EyeShift,
  WIDE_EYE,
  eyeKindOf,
  eyes,
} from "./eyes";
import type { Face } from "./faces";
import {
  type Art,
  bow,
  group,
  oval,
  polar,
  pts,
  r1,
  shape,
  stroke,
} from "./kit";

/** Describes how Liana is drawn for one frame. */
export interface LianaPose {
  readonly face?: Face;
  /** How far her eyes are moved to look somewhere, in units. */
  readonly gaze?: EyeShift;
  /** Degrees her braids swing and her fur leans. */
  readonly sway?: number;
  /** Her height, as a share; her width makes up for it. */
  readonly squash?: number;
  /** How far she is off the ground, in units. */
  readonly lift?: number;
  /** Degrees she leans. */
  readonly tilt?: number;
}

/** Describes how each of her two braids is drawn. */
interface Braid {
  /** How far from her middle it leaves her head. */
  readonly x: number;
  /** Degrees it leans out from straight down there. */
  readonly lean: number;
  /** How many lozenges it is braided from. */
  readonly links: number;
  /** How far each lozenge lies beyond the last. */
  readonly step: number;
  /** How wide a lozenge is. */
  readonly width: number;
  /** How wide the bow at its end is. */
  readonly bow: number;
}

/** Describes how boldly Liana is drawn. */
interface Detail {
  /** Her eyes' size, against a customer's. */
  readonly eyes: number;
  /** Whether her lashes and her cheeks are drawn. */
  readonly fine: boolean;
  /** How wide the bow on her head is. */
  readonly bow: number;
  readonly braid: Braid;
}

/** Describes the colors Liana is drawn in: her berry fur, her teal ribbons, and her eyes. */
interface LianaInks {
  readonly dye: DyeInks;
  readonly ribbon: DyeInks;
  readonly eyes: EyeInks;
}

/** The cut her fur starts from, before it is brushed and braided. */
const CUT = "round";

/** How far round from the top of her head the fur is brushed into hair, in degrees. */
const HAIR_SPAN = 76;

/** Her hair on her disc: over the top from ear to ear, then back along her fringe in 5 scallops. */
const HAIR =
  "M-97.8,-20.8 A100,100 0 0 1 97.8,-20.8 Q86,-10 58,-40 Q42,-26 20,-50 Q0,-27 -20,-50 Q-42,-26 -58,-40 Q-86,-10 -97.8,-20.8 Z";

/** How high on her head a braid leaves it. */
const EAR = -24;

/** How far below a customer's her eyes are set. */
const EYE_DROP = 12;

/**
 * Where the lashes of an eye that is not open lie, for the eye on the
 * right and mirrored for the other: each from one place to another,
 * measured from the eye's middle.
 */
const SHUT_LASHES = {
  blink: [
    [6, 3, 10, 10],
    [11, 3, 18, 8],
  ],
  happy: [
    [7, -4, 11, -11],
    [11, 2, 18, -3],
  ],
  sleepy: [
    [12, 1, 20, -3],
    [11, 4, 19, 6],
  ],
  cross: [],
} as const satisfies Readonly<
  Record<
    Exclude<EyeKind, "rest" | "wide">,
    readonly (readonly [x1: number, y1: number, x2: number, y2: number])[]
  >
>;

/** Where an open eye's 3 lashes stand, in degrees clockwise from straight up, on the eye on the right and mirrored for the other. */
const OPEN_LASHES = [32, 59, 86] as const;

/** How Liana is drawn whole. */
const WHOLE: Detail = {
  eyes: 1.2,
  fine: true,
  bow: 66,
  braid: { x: 98, lean: 30, links: 14, step: 10, width: 17, bow: 40 },
};

/**
 * How Liana is drawn as a mark: without the details that turn to mush at
 * 30 pixels, and with the bows and the braids that carry her made bolder.
 */
const SMALL: Detail = {
  eyes: 1.5,
  fine: false,
  bow: 88,
  braid: { x: 106, lean: 22, links: 8, step: 17, width: 24, bow: 64 },
};

/** The height of the middle of what her mark draws, and half its width, in the doll's units. */
const MARK = { y: 1, half: 162 };

/** Returns the colors Liana is drawn in, in a mode. */
function lianaInks(mode: ColorMode): LianaInks {
  return {
    dye: berryInks(mode),
    ribbon: dyeInks(mode).teal,
    eyes: STAGE_INKS[mode],
  };
}

/**
 * Returns her hair: the fur over the top of her head in a deeper shade,
 * and a fringe in soft scallops across her brow.
 */
function hair(dye: DyeInks, sway: number): Art {
  const { tufts, radius } = furOf(CUT, 1);
  const top = tufts.filter(
    (tuft) => Math.abs(((tuft.a + 180) % 360) - 180) < HAIR_SPAN,
  );
  // These are the bumps body() draws there, leaned as it leans them, and 2
  // units wider so that none of the fur's own color shows round them.
  const bumps = top.map((tuft) => tuftPath(tuft, radius, sway).d).join(" ");
  const width = Math.max(...top.map((tuft) => tuft.w)) + 2;
  return [...stroke(bumps, dye.dark, width), ...shape(HAIR, dye.dark)];
}

/**
 * Returns her two braids from her ears to their ribbons: lozenges laid to
 * one side and the other, two dark and two light in turn, with a tuft
 * below each bow.
 */
function braids(
  sway: number,
  dye: DyeInks,
  ribbon: DyeInks,
  braid: Braid,
): Art {
  const { links, step, width } = braid;
  let dark = "";
  let light = "";
  let tufts = "";
  const bows: PaintCommand[] = [];
  for (const side of [-1, 1]) {
    let x = side * braid.x;
    let y = EAR;
    let fall = 0;
    for (let i = 0; i < links; i++) {
      const along = i / links;
      // A braid leaves the head leaning out and hangs straight by its end,
      // and its end swings further than its top, as a rope's does.
      fall = side * braid.lean * (1 - along) ** 2 - sway * (0.7 + 0.6 * along);
      const [ux, uy] = polar(1, 180 - fall);
      const reach = (i % 2 ? 1 : -1) * side * width * 0.42;
      const lozenge =
        `M${pts(x + ux * step * 0.25 + uy * reach, y + uy * step * 0.25 - ux * reach)} ` +
        `L${pts(x + ux * step * 0.85, y + uy * step * 0.85)} `;
      if ((i >> 1) % 2) light += lozenge;
      else dark += lozenge;
      x += ux * step;
      y += uy * step;
    }
    for (const spread of [-26, 0, 26]) {
      const [dx, dy] = polar(width, 180 - fall + spread);
      tufts += `M${pts(x, y)} l${pts(dx, dy)} `;
    }
    bows.push(
      ...group(
        `translate(${pts(x, y)}) rotate(${String(r1(-fall))})`,
        bow(0, -2, braid.bow, ribbon.main, ribbon.dark),
      ),
    );
  }
  // The light lozenges go on last, so each dark one tucks under its neighbors.
  return [
    ...stroke(tufts.trim(), dye.main, width * 0.64),
    ...stroke(dark.trim(), dye.dark, width),
    ...stroke(light.trim(), dye.light, width),
    ...bows,
  ];
}

/**
 * Returns the path of her lashes: 3 at the outer corner of an open eye, 2
 * where a closed or a smiling eye ends, and none on a cross one.
 */
function lashes(face: Face, gaze: Required<EyeShift>): string {
  let d = "";
  for (const side of [-1, 1] as const) {
    const cx = side * EYES.apart + gaze.dx;
    const cy = EYES.y + gaze.dy;
    // As eyes() draws them: a wink is one eye open and one smiling.
    const kind = eyeKindOf(face, side);
    if (kind === "rest" || kind === "wide") {
      const rx = EYES.rx * (kind === "wide" ? WIDE_EYE : 1);
      const ry = EYES.ry * (kind === "wide" ? WIDE_EYE : 1);
      for (const at of OPEN_LASHES) {
        const [ux, uy] = polar(1, side * at);
        d += `M${pts(cx + ux * rx * 0.9, cy + uy * ry * 0.9)} L${pts(cx + ux * (rx + 5.5), cy + uy * (ry + 5))} `;
      }
    } else {
      for (const [x1, y1, x2, y2] of SHUT_LASHES[kind]) {
        d += `M${pts(cx + side * x1, cy + y1)} L${pts(cx + side * x2, cy + y2)} `;
      }
    }
  }
  return d.trim();
}

/**
 * Returns her face: the family's eyes, larger and lower as a child's are,
 * with her lashes.
 */
function faceOf(
  face: Face,
  inks: EyeInks,
  gaze: EyeShift,
  detail: Detail,
): Art {
  const size = detail.eyes;
  const scaled = { dx: (gaze.dx ?? 0) / size, dy: (gaze.dy ?? 0) / size };
  const lash = detail.fine ? lashes(face, scaled) : "";
  return group(
    `translate(0 ${String(r1(EYES.y + EYE_DROP))}) scale(${String(size)}) translate(0 ${String(-EYES.y)})`,
    [...eyes(face, inks, scaled), ...(lash ? stroke(lash, inks.eye, 3.3) : [])],
  );
}

/** Returns Liana standing on the ground, her disc's middle at the origin. */
function figure(inks: LianaInks, pose: LianaPose, detail: Detail): Art {
  const { dye, ribbon } = inks;
  const sway = pose.sway ?? 0;
  const squash = pose.squash ?? 1;
  const stand = `translate(0 ${String(r1(100 - (pose.lift ?? 0)))}) rotate(${String(r1(pose.tilt ?? 0))}) scale(${String(r1((1 / Math.sqrt(squash)) * 1000) / 1000)} ${String(r1(squash * 1000) / 1000)}) translate(0 -100)`;
  return group(stand, [
    ...body({ cut: CUT, charge: 1, dye }, { sway }),
    ...hair(dye, sway),
    ...(detail.fine
      ? [
          ...oval(-58, 34, 13.5, 9, dye.light),
          ...oval(58, 34, 13.5, 9, dye.light),
        ]
      : []),
    ...faceOf(pose.face ?? "rest", inks.eyes, pose.gaze ?? {}, detail),
    ...braids(sway, dye, ribbon, detail.braid),
    ...group(
      "translate(40 -104) rotate(16)",
      bow(0, 0, detail.bow, ribbon.main, ribbon.dark),
    ),
  ]);
}

/** Returns Liana whole in a mode's colors, centered on the origin in the doll's units, in a pose. */
export function liana(mode: ColorMode, pose: LianaPose = {}): Art {
  return figure(lianaInks(mode), pose, WHOLE);
}

/**
 * Returns Liana small in a mode's colors, for a bar or a card: her whole
 * silhouette, braids and bows included, inside a square `half` from its
 * middle at (cx, cy) to each side, making a face.
 */
export function lianaMark(
  mode: ColorMode,
  cx: number,
  cy: number,
  half: number,
  face: Face = "rest",
): Art {
  return group(
    `translate(${pts(cx, cy)}) scale(${String(r1((half / MARK.half) * 1000) / 1000)}) translate(0 ${String(-MARK.y)})`,
    figure(lianaInks(mode), { face }, SMALL),
  );
}

/** Describes Liana's pictures: her whole, her mark, and her mark glad, as the house card greets the player with. */
export interface LianaPictures {
  readonly whole: Painting;
  readonly mark: Painting;
  readonly glad: Painting;
}

/** The boxes her pictures show, in the doll's units, as the design's files of her show them. */
const LIANA_VIEWS = {
  whole: [0, -6, 190],
  mark: [0, 0, 128],
  glad: [0, 0, 128],
} as const satisfies Readonly<Record<keyof LianaPictures, View>>;

/** Returns Liana's pictures in a mode: her whole at rest, and her mark as large as her picture's box, at rest and glad. */
function picturesIn(mode: ColorMode): LianaPictures {
  const [x, y, half] = LIANA_VIEWS.mark;
  return {
    whole: pictureOf(LIANA_VIEWS.whole, liana(mode)),
    mark: pictureOf(LIANA_VIEWS.mark, lianaMark(mode, x, y, half)),
    glad: pictureOf(LIANA_VIEWS.glad, lianaMark(mode, x, y, half, "happy")),
  };
}

/** Every face Liana makes at her welcome: at rest, blinking, glad as a choice is made, and looking at the choice on the left, Grant wishes, or on the right, Just play. */
export const WELCOME_FACES = [
  "rest",
  "blink",
  "glad",
  "left",
  "right",
] as const satisfies readonly string[];

/** A face Liana makes at her welcome, such as "glad". */
export type WelcomeFace = (typeof WELCOME_FACES)[number];

/** Her pose for each face of her welcome, her eyes moved as far aside as the design's sheet of her moves them, and down, to look at a choice under her. */
const WELCOME_POSES = {
  rest: {},
  blink: { face: "blink" },
  glad: { face: "happy" },
  left: { gaze: { dx: -7, dy: 4 } },
  right: { gaze: { dx: 7, dy: 4 } },
} as const satisfies Readonly<Record<WelcomeFace, LianaPose>>;

/** Returns Liana whole at her welcome in a mode, making one of its faces, in the box her whole picture shows. */
export function lianaWelcoming(mode: ColorMode, face: WelcomeFace): Painting {
  return pictureOf(LIANA_VIEWS.whole, liana(mode, WELCOME_POSES[face]));
}

/** Liana's pictures in each mode, each drawn once, for the shell to show as `svgOf()` writes them. */
export const LIANA_PICTURES = {
  dark: picturesIn("dark"),
  light: picturesIn("light"),
} as const satisfies Readonly<Record<ColorMode, LianaPictures>>;
