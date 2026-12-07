import { type SceneRun, commandsOf } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import type { Field } from "../../rules/field/field";
import type { Rock } from "../../rules/rocks/rocks";
import {
  type FakeShell,
  type FilledRound,
  MIDDLE,
  bandsOf,
  roundsOf,
  scrolledBy,
  toMillionths,
} from "../../testing/belt_board";
import { placeRock } from "../../testing/field_picture";
import type { BeltScene } from "../belt_scene";

/** Returns the rock in a field's first slot, the keeper's large stone. */
export function keeperOf(field: Field): Rock {
  const [rock] = field.rocks;
  if (!rock?.live) throw new Error("No keeper on the field.");
  return rock;
}

/** Returns the serial of the last event logged on a shell's field. */
export function lastSerial(shell: FakeShell): number {
  return shell.field.events.latest;
}

/** Returns what a spec reads of the scene at each frame over a time, a frame's time apart. */
export function overTime<T>(
  run: SceneRun<BeltScene>,
  ms: number,
  frameMs: number,
  read: () => T,
): readonly T[] {
  return Array.from({ length: Math.round(ms / frameMs) }, () => {
    run.advance(frameMs, frameMs);
    return read();
  });
}

/** Returns how many of some images show. */
export function shownCount(
  images: readonly GameObjects.Components.Visible[],
): number {
  return images.filter((image) => image.visible).length;
}

/** Returns what each label of points that shows reads. */
export function pointsShown(scene: BeltScene): readonly string[] {
  return scene.kit.points.scored.all
    .filter(({ image }) => image.visible)
    .map(({ label }) => label);
}

/** Returns a place on the canvas rounded to a millionth of a pixel, so one worked out two ways reads the same. */
export function rounded({ x, y }: { readonly x: number; readonly y: number }): {
  readonly x: number;
  readonly y: number;
} {
  return { x: toMillionths(x), y: toMillionths(y) };
}

/** Returns whether two places on the canvas are the same, but for rounding. */
export function isAt(
  { x, y }: { readonly x: number; readonly y: number },
  at: { readonly x: number; readonly y: number },
): boolean {
  return Math.abs(x - at.x) < 1e-6 && Math.abs(y - at.y) < 1e-6;
}

/** Returns whether a round is a disc, its corners all as far from its middle. */
export function isDisc({ inner, outer }: FilledRound): boolean {
  return outer - inner < 1e-6;
}

/** Returns where each halo shows in a color, those that do, as its x and y on the canvas. */
export function halosIn(scene: BeltScene, color: number): readonly number[][] {
  return scene.kit.halos.halos.flatMap(({ images: [image] }) =>
    image?.visible && image.tintTopLeft === color ? [[image.x, image.y]] : [],
  );
}

/**
 * Breaks a rock on a shell's field as the rules do, taking it off the field
 * before its break is logged, the blow from a way.
 */
export function logBreak(
  shell: FakeShell,
  rock: Rock,
  wayX: number,
  wayY: number,
): void {
  rock.live = false;
  shell.field.events.addBreak(rock, 1, wayX, wayY);
}

/** Logs a boulder broken in the middle of a shell's field, struck from above. */
export function logBoulderBreak(shell: FakeShell): void {
  const boulder = placeRock(
    shell.field,
    "boulder",
    MIDDLE.x,
    MIDDLE.y,
    "boulder",
  );
  logBreak(shell, boulder, 0, 1);
}

/** Logs a ship lost in the middle of a shell's field, its pilot the third color. */
export function logShipLost(shell: FakeShell): void {
  shell.field.events.addPilot("lost", MIDDLE.x, MIDDLE.y, 2, shell.field.crew);
}

/** Describes what the flourishes that move show at a moment. */
export interface Shown {
  readonly shards: number;
  readonly breaks: number;
  readonly sparks: number;
  readonly flash: number;
  readonly rings: number;
  readonly blasts: number;
  readonly blastLit: boolean;
  readonly boulders: number;
  readonly trail: boolean;
  readonly bailing: boolean;
  readonly scrolled: { readonly x: number; readonly y: number };
}

/** What the flourishes that move show while none plays. */
export const NOTHING_PLAYING: Shown = {
  shards: 0,
  breaks: 0,
  sparks: 0,
  flash: 0,
  rings: 0,
  blasts: 0,
  blastLit: false,
  boulders: 0,
  trail: false,
  bailing: false,
  scrolled: { x: 0, y: 0 },
};

/** Returns what the flourishes that move show in a scene, as it now draws. */
export function playingIn(scene: BeltScene, shell: FakeShell): Shown {
  return {
    shards: scene.kit.debris.shards.getAliveParticleCount(),
    breaks:
      commandsOf(scene.kit.debris.dustGraphics).length +
      commandsOf(scene.kit.debris.breakGraphics).length,
    sparks: commandsOf(scene.kit.debris.sparkGraphics).length,
    flash: shownCount(scene.kit.rocks.flashes),
    rings: bandsOf(scene.kit.rings.graphics).length,
    blasts: roundsOf(scene.kit.blasts.graphics).length,
    blastLit: scene.kit.blasts.light.visible,
    boulders: commandsOf(scene.kit.boulders.graphics).length,
    trail: scene.kit.trail.outlines
      .flatMap(({ images }) => images)
      .some((image) => image.visible),
    bailing: scene.kit.strays.bailing.bubble.visible,
    scrolled: scrolledBy(scene, shell),
  };
}

/** Describes a held hit's flash as it shows: where it stands on the canvas, how high and far it reaches, how strong it is and its color. */
export interface FlashShown {
  readonly at: { readonly x: number; readonly y: number };
  readonly z: number;
  readonly radius: number;
  readonly intensity: number;
  readonly color: readonly number[];
}

/** Returns a scene's held hit's flash at its rock's edge as it shows, its place rounded, or null while it is out. */
export function flashOf(scene: BeltScene): FlashShown | null {
  const [flash] = scene.kit.rocks.flashes;
  if (!flash.visible) return null;
  return {
    at: rounded(flash),
    z: flash.z,
    radius: flash.radius,
    intensity: flash.intensity,
    color: [flash.color.r, flash.color.g, flash.color.b],
  };
}
