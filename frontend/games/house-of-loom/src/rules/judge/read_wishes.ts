// A visit's wishes read from JSON, as the design's files write them: each
// of a look's 31 kinds and a room's 8, plain or secret. A wish is read only
// where every field is its kind's, and it has no other.

import { isCount, isListOf, isRecord, listOf } from "@fz/core/json";
import { isOneOf, itemAt } from "@fz/core/records";
import type { Wishes } from "@fz/dress-up/rules/wishes";
import { isCharge } from "../catalog/charges";
import { isDyeId } from "../catalog/dyes";
import { isPatternId } from "../catalog/patterns";
import { isRoomThingId } from "../catalog/room_things";
import { isWornSlot } from "../catalog/slots";
import { isSpotId } from "../catalog/spots";
import { isStyleId } from "../catalog/styles";
import { isThingId } from "../catalog/wardrobe";
import {
  LOOK_WISH_KINDS,
  type LookWish,
  ROOM_WISH_ASKS,
  type RoomWish,
  type VisitWish,
} from "./wishes";

/** Checks a field of a wish read from JSON, and where it passes, tells the field's type. */
type Check<T> = (value: unknown) => value is T;

/** Describes a wish's fields but the one that tags its kind. */
type Fields<W> = Omit<W, "kind" | "ask">;

/**
 * Describes the checks of a wish's fields: one for each but the one that
 * tags its kind, an optional one's too, each telling its field's type.
 *
 * A kind with no other field takes a record that can hold no check, which
 * a mapped type over no keys, `{}`, would let one by.
 */
type Checks<W> = [keyof Fields<W>] extends [never]
  ? Readonly<Record<string, never>>
  : { readonly [K in keyof Fields<W>]-?: Check<Fields<W>[K]> };

/** Returns a check that passes a list of 2 values that each pass another check. */
function isPairOf<T>(check: Check<T>): Check<readonly [T, T]> {
  return (value): value is readonly [T, T] =>
    isListOf(value, check) && value.length === 2;
}

/** Returns a check that passes a field left out, or one that passes another check. */
function optional<T>(check: Check<T>): Check<T | undefined> {
  return (value) => value === undefined || check(value);
}

/** Returns whether a value is words to read. */
function isWords(value: unknown): value is string {
  return typeof value === "string";
}

/** The checks of each kind of a look's wish, by its kind. */
const LOOK_CHECKS = {
  slot: { slot: isWornSlot },
  bare: { slots: (value) => isListOf(value, isWornSlot) },
  item: { id: isThingId, words: isWords },
  style: { style: isStyleId, count: isCount },
  both: { styles: isPairOf(isStyleId) },
  notStyle: { style: isStyleId },
  only: { style: isStyleId },
  place: { style: isStyleId },
  clingers: { count: isCount },
  furDye: { dye: isDyeId },
  wornDye: { dye: isDyeId, count: isCount },
  notDye: { dye: isDyeId },
  match: { slot: isWornSlot },
  matchFur: { count: isCount },
  allSame: { count: isCount },
  rainbow: { count: isCount },
  charge: { is: isCharge },
  notCharge: { is: isCharge },
  pattern: { id: optional(isPatternId) },
  newCut: {},
  newDye: {},
  newFur: {},
  dropped: {},
  allNew: {},
  newPlace: {},
  atMost: { count: isCount },
  atLeast: { count: isCount },
  full: {},
  copyThings: {},
  copyFur: {},
  copyPlace: {},
} as const satisfies {
  readonly [K in LookWish["kind"]]: Checks<Extract<LookWish, { kind: K }>>;
};

/** The checks of what each room's wish asks, by what it asks. */
const ROOM_CHECKS = {
  spot: { spot: isSpotId },
  bare: { spot: isSpotId },
  thing: { id: isRoomThingId },
  style: { style: isStyleId, count: isCount },
  noStyle: { style: isStyleId },
  dye: { dye: isDyeId, count: isCount },
  sameDye: { spots: isPairOf(isSpotId) },
  full: {},
} as const satisfies {
  readonly [A in RoomWish["ask"]]: Checks<Extract<RoomWish, { ask: A }>>;
};

/** Returns whether a record read from JSON has each field a kind of wish checks, and no field but those and the one that tags its kind. */
function hasFields(
  value: Readonly<Record<string, unknown>>,
  checks: Readonly<Record<string, (value: unknown) => boolean>>,
  tag: string,
): boolean {
  return (
    Object.entries(checks).every(([field, check]) => check(value[field])) &&
    Object.keys(value).every((key) => key === tag || Object.hasOwn(checks, key))
  );
}

/** Returns whether a value read from JSON is a look's wish of one of the 31 kinds. */
export function isLookWish(value: unknown): value is LookWish {
  if (!isRecord(value)) return false;
  const { kind } = value;
  return (
    isOneOf(kind, LOOK_WISH_KINDS) &&
    hasFields(value, LOOK_CHECKS[kind], "kind")
  );
}

/** Returns whether a value read from JSON is a room's wish, asking one of the 8 things. */
export function isRoomWish(value: unknown): value is RoomWish {
  if (!isRecord(value)) return false;
  const { ask } = value;
  return (
    isOneOf(ask, ROOM_WISH_ASKS) && hasFields(value, ROOM_CHECKS[ask], "ask")
  );
}

/** The fields of a plain wish as a visit makes it. */
const PLAIN_FIELDS = { words: true, wish: true } as const;

/** The fields of a secret wish as a visit makes it. */
const SECRET_FIELDS = { ...PLAIN_FIELDS, secret: true, hint: true } as const;

/** Returns whether a value read from JSON is a wish as a visit makes it: its words and a wish that passes a check, and, where it is secret, `secret` and its hint. */
export function isVisitWish<W>(
  value: unknown,
  isWish: (wish: unknown) => wish is W,
): value is VisitWish<W> {
  if (!isRecord(value)) return false;
  const { words, wish, secret, hint } = value;
  const fields =
    secret === true && typeof hint === "string" ? SECRET_FIELDS : PLAIN_FIELDS;
  return (
    typeof words === "string" &&
    isWish(wish) &&
    Object.keys(value).every((key) => Object.hasOwn(fields, key))
  );
}

/** Returns a visit's 3 wishes read from JSON, each passing a check of what it asks, or null for a value that isn't 3 such wishes. */
export function readVisitWishes<W>(
  value: unknown,
  isWish: (wish: unknown) => wish is W,
): Wishes<VisitWish<W>> | null {
  const wishes = listOf(value, (item) =>
    isVisitWish(item, isWish) ? item : null,
  );
  if (wishes?.length !== 3) return null;
  return [itemAt(wishes, 0), itemAt(wishes, 1), itemAt(wishes, 2)];
}
