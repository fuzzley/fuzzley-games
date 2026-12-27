import type { CellFit } from "@fz/phaser/layout";
import type { HeldWays } from "./held_ways";
import type { SlidePlace } from "./slide_place";
import { DRAG_SPEEDS, type TouchSettings, type TouchWay } from "./touch";

/**
 * How many fingers the scene follows at once, as it adds pointers for: one
 * that slides you, and another that comes down before the first lifts.
 */
export const MOST_FINGERS = 2;

/** The mouse's main button, which is as a finger while it is held. */
const MAIN_BUTTON = 0;

/** Describes a finger or the mouse at an event of its own, as Phaser's pointer has it. */
export interface PointerView {
  /** Tells pointers apart: the mouse has one, and each finger its own. */
  readonly id: number;
  /** Where it is across the canvas, in device pixels. */
  readonly x: number;
  /** Whether it is a finger, rather than the mouse. */
  readonly wasTouch: boolean;
  /** The mouse button just pressed or let go: 0 is the main one. */
  readonly button: number;
  /** Whether the browser took its touch away, as a gesture of its own began. */
  readonly wasCanceled: boolean;
}

/** Says where the sky lies across the canvas, in device pixels: its left edge, and how large a width is, as `layoutOf()` has them. */
export type SkyAcross = Pick<CellFit, "x" | "cell">;

/** Describes a finger held on the canvas. */
interface Finger {
  readonly id: number;
  /** The way it slides you, as the settings had it when it came down. */
  readonly way: TouchWay;
  /** How many times its own travel a drag slides you. */
  readonly times: number;
  /** Where it last was across the canvas, in device pixels, or null from when the canvas changed under it until it moves. */
  x: number | null;
}

/**
 * Reads the fingers held on the canvas, and the mouse as one while its main
 * button is held, into the place they slide you to.
 *
 * The finger that came down last slides you, the way the settings had as it
 * did: a drag moves the place on as far as the finger travels, times the
 * drag speed, and stops you as it lifts; a tap sends you to where the finger
 * is, and on to there once it lifts; and with the buttons, a finger here
 * slides you nowhere. Any of them sends up sparks.
 *
 * As a drag lifts, a finger still down drags you on from its next move, so
 * one thumb takes over from the other. As a tap lifts, it doesn't, or one
 * held for its sparks would call you back from the place tapped as it
 * trembles.
 *
 * Once all that is held is let go of ({@link HeldWays.letGo}), as when the
 * player looks away, each finger down counts for nothing until it is put
 * down again, and the place one sent you to is forgotten.
 */
export class Fingers {
  /** Those down, the last to come down last. */
  private readonly down: Finger[] = [];
  /** The one that slides you, the last to come down, kept as a tap lifts, or null for none. */
  private sliding: Finger | null = null;
  /** Whether one came down since the last {@link read}, though it may have lifted since. */
  private cameDown = false;
  /** {@link HeldWays.timesLetGo} as the fingers were last let go of with it. */
  private timesLetGo: number;

  constructor(
    private readonly held: HeldWays,
    private readonly slide: SlidePlace,
    private sky: SkyAcross,
  ) {
    this.timesLetGo = held.timesLetGo;
  }

  /**
   * Takes where the sky now lies, which slides you nowhere by itself: a drag
   * goes on from where its finger next is.
   *
   * Call it before handing on a move over a canvas that changed, which would
   * be read by where the sky lay before.
   */
  measure(sky: SkyAcross): void {
    this.sky = sky;
    for (const finger of this.down) finger.x = null;
  }

  /** Takes a finger put down, or the mouse's main button pressed, to slide you as the settings now have it. */
  press(pointer: PointerView, { way, dragSpeed }: TouchSettings): void {
    if (!isFinger(pointer)) return;
    this.dropLetGo();
    // One under the id of another whose lift was lost is a new finger.
    this.remove(pointer.id);
    const { id, x } = pointer;
    this.sliding = { id, way, times: DRAG_SPEEDS[dragSpeed], x };
    this.down.push(this.sliding);
    this.cameDown = true;
    switch (way) {
      case "drag":
        this.slide.stop();
        break;
      case "tap":
        this.slide.goTo(this.placeAt(x));
        break;
      case "buttons":
        break;
    }
  }

  /** Takes a pointer moved, which changes nothing unless it is held down. */
  move({ id, x }: PointerView): void {
    const finger = this.find(id);
    if (finger === undefined) return;
    const from = finger.x;
    finger.x = x;
    if (finger !== this.sliding) return;
    switch (finger.way) {
      case "drag":
        if (from === null) return;
        this.slide.moveBy(((x - from) / this.sky.cell) * finger.times);
        break;
      case "tap":
        this.slide.goTo(this.placeAt(x));
        break;
      case "buttons":
        break;
    }
  }

  /** Takes a finger lifted, or the mouse's main button let go; one the browser took away sends you nowhere, even by a tap. */
  lift(pointer: PointerView): void {
    if (!isFinger(pointer)) return;
    const finger = this.find(pointer.id);
    this.remove(pointer.id);
    if (finger === undefined || finger !== this.sliding) return;
    switch (finger.way) {
      case "drag":
        this.slide.stop();
        this.sliding = this.down.at(-1) ?? null;
        break;
      case "tap":
        if (pointer.wasCanceled) this.slide.stop();
        break;
      case "buttons":
        break;
    }
  }

  /**
   * Returns whether any is down, or came down and lifted since the last
   * frame, as a touchpad's tap does.
   *
   * Call it once a frame, before the place is read, since it is what forgets
   * the place as the fingers are let go of.
   */
  read(): boolean {
    this.dropLetGo();
    const { cameDown } = this;
    this.cameDown = false;
    return cameDown || this.down.length > 0;
  }

  /** Drops the fingers down, and where one sent you, if all that is held was let go of since they were last read. */
  private dropLetGo(): void {
    const { timesLetGo } = this.held;
    if (timesLetGo === this.timesLetGo) return;
    this.timesLetGo = timesLetGo;
    this.down.length = 0;
    this.cameDown = false;
    this.slide.stop();
  }

  /** Returns the finger down with a pointer's id, if one is. */
  private find(id: number): Finger | undefined {
    return this.down.find((finger) => finger.id === id);
  }

  /** Forgets the finger down with a pointer's id, if one is. */
  private remove(id: number): void {
    const at = this.down.findIndex((finger) => finger.id === id);
    if (at >= 0) this.down.splice(at, 1);
  }

  /** Returns the place on the sky at one across the canvas, in widths from its left edge. */
  private placeAt(x: number): number {
    return (x - this.sky.x) / this.sky.cell;
  }
}

/** Returns whether what a pointer pressed or let go counts as a finger: a finger itself, or the mouse's main button. */
function isFinger({ wasTouch, button }: PointerView): boolean {
  return wasTouch || button === MAIN_BUTTON;
}
