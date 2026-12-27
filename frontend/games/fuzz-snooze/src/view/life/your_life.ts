import { clamp, lerp } from "@fz/core/math";
import type { FieldView } from "../../rules/field/field";
import { RUG_MIDDLE } from "../../rules/field/sky";
import { STEP_S, stepsIn } from "../../rules/stepper";
import type { Tuning } from "../../rules/tuning";
import type { You } from "../../rules/you/you";
import { type Face, FULL_LIFT } from "../art/frame_names";
import type { Feel } from "../feel";
import { breathOf } from "./breath";
import type { Moment } from "./moment";
import { type Pose, standAt } from "./pose";

/** The id you breathe by once asleep, which no sleeper has. */
const YOUR_ID = 0;

/** Describes what the view reads of the field to pose you by. */
export type YourField = Pick<FieldView, "you" | "over" | "waiting">;

/**
 * Poses you from frame to frame: leaning into a slide and into a push,
 * looking the way you go, sagging while drowsy and once the game is over,
 * your fur as high as your static.
 *
 * You slide at full speed at once, so it remembers how far you lean, look
 * and sag, and brings each over a few frames to where you now should.
 */
export class YourLife {
  /** The play's milliseconds at the last pose, long ago before the first, which so starts where you should be. */
  private posedAt = -Infinity;
  /** How far you lean, in degrees clockwise. */
  private lean = 0;
  /** How far to the side you look, from -1 at the left to 1. */
  private aside = 0;
  /** How far you sag, from 0 upright to 1. */
  private sag = 0;

  /** Poses you as a frame draws you at a moment. */
  pose(pose: Pose, { you, over, waiting }: YourField, moment: Moment): void {
    const { playMs, share, settled, feel, tuning } = moment;
    const moves = !over && !waiting;
    const speed = moves ? (you.x - you.lastX) / STEP_S : 0;
    const pushing = moves ? you.pushing : 0;
    const drowsy = you.drowsy > 0;

    const near = 1 - Math.exp((this.posedAt - playMs) / feel.leanMs);
    this.posedAt = playMs;
    this.lean = lerp(this.lean, leanAt(speed, pushing, feel), near);
    this.aside = lerp(this.aside, asideAt(speed, pushing, tuning), near);
    this.sag = lerp(this.sag, drowsy ? 1 : settled, near);

    standAt(pose, lerp(you.lastX, you.x, share), RUG_MIDDLE);
    const breath = over ? this.sag * breathOf(YOUR_ID, moment) : 0;
    pose.wide = lerp(1, feel.sagWide, this.sag) - breath;
    pose.tall = lerp(1, feel.sagTall, this.sag) + breath;
    pose.turnDegrees = this.lean;
    pose.face = faceOf(you, over);
    pose.lift = drowsy || over ? 0 : liftOf(you, moment);
    pose.lookAside = this.aside * feel.lookAside;
    pose.lookUp = lerp(feel.lookUp, -feel.lookDrowsy, this.sag);
  }
}

/** Returns how far you come to lean at a speed, in widths a second, and against a napper pushed one way, in degrees clockwise. */
function leanAt(speed: number, pushing: number, feel: Feel): number {
  const { leanDegrees, leanMostDegrees, pushLeanDegrees } = feel;
  const slid = clamp(speed * leanDegrees, -leanMostDegrees, leanMostDegrees);
  return slid + pushing * pushLeanDegrees;
}

/** Returns how far to the side you come to look, from -1 at the left to 1: at a napper you push, or the way you slide, all the way at full speed. */
function asideAt(
  speed: number,
  pushing: number,
  { slideSpeed }: Tuning,
): number {
  return pushing === 0 ? clamp(speed / slideSpeed, -1, 1) : pushing;
}

/** Returns the face you wear. */
function faceOf({ drowsy, wide }: Readonly<You>, over: boolean): Face {
  if (over) return "asleep";
  if (drowsy > 0) return "peeking";
  return wide > 0 ? "wide" : "open";
}

/** Returns how far your fur stands, by how full your static is. */
function liftOf(you: Readonly<You>, { tuning }: Moment): number {
  return FULL_LIFT * Math.min(1, you.static / stepsIn(tuning.staticMs));
}
