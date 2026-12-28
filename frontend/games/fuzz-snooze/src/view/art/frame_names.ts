// The names of the atlas's frames, the one list the art draws, the scene
// bakes and the frame it is handed names: each fuzzball's body as its fur
// stands, the eyes apart from it, all else that moves over the sky, and what
// lies still under it.

import { keysOf, recordOf } from "@fz/core/records";
import type { FuzzballFace } from "@fz/style/fuzzball";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";
import { FUZZBALLS, type Fuzzball } from "./fuzzballs";

/**
 * How far your fur stands off your body once your static is full, as a
 * fuzzball's lift, 0 at rest and 1 on end: past 1, so it reads as small as
 * you are drawn.
 */
export const FULL_LIFT = 1.6;

/** The steps your fur is baked at, from 0 at rest to 7 at {@link FULL_LIFT}, evenly apart. */
export const YOUR_FURS = [
  0, 1, 2, 3, 4, 5, 6, 7,
] as const satisfies readonly number[];

/** Names a step your fur is baked at. */
export type YourFur = (typeof YOUR_FURS)[number];

/** How far a sleeper's fur stands in each way it is baked: at rest, raised a little, as one that stirs has it, and on end as it wakes. */
export const SLEEPER_FURS = {
  rest: 0,
  raised: 0.45,
  woken: 1.5,
} as const satisfies Record<string, number>;

/** Names a way a sleeper's fur is baked. */
export type SleeperFur = keyof typeof SLEEPER_FURS;

/**
 * Names a frame of a fuzzball's body, without its eyes.
 *
 * At a scale of 1 the house's square for its kind is `FILL` of a width
 * across. The middle of the body's disc is the frame's middle, wherever the
 * house seats the disc in the square, so the eyes sit on every kind alike;
 * the fur may reach past the square.
 */
export type BodyFrame = `you-${YourFur}` | `${SleeperKind}-${SleeperFur}`;

/** Describes a frame of a fuzzball's body: whose, and how far its fur stands, as a fuzzball's lift. */
export interface BodyLook {
  readonly frame: BodyFrame;
  readonly lift: number;
}

/** Returns the frames of a sleeper's body, its fur lowest first. */
function sleeperBodies(kind: SleeperKind): readonly BodyLook[] {
  return keysOf(SLEEPER_FURS).map((fur) => ({
    frame: `${kind}-${fur}`,
    lift: SLEEPER_FURS[fur],
  }));
}

/** Every frame of each fuzzball's body, its fur lowest first, which the art draws. */
export const BODIES: Readonly<Record<Fuzzball, readonly BodyLook[]>> = {
  ...recordOf(SLEEPER_KINDS, sleeperBodies),
  you: YOUR_FURS.map((step) => ({
    frame: `you-${step}`,
    lift: (step * FULL_LIFT) / (YOUR_FURS.length - 1),
  })),
};

/** Returns the frame of a fuzzball's body whose fur stands nearest to a lift, the lower of two as near. */
export function bodyFrameOf(fuzzball: Fuzzball, lift: number): BodyFrame {
  let nearest: BodyLook | null = null;
  for (const look of BODIES[fuzzball]) {
    if (
      nearest === null ||
      Math.abs(look.lift - lift) < Math.abs(nearest.lift - lift)
    ) {
      nearest = look;
    }
  }
  if (nearest === null)
    throw new RangeError(`No body is baked of ${fuzzball}.`);
  return nearest.frame;
}

/** Every look of the eyes the atlas holds: the house's eyes at five of its faces, and one eye open, the game's own, which joins no list of the house's. */
export const EYES = [
  "rest",
  "blink",
  "squeeze",
  "eep",
  "happy",
  "peek",
] as const satisfies readonly (FuzzballFace | "peek")[];

/** Names a look of the eyes. */
export type Eyes = (typeof EYES)[number];

/** Names a frame of the eyes, which every fuzzball shares, drawn to a body's scale, its middle where the body's middle is as they look straight out. */
export type EyesFrame = `eyes-${Eyes}`;

/** The eyes each of a fuzzball's faces shows. */
export const FACES = {
  /** Awake: you, as you play. */
  open: "eyes-rest",
  /** Asleep: every sleeper, and you once the game is over. */
  asleep: "eyes-blink",
  /** One eye open: a sleeper that stirs, and you while drowsy. */
  peeking: "eyes-peek",
  /** Shut tight: a yawner stretching. */
  squeezed: "eyes-squeeze",
  /** Startled awake: a sleeper as it wakes, or as static is on its way to it. */
  woken: "eyes-eep",
  /** Smiling: a woken sleeper as it floats off. */
  smiling: "eyes-happy",
  /** Wide awake: you, for a while after you were drowsy. */
  wide: "eyes-eep",
} as const satisfies Record<string, EyesFrame>;

/** Names a face a fuzzball wears. */
export type Face = keyof typeof FACES;

/** What moves over the sky besides the fuzzballs and their tufts, a frame of each. */
export const MARKS = [
  /** A spark on its way up, about 0.6 widths tall at a scale of 1. */
  "spark",
  /** A yawn, and the puff of one as you turn drowsy: a ring about half a width across at a scale of 1, about the frame's middle, its breath over it. */
  "yawn",
  /** The ring that spreads at a wake, a stir or a landing, as large as {@link RING_RADII} has it. */
  "ring",
  /** The broken ring that spreads where a yawn is popped, as large as {@link RING_RADII} has it. */
  "pop",
] as const satisfies readonly string[];

/** Names one of {@link MARKS}. */
export type Mark = (typeof MARKS)[number];

/**
 * The radius each ring is drawn at, to the middle of its line, in widths at
 * a scale of 1: about as far as it spreads, so it is hardly ever drawn
 * larger than it was baked.
 */
export const RING_RADII = { ring: 0.85, pop: 0.5 } as const satisfies Partial<
  Record<Mark, number>
>;

/** Names a frame of what else moves over the sky, its middle in the frame's middle: a mark, or a tuft of a sleeper's fur, a little over a quarter of a width across at a scale of 1. */
export type SpriteFrame = Mark | `tuft-${SleeperKind}`;

/** The frame of each kind of sleeper's tuft. */
export const TUFTS: Readonly<Record<SleeperKind, SpriteFrame>> = recordOf(
  SLEEPER_KINDS,
  (kind): SpriteFrame => `tuft-${kind}`,
);

/** Names any frame of the atlas the scene draws with: a body, the eyes, what else moves, or what lies still under it all, a speck of the sky or the rug, as wide as the sky. */
export type FrameName = BodyFrame | EyesFrame | SpriteFrame | "speck" | "rug";

/** Every frame of the atlas the scene draws with, once each; the pictures the shell shows are further frames of it, named in `pictures.ts`. */
export const FRAMES: readonly FrameName[] = [
  ...FUZZBALLS.flatMap((fuzzball) =>
    BODIES[fuzzball].map(({ frame }) => frame),
  ),
  ...EYES.map((eyes): EyesFrame => `eyes-${eyes}`),
  ...MARKS,
  ...Object.values(TUFTS),
  "speck",
  "rug",
];
