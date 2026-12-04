// The visits' files read: a set of requests, and the guests with the room they
// stay in. Each JSON file beside this one, the four sets' and guests.json, is
// the design's, from docs/archive/fuzz-dress-up/requests/, copied as it is and
// formatted, so a visit is changed in the design's requests/ code, its JSON
// written again and copied here, never edited here alone. A reader takes each
// visit as its file writes it, tagged with its kind, and refuses a file the
// game can't read whole rather than dropping what it can't trust.

import { isListOf, isRecord, isWhole, unknownKey } from "@fz/core/json";
import { isKeyOf } from "@fz/core/records";
import { isBackdropId } from "../catalog/backdrops";
import { isCutId } from "../catalog/cuts";
import { isPatternId } from "../catalog/patterns";
import { ROOMS } from "../catalog/rooms";
import { isRoomThingId } from "../catalog/room_things";
import { isWornSlot } from "../catalog/slots";
import { isThingId } from "../catalog/wardrobe";
import type { Decor } from "../house/decor";
import { GUEST_ROOM } from "../house/guest_room";
import { isLookWish, isRoomWish, readVisitWishes } from "../judge/read_wishes";
import type { Look } from "../look/look";
import { readLook } from "../look/saved_look";
import type {
  Gift,
  GuestVisit,
  Kept,
  RequestVisit,
  Visit,
  VisitOfKind,
} from "./visit";

/** Describes a set of requests, as its file writes it: its id, its name, what its requests bring in, and its requests, in order. */
export interface RequestSet {
  readonly id: string;
  readonly name: string;
  /** What its requests bring in, as the design says it. */
  readonly brings: string;
  readonly requests: readonly VisitOfKind<"request">[];
}

/** Describes the guests, as their file writes them: the room they stay in, that room as each guest finds it, and the guests, in order. */
export interface GuestList {
  readonly room: typeof GUEST_ROOM;
  readonly startsAs: Decor;
  readonly guests: readonly VisitOfKind<"guest">[];
}

/** Throws an error that says what is wrong with a file. */
type Fail = (problem: string) => never;

/** The keys a set's file may have, so one a typo misspells isn't left unread. */
const SET_KEYS = {
  id: true,
  name: true,
  brings: true,
  requests: true,
} as const satisfies Readonly<Record<keyof RequestSet, true>>;

/** The keys the guests' file may have. */
const GUEST_LIST_KEYS = {
  room: true,
  startsAs: true,
  guests: true,
} as const satisfies Readonly<Record<keyof GuestList, true>>;

/** The keys a guest may have in its file. */
const GUEST_KEYS = {
  number: true,
  id: true,
  name: true,
  says: true,
  arrives: true,
  wishes: true,
  gift: true,
  thanks: true,
} as const satisfies Readonly<Record<keyof GuestVisit, true>>;

/** The keys a request may have in its file: a guest's, what it keeps and its photo. */
const REQUEST_KEYS = {
  ...GUEST_KEYS,
  keeps: true,
  photo: true,
} as const satisfies Readonly<Record<keyof RequestVisit, true>>;

/** The keys a gift has. */
const GIFT_KEYS = {
  kind: true,
  id: true,
  name: true,
} as const satisfies Readonly<Record<keyof Gift, true>>;

/** The check of a gift's id, by the kind of gift it is. */
const GIFT_IDS = {
  item: isThingId,
  cut: isCutId,
  pattern: isPatternId,
  backdrop: isBackdropId,
  room: isRoomThingId,
} as const satisfies Readonly<
  Record<Gift["kind"], (value: unknown) => boolean>
>;

/** An id a visit is kept by: words in small letters and digits, joined by single dashes, as the design makes one of a name. */
const VISIT_ID = /^[a-z\d]+(?:-[a-z\d]+)*$/;

/**
 * Returns a set of requests from its file, each request tagged as one.
 *
 * @throws {Error} For a file the game can't read whole, naming the request
 *   and what is wrong with it.
 */
export function requestSetOf(file: unknown): RequestSet {
  const fail = failing("A set of requests");
  if (!isRecord(file)) return fail("it isn't a record");
  keysKnown(file, SET_KEYS, fail);
  const { id, name, brings, requests } = file;
  return {
    id: isVisitId(id) ? id : fail("its id isn't one"),
    name: isWritten(name) ? name : fail("it has no name"),
    brings: isWritten(brings) ? brings : fail("it doesn't say what it brings"),
    requests: visitsIn(requests, (each) => requestOf(each, fail), fail),
  };
}

/**
 * Returns the guests from their file, each tagged as a guest.
 *
 * @throws {Error} For a file the game can't read whole, or one whose room
 *   isn't the guest room as the game starts it, naming the guest and what
 *   is wrong with it.
 */
export function guestListOf(file: unknown): GuestList {
  const fail = failing("The guests");
  if (!isRecord(file)) return fail("their file isn't a record");
  keysKnown(file, GUEST_LIST_KEYS, fail);
  const { room, startsAs, guests } = file;
  const start = ROOMS[GUEST_ROOM].decor;
  return {
    room: room === GUEST_ROOM ? room : fail("they stay in another room"),
    startsAs: sameText(startsAs, start)
      ? start
      : fail("their room starts other than the guest room does"),
    guests: visitsIn(guests, (each) => guestOf(each, fail), fail),
  };
}

/** Returns the visits a file lists, each read, or throws for a value that isn't a list of one or more, or a list with 2 visits of one id, which would share a key. */
function visitsIn<V extends Visit>(
  value: unknown,
  read: (value: unknown) => V,
  fail: Fail,
): readonly V[] {
  if (!Array.isArray(value) || value.length === 0) {
    return fail("its visits aren't a list of one or more");
  }
  const listed: readonly unknown[] = value;
  const visits = listed.map(read);
  const again = visits.find(
    ({ id }, at) => visits.findIndex((visit) => visit.id === id) < at,
  );
  if (again !== undefined) fail(`2 of its visits have the id "${again.id}"`);
  return visits;
}

/** Returns a request read from a set's file, tagged as one, or throws for one the game can't read whole. */
function requestOf(value: unknown, fail: Fail): VisitOfKind<"request"> {
  if (!isRecord(value)) return fail("a request isn't a record");
  const failed = failing(`The request ${visitName(value)}`);
  keysKnown(value, REQUEST_KEYS, failed);
  const { wishes, gift, keeps, photo } = value;
  return {
    kind: "request",
    ...visitOf(value, failed),
    wishes:
      readVisitWishes(wishes, isLookWish) ??
      failed("its wishes aren't 3 a look can grant"),
    gift:
      isGift(gift) && gift.kind !== "room"
        ? gift
        : failed("its gift isn't one a fuzzball wears"),
    ...(keeps === undefined
      ? {}
      : isListOf(keeps, isKept)
        ? { keeps }
        : failed("what it keeps isn't a list of parts")),
    ...(photo === undefined
      ? {}
      : { photo: lookIn(photo) ?? failed("its photo isn't a look") }),
  };
}

/** Returns a guest read from the guests' file, tagged as one, or throws for one the game can't read whole. */
function guestOf(value: unknown, fail: Fail): VisitOfKind<"guest"> {
  if (!isRecord(value)) return fail("a guest isn't a record");
  const failed = failing(`The guest ${visitName(value)}`);
  keysKnown(value, GUEST_KEYS, failed);
  const { wishes, gift } = value;
  return {
    kind: "guest",
    ...visitOf(value, failed),
    wishes:
      readVisitWishes(wishes, isRoomWish) ??
      failed("its wishes aren't 3 a room can grant"),
    gift:
      isGift(gift) && gift.kind === "room"
        ? gift
        : failed("its gift isn't a room thing"),
  };
}

/** Describes what a request's file and a guest's both write: all but its wishes, its gift, and what a request alone may keep and bring. */
type VisitFields = Omit<GuestVisit, "wishes" | "gift">;

/** Returns what every visit's file writes of it but its wishes and its gift, or throws for a field the game can't read. */
function visitOf(
  value: Readonly<Record<string, unknown>>,
  fail: Fail,
): VisitFields {
  const { number, id, name, says, arrives, thanks } = value;
  return {
    number:
      isWhole(number) && number >= 1 ? number : fail("its number isn't one"),
    id: isVisitId(id) ? id : fail("its id isn't one"),
    name: isWritten(name) ? name : fail("it has no name"),
    says: isWritten(says) ? says : fail("it says nothing"),
    arrives: lookIn(arrives) ?? fail("the look it arrives in isn't one"),
    thanks: isWritten(thanks) ? thanks : fail("it gives no thanks"),
  };
}

/** Returns what a visit is called in a reader's error: its id as its file writes it. */
function visitName(value: Readonly<Record<string, unknown>>): string {
  const { id } = value;
  return id === undefined ? "with no id" : JSON.stringify(id);
}

/** Returns a function that throws an error naming what a file holds and what is wrong with it. */
function failing(what: string): Fail {
  return (problem) => {
    throw new Error(`${what}: ${problem}.`);
  };
}

/** Throws where a record read from a file has a key it may not. */
function keysKnown(
  value: Readonly<Record<string, unknown>>,
  known: Readonly<Record<string, true>>,
  fail: Fail,
): void {
  const extra = unknownKey(value, known);
  if (extra !== null) fail(`it has a "${extra}", which it reads none of`);
}

/** Returns whether a value read from a file is words, and not none. */
function isWritten(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/** Returns whether a value read from a file is an id a visit or a set can be kept by. */
function isVisitId(value: unknown): value is string {
  return typeof value === "string" && VISIT_ID.test(value);
}

/** Returns whether a value read from a file is a gift: a kind of gift, an id of its kind and its name, and nothing else. */
function isGift(value: unknown): value is Gift {
  if (!isRecord(value) || unknownKey(value, GIFT_KEYS) !== null) return false;
  const { kind, id, name } = value;
  return isKeyOf(kind, GIFT_IDS) && GIFT_IDS[kind](id) && isWritten(name);
}

/** Returns whether a value read from a file is a part of a look a request can keep. */
function isKept(value: unknown): value is Kept {
  return value === "fur" || isWornSlot(value);
}

/** Returns a look read from a file, or null where it isn't one the game reads whole, without dropping a part it can't trust. */
function lookIn(value: unknown): Look | null {
  const look = readLook(value);
  return look !== null && sameText(look, value) ? look : null;
}

/** Returns whether two values read from JSON are alike, whatever order their keys were written in. */
function sameText(one: unknown, other: unknown): boolean {
  return sortedText(one) === sortedText(other);
}

/** Returns a value as JSON, each record's keys in order, so two values alike write the same text. */
function sortedText(value: unknown): string {
  return JSON.stringify(value, (_key, each: unknown) =>
    isRecord(each)
      ? Object.fromEntries(
          Object.keys(each)
            .sort()
            .map((key) => [key, each[key]]),
        )
      : each,
  );
}
