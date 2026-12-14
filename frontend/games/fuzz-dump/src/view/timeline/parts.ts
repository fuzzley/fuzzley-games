// What a moment's effects show at a time from their start, resolved to
// what the scene draws, each place in squares from the board's top left
// corner: each bolt of static to its head and the spark there, each tuft
// thrown, the points and a chain's mark; and how far the board is shaken.
// The scene keeps no number of its own for them.

import { SHARED_EASE } from "@fz/core/easing";
import { lerp } from "@fz/core/math";
import { type Shift, shakeOf } from "@fz/core/motion";
import { hashShareOf } from "@fz/core/random";
import type { KindId } from "../../rules/clumps/shapes";
import type { Feel } from "./feel";
import type { Place, TimelineEffect } from "./timeline";

/** Describes an effect under way at one time, and how long since it began. */
export interface LiveEffect {
  readonly effect: TimelineEffect;
  readonly sinceMs: number;
}

/** Describes what an effect shows at one time, as the scene draws it, each place in squares. */
export type EffectPart =
  /**
   * A bolt of static along a row, from where it sets off to where it ends,
   * shown as far as its head has come, its shape
   * `boltShapeOf(wave, row, flicker)`'s.
   */
  | {
      readonly what: "bolt";
      readonly wave: number;
      readonly row: number;
      readonly from: Place;
      readonly to: Place;
      readonly head: Place;
      /** A count that steps as the bolt flickers, held at 0 for Less motion. */
      readonly flicker: number;
      readonly alpha: number;
    }
  /** A spark of static: at a bolt's head as it runs, or a sparks effect's. */
  | { readonly what: "spark"; readonly at: Place; readonly alpha: number }
  /** A tuft of a kind's fur. */
  | {
      readonly what: "tuft";
      readonly at: Place;
      readonly kind: KindId;
      /** How far it is turned, in radians. */
      readonly turn: number;
      /** How large it is, 1 at its frame's own size. */
      readonly scale: number;
      readonly alpha: number;
    }
  /** The points a wave scored, written "+100". */
  | {
      readonly what: "score";
      readonly at: Place;
      readonly points: number;
      readonly alpha: number;
    }
  /** A wave's place in a chain, written "×2". */
  | {
      readonly what: "chain";
      readonly at: Place;
      readonly times: number;
      readonly alpha: number;
    };

/** Salts the draws of each tuft's throw, one for each number drawn. */
const TUFT_SALTS = {
  life: 0x6c696665,
  angle: 0x616e676c,
  speed: 0x73706564,
  turn: 0x7475726e,
} as const;

/** How far a shake's fade leaves it, which `shakeOf()` is handed: none, as its reach is worked out first. */
const UNFADED = (): number => 1;

/** Returns how long an effect lasts from its start, in the feel it plays in. */
export function lastingMsOf(effect: TimelineEffect, feel: Feel): number {
  switch (effect.what) {
    case "bolt":
      return effect.ms + feel.boltFadeMs;
    case "tufts":
      return feel.tuftMostMs;
    case "sparks":
    case "score":
    case "chain":
    case "shake":
      return effect.ms;
  }
}

/** Returns what the effects under way show, in the order they began. */
export function partsOf(
  live: readonly LiveEffect[],
  feel: Feel,
): readonly EffectPart[] {
  const parts: EffectPart[] = [];
  for (const { effect, sinceMs } of live) {
    switch (effect.what) {
      case "bolt":
        boltParts(effect, sinceMs, feel, parts);
        break;
      case "sparks":
        parts.push({
          what: "spark",
          at: effect.at,
          alpha: 1 - doneOf(sinceMs, effect.ms),
        });
        break;
      case "tufts":
        tuftParts(effect, sinceMs, feel, parts);
        break;
      case "score":
      case "chain":
        parts.push(linePart(effect, sinceMs, feel));
        break;
      case "shake":
        break;
    }
  }
  return parts;
}

/**
 * Writes how far the widest of the board's shakes under way moves it,
 * in device pixels, into a record and returns it.
 *
 * Every shake swings on the moment's clock, as the design's page shakes on
 * its own, so a wider shake that takes over carries the board on from
 * where it was rather than jumping back to the start of its swing.
 */
export function shiftOf(
  live: readonly LiveEffect[],
  feel: Feel,
  into: Shift,
): Shift {
  into.x = 0;
  into.y = 0;
  let widest = 0;
  for (const { effect, sinceMs } of live) {
    if (effect.what !== "shake") continue;
    const reach =
      sinceMs <= effect.holdMs
        ? effect.px
        : effect.px * 0.5 ** ((sinceMs - effect.holdMs) / feel.shakeHalfMs);
    if (reach > widest) {
      widest = reach;
      // The timeline ends each shake; this only swings it.
      shakeOf(
        effect.atMs + sinceMs,
        Number.POSITIVE_INFINITY,
        reach,
        UNFADED,
        into,
      );
    }
  }
  return into;
}

/** Adds a bolt of static as it stands a time from its start: its head running along its row, a spark there, then the bolt fading. */
function boltParts(
  effect: Extract<TimelineEffect, { what: "bolt" }>,
  sinceMs: number,
  feel: Feel,
  parts: EffectPart[],
): void {
  const { from, to, ms } = effect;
  const run = doneOf(sinceMs, ms);
  const head = {
    x: lerp(from.x, to.x, run),
    y: lerp(from.y, to.y, run),
  };
  parts.push({
    what: "bolt",
    wave: effect.wave,
    row: effect.row,
    from,
    to,
    head,
    flicker: Math.floor(sinceMs / feel.boltFlickerMs),
    alpha: sinceMs < ms ? 1 : 1 - (sinceMs - ms) / feel.boltFadeMs,
  });
  if (sinceMs < ms) parts.push({ what: "spark", at: head, alpha: 1 });
}

/**
 * Adds the tufts of a throw still in the air a time from its start. Each
 * is thrown its own way, as fast and for as long as its draws say, slowed
 * by the air and falling, and fades as it goes.
 */
function tuftParts(
  effect: Extract<TimelineEffect, { what: "tufts" }>,
  sinceMs: number,
  feel: Feel,
  parts: EffectPart[],
): void {
  const { id, atMs, at, kind } = effect;
  const seconds = sinceMs / 1000;
  const slowed = (1 - Math.exp(-seconds * feel.tuftDrag)) / feel.tuftDrag;
  for (let index = 0; index < effect.count; index++) {
    const lifeMs =
      feel.tuftLeastMs +
      (feel.tuftMostMs - feel.tuftLeastMs) *
        hashShareOf(id, index, atMs, TUFT_SALTS.life);
    if (sinceMs >= lifeMs) continue;
    const angle = 2 * Math.PI * hashShareOf(id, index, atMs, TUFT_SALTS.angle);
    const speed =
      feel.tuftSpeed +
      feel.tuftSpeedSpread * hashShareOf(id, index, atMs, TUFT_SALTS.speed);
    const done = sinceMs / lifeMs;
    parts.push({
      what: "tuft",
      at: {
        x: at.x + Math.cos(angle) * speed * slowed,
        y:
          at.y +
          (Math.sin(angle) * speed - feel.tuftLift) * slowed +
          feel.tuftFall * seconds * seconds,
      },
      kind,
      turn: 2 * Math.PI * hashShareOf(id, index, atMs, TUFT_SALTS.turn),
      scale: 1,
      alpha: 1 - done * done,
    });
  }
}

/** Returns the points or a chain's mark as it stands a time from its start: rising, then fading out at the end. */
function linePart(
  effect: Extract<TimelineEffect, { what: "score" | "chain" }>,
  sinceMs: number,
  feel: Feel,
): EffectPart {
  const done = doneOf(sinceMs, effect.ms);
  const at = {
    x: effect.at.x,
    y: effect.at.y - feel.scoreRise * SHARED_EASE.out(done),
  };
  const alpha =
    done < feel.scoreFadeFrom
      ? 1
      : 1 - (done - feel.scoreFadeFrom) / (1 - feel.scoreFadeFrom);
  return effect.what === "score"
    ? { what: "score", at, points: effect.points, alpha }
    : { what: "chain", at, times: effect.times, alpha };
}

/** Returns how far through its time an effect is, from 0 to 1: all the way for one of no time. */
function doneOf(sinceMs: number, ms: number): number {
  return ms > 0 ? Math.min(1, sinceMs / ms) : 1;
}
