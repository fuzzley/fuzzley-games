// The wave in play's field as it stands at a step, beyond what storage keeps
// of it (`kept_field.ts`): the ship as it flew, its line in tow, the crew,
// each rock's slot, the shots, the pickups, the sparks, the stray adrift, the
// crew knocked loose, the comets, the burrs and the effects in play. A bug
// report carries it, so that the field its saved game takes up, with this
// laid on, plays on as the player's did, step for step.

import { recordOf } from "@fz/core/records";
import type { WeaponId } from "../catalog/weapons";
import type { Burr } from "../hazards/burrs";
import type { Comet } from "../hazards/comets";
import type { Loose } from "../hazards/loose";
import type { Stray } from "../hazards/strays";
import type { Floating } from "../rocks/drops";
import { EFFECT_KINDS, type Effects } from "../rocks/pickups";
import { type Rock, isFree } from "../rocks/rocks";
import type { Crew } from "../ship/pilots";
import type { Ship } from "../ship/ship";
import type { Shot } from "../ship/shots";
import type { TowLink } from "../ship/tow";
import type { Spark } from "../sparks/sparks";
import type { Field } from "./field";

/**
 * The records of a kind the field makes once, each in its slot, null for
 * one free, up to the last in play, the rest free too.
 */
export type Slots<T> = readonly (T | null)[];

/**
 * What of a rock storage doesn't keep: the slot it fills, the step it was
 * laid at, which a blast and a shot flown on through rocks go by, and how
 * its pass by the pod stands.
 */
export type RockMoment = Pick<Rock, "slot" | "laidAt" | "pass">;

/**
 * The wave in play's field at a step, beyond what storage keeps of it: what
 * moves on it, each in the slot it fills, the crew as the field holds them,
 * the crew knocked loose among none of them, and the effects in play with
 * what they change.
 */
export interface FieldMoment {
  /** The ship as it flew: its place, speed and heading, its dash, its guard, the burrs clinging and what it last held. */
  readonly ship: Ship;
  /** Each link riding in tow, the first nearest the ship. */
  readonly tow: readonly TowLink[];
  readonly crew: Crew;
  /** What storage doesn't keep of each rock, in the order it keeps them. */
  readonly rocks: readonly RockMoment[];
  /** The shots in flight. */
  readonly shots: Slots<Shot>;
  /** The steps until the weapon in hand can fire again. */
  readonly reloadSteps: number;
  readonly weapon: WeaponId;
  readonly effects: Effects;
  readonly shielded: boolean;
  readonly pullReach: number;
  /** How fast the rocks go against their own speed, which Slow changes. */
  readonly pace: number;
  /** The pickups floating. */
  readonly pickups: Slots<Floating>;
  /** The sparks out. */
  readonly sparks: Slots<Spark>;
  /** The stray adrift, or null for none. */
  readonly stray: Stray | null;
  /** The step the next stray comes at, which storage counts from a stray adrift as gone. */
  readonly nextStrayAt: number;
  /** The crew knocked loose, out on the field. */
  readonly loose: Slots<Loose>;
  /** The comets on their way, warned of or crossing. */
  readonly comets: Slots<Comet>;
  /** The burrs adrift. */
  readonly burrs: Slots<Burr>;
}

/**
 * Returns the field's moment: copies of what moves on it and of the
 * effects, made at once, as the field changes them in place, and its crew,
 * which it replaces whole; or null for a field with no ship, whose run is
 * over.
 */
export function momentOf(field: Field): FieldMoment | null {
  const { ship } = field;
  if (!ship) return null;
  return {
    ship: copyShip(ship),
    tow: field.tow.slice(0, field.crew.tow.length).map((link) => ({ ...link })),
    crew: field.crew,
    rocks: field.rocks
      .filter((rock) => !isFree(rock))
      .map(({ slot, laidAt, pass }) => ({ slot, laidAt, pass })),
    shots: inPlay(field.shots.slots, isFlying, copyShot),
    reloadSteps: field.shots.reloadSteps,
    weapon: field.weapon,
    effects: recordOf(EFFECT_KINDS, (kind) => ({ ...field.effects[kind] })),
    shielded: field.shielded,
    pullReach: field.pullReach,
    pace: field.pace,
    pickups: inPlay(field.pickups, isLive, copyRecord),
    sparks: inPlay(field.sparks, isLive, copyRecord),
    stray: field.strays.adrift.live ? { ...field.strays.adrift } : null,
    nextStrayAt: field.strays.nextAt,
    loose: inPlay(field.loose, isLive, copyRecord),
    comets: inPlay(field.comets.slots, isLive, copyComet),
    burrs: inPlay(field.burrs.slots, isLive, copyRecord),
  };
}

/**
 * Lays a moment on the field its saved game takes up
 * (`layOutKeptField()`), whose rocks lie in its first slots as storage keeps
 * them: each is moved to its own slot, and everything the moment holds put
 * in its slot, a copy of it, each other slot of its kind freed.
 */
export function layMoment(field: Field, moment: FieldMoment): void {
  field.ship = copyShip(moment.ship);
  field.crew = moment.crew;
  for (const [link, laid] of field.tow.entries()) {
    const kept = moment.tow[link];
    if (kept) Object.assign(laid, kept);
  }
  layRocks(field.rocks, moment.rocks);
  laySlots(field.shots.slots, moment.shots, copyShot, (shot) => {
    shot.lifeSteps = 0;
  });
  field.shots.reloadSteps = moment.reloadSteps;
  field.weapon = moment.weapon;
  for (const kind of EFFECT_KINDS) {
    Object.assign(field.effects[kind], moment.effects[kind]);
  }
  field.shielded = moment.shielded;
  field.pullReach = moment.pullReach;
  field.pace = moment.pace;
  laySlots(field.pickups, moment.pickups, copyRecord, free);
  laySlots(field.sparks, moment.sparks, copyRecord, free);
  laySlots([field.strays.adrift], [moment.stray], copyRecord, free);
  field.strays.nextAt = moment.nextStrayAt;
  laySlots(field.loose, moment.loose, copyRecord, free);
  laySlots(field.comets.slots, moment.comets, copyComet, free);
  laySlots(field.burrs.slots, moment.burrs, copyRecord, free);
}

/** Returns a copy of a ship, and of what it last held. */
function copyShip(ship: Ship): Ship {
  return { ...ship, held: { ...ship.held } };
}

/** Returns a copy of a shot, and of the steps it flew on through rocks at. */
function copyShot(shot: Shot): Shot {
  return { ...shot, passedAt: [...shot.passedAt] };
}

/** Returns a copy of a comet, and of the steps it broke rocks in. */
function copyComet(comet: Comet): Comet {
  return { ...comet, smashedAt: [...comet.smashedAt] };
}

/** Returns a copy of a record that holds no list. */
function copyRecord<T extends object>(record: T): T {
  return { ...record };
}

/** Returns whether a record is on the field. */
function isLive(record: { readonly live: boolean }): boolean {
  return record.live;
}

/** Returns whether a shot is in flight. */
function isFlying(shot: Readonly<Shot>): boolean {
  return shot.lifeSteps > 0;
}

/** Takes a record off the field, freeing its slot. */
function free(record: { live: boolean }): void {
  record.live = false;
}

/**
 * Returns a copy of each record of a kind in play, in its slot, null for
 * each free, up to the last in play.
 */
function inPlay<T>(
  records: readonly T[],
  isIn: (record: T) => boolean,
  copy: (record: T) => T,
): Slots<T> {
  const slots = records.map((record) => (isIn(record) ? copy(record) : null));
  while (slots.length > 0 && slots[slots.length - 1] === null) slots.pop();
  return slots;
}

/**
 * Lays each record a moment holds of a kind in its slot, a copy of it, and
 * frees every other slot of the kind.
 */
function laySlots<T extends object>(
  records: readonly T[],
  kept: Slots<T>,
  copy: (record: T) => T,
  freeSlot: (record: T) => void,
): void {
  for (const [slot, record] of records.entries()) {
    const laid = kept[slot];
    if (laid) {
      Object.assign(record, copy(laid));
    } else {
      freeSlot(record);
    }
  }
}

/**
 * Moves each rock storage kept, from the first slots it is laid in, to its
 * own, with the step it was laid at and its pass, and frees every other
 * slot.
 */
function layRocks(rocks: readonly Rock[], kept: readonly RockMoment[]): void {
  const laid = rocks
    .filter((rock) => !isFree(rock))
    .map((rock) => ({ ...rock }));
  const bySlot = new Map(
    kept.map((moment, at) => [moment.slot, { ...laid[at], ...moment }]),
  );
  for (const rock of rocks) {
    const moved = bySlot.get(rock.slot);
    if (moved) {
      Object.assign(rock, moved);
    } else {
      rock.live = false;
      rock.goesOffAt = 0;
    }
  }
}
