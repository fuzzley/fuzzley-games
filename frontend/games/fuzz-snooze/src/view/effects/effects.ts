import { Turns } from "@fz/core/turns";
import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import type { Place } from "../../rules/field/moving";
import { RUG_MIDDLE } from "../../rules/field/sky";
import { addFuzzball } from "../board/draws";
import type { Frame } from "../board/frame";
import { type Landings, LONG_LANDED } from "../life/landings";
import type { Moment } from "../life/moment";
import type { Pose } from "../life/pose";
import { Bolts } from "./bolts";
import {
  type RingFrame,
  addPuff,
  addRing,
  createPuff,
  createRing,
} from "./rings";
import { shake } from "./shake";
import { addTufts, createWake, poseFloat } from "./wakes";

/** How many wakes play out at once, more than wake in the 2 seconds one floats for. */
const MOST_WAKES = 48;

/** How many rings spread at once besides those of the wakes. */
const MOST_RINGS = 16;

/**
 * Plays out what each event of the field sets off, from the moment it was
 * heard until it has faded: a woken sleeper floats off and its tufts fly, a
 * ring spreads where one wakes, stirs or lands and where a yawn pops, a puff
 * of a yawn rises over you as you turn drowsy, and a jolt's static crackles
 * on its way and shakes the sky.
 */
export class Effects {
  private readonly wakes = new Turns(MOST_WAKES, createWake);
  private readonly rings = new Turns(MOST_RINGS, createRing);
  /** The puff over you, of which there is one at a time. */
  private readonly puffs = new Turns(1, createPuff);
  private readonly bolts = new Bolts();
  /** The play's milliseconds as the last jolt was heard, long ago before the first. */
  private joltedAt = -Infinity;

  /** Starts with nothing playing, given where the tumblers were last drawn as they fell, for one that is woken on its way over to its place. */
  constructor(private readonly landings: Landings) {}

  /** Starts what an event sets off, at the milliseconds of play it was heard at. */
  hear(event: Readonly<FieldEvent>, playMs: number): void {
    switch (event.kind) {
      case "wake":
        this.wake(event, playMs);
        return;
      case "stir":
      case "land":
        this.ring("ring", event, playMs);
        return;
      case "pop":
        this.ring("pop", event, playMs);
        return;
      case "drowsy":
        this.puffs.play(event.x, event.y, playMs);
        return;
      case "jolt":
        this.bolts.jolt(event, playMs);
        this.joltedAt = playMs;
        return;
      case "arc":
        this.bolts.arc(event, playMs);
        return;
      case "wave":
      case "wide":
      case "ready":
      case "spark":
      case "yawn":
      case "push":
      case "rock":
      case "roll":
      case "low":
      case "cleared":
      case "over":
        return;
    }
  }

  /** Adds all that plays out at a moment to a frame, each woken sleeper posed in turn by the pose handed in, over the fuzzballs already there. */
  addTo(frame: Frame, layout: CellFit, pose: Pose, moment: Moment): void {
    for (const wake of this.wakes.all) {
      if (poseFloat(pose, wake, moment)) {
        addFuzzball(frame.fuzzballs, layout, wake.kind, pose);
      }
      addTufts(frame.tufts, layout, wake, moment);
      addRing(frame.rings, layout, "ring", wake, moment);
    }
    for (const ring of this.rings.all) {
      addRing(frame.rings, layout, ring.frame, ring, moment);
    }
    for (const puff of this.puffs.all) {
      addPuff(frame.yawns, layout, puff, moment);
    }
    this.bolts.addTo(frame.bolts, layout, moment);
    shake(frame.shift, layout, this.joltedAt, moment);
  }

  /** Has a sleeper float off from where it woke. */
  private wake(
    { x, y, sleeper, serial }: Readonly<FieldEvent>,
    playMs: number,
  ): void {
    if (sleeper === null) return;
    const wake = this.wakes.play(x, y, playMs);
    wake.kind = sleeper;
    wake.serial = serial;
    // Taken as it wakes, before another comes to lie in its place.
    wake.fall = y === RUG_MIDDLE ? this.landings.fallTo(x) : LONG_LANDED;
  }

  /** Spreads a ring from a place. */
  private ring(
    frame: RingFrame,
    { x, y }: Readonly<Place>,
    playMs: number,
  ): void {
    this.rings.play(x, y, playMs).frame = frame;
  }
}
