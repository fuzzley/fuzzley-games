// The judge's goldens: the sketch's own answers over looks and rooms,
// written down by docs/fuzz-dress-up/sketch/golden.mjs, which the game's
// judge is held to answer for answer, and what of the design's visits it
// judges them by.
//
// A golden line is the sketch's answer, a digit a wish, 1 where it is
// granted, and the stars, then after a bar a look's parts or a room's:
//
//   101 2 | curly pink tips/violet 3 | hat partyHat, face freckles/gold | bow, bow | beach
//   011 2 | walls paint/blue, floor boards, rug braided
//
// A look's are its fur (its cut, dye, pattern, the pattern's second dye
// after a slash where it has one, and charge), the things it wears by their
// slots, its clingers in the order they stuck, and its backdrop, each after
// a bar, `-` for a part that holds nothing. A room's are its things by
// their spots, back to front. A thing's dye follows it after a slash where
// it was given one.

import { isListOf, isRecord, listOf } from "@fz/core/json";
import type { Judged, Wishes } from "@fz/dress-up/rules/wishes";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isBackdropId } from "../rules/catalog/backdrops";
import { isCharge } from "../rules/catalog/charges";
import { isCutId } from "../rules/catalog/cuts";
import { type DyeId, isDyeId } from "../rules/catalog/dyes";
import { isPatternId } from "../rules/catalog/patterns";
import { isRoomThingId } from "../rules/catalog/room_things";
import { type WornSlot, isWornSlot } from "../rules/catalog/slots";
import { type SpotId, isSpotId } from "../rules/catalog/spots";
import { isThingId } from "../rules/catalog/wardrobe";
import type { Decor, Placed } from "../rules/house/decor";
import { type Visitor, visitorOf } from "../rules/judge/look_wishes";
import {
  isLookWish,
  isRoomWish,
  readVisitWishes,
} from "../rules/judge/read_wishes";
import type { LookWish, RoomWish, VisitWish } from "../rules/judge/wishes";
import type { Look, Worn } from "../rules/look/look";
import { readLook } from "../rules/look/saved_look";
import { designVisits } from "./design_files";
import { type ShortWorn, lookOf } from "./looks";
import { decorOf } from "./rooms";

/** Describes a look or a room made to sit just inside a wish, and one just outside it, each a golden line. */
export interface Edges {
  readonly inside: string;
  readonly outside: string;
}

/** Describes a visit's goldens: its id, the golden lines of the looks or rooms drawn at random for it, and those of each of its wishes' edges. */
export interface GoldenVisit {
  readonly id: string;
  readonly drawn: readonly string[];
  readonly edges: readonly Edges[];
}

/** Describes the goldens: each request's and each guest's, in the design's order. */
export interface Goldens {
  readonly requests: readonly GoldenVisit[];
  readonly guests: readonly GoldenVisit[];
}

/** The goldens' file. */
const JUDGED = join(import.meta.dirname, "../rules/visits/golden/judged.json");

/** A golden line: the sketch's answer, then after a bar what it answered. */
const GOLDEN_LINE = /^([01]{3}) ([0-3]) \| (.+)$/;

/** A look's parts in a golden line: its fur's 4, then its things, its clingers and its backdrop. */
const LOOK_PARTS =
  /^(\w+) (\w+) (\w+)(?:\/(\w+))? (\d) \| (.+) \| (.+) \| ([\w:]+)$/;

/** Returns the goldens, as their file under `src/rules/visits/golden/` holds them. */
export function goldens(): Goldens {
  return goldensOf(JSON.parse(readFileSync(JUDGED, "utf8")));
}

/** Returns a visit's goldens read from the file, or null where it isn't one. */
function goldenVisitOf(
  value: unknown,
  drawn: "looks" | "rooms",
): GoldenVisit | null {
  if (!isRecord(value)) return null;
  const { id } = value;
  const lines = value[drawn];
  const edges = listOf(value["edges"], (each) =>
    isRecord(each) &&
    typeof each["inside"] === "string" &&
    typeof each["outside"] === "string"
      ? { inside: each["inside"], outside: each["outside"] }
      : null,
  );
  return typeof id === "string" &&
    isListOf(lines, (line) => typeof line === "string") &&
    edges !== null
    ? { id, drawn: lines, edges }
    : null;
}

/**
 * Returns the goldens read from their file, as it reads.
 *
 * @throws {TypeError} For a file of another shape.
 */
export function goldensOf(file: unknown): Goldens {
  const requests = isRecord(file)
    ? listOf(file["requests"], (each) => goldenVisitOf(each, "looks"))
    : null;
  const guests = isRecord(file)
    ? listOf(file["guests"], (each) => goldenVisitOf(each, "rooms"))
    : null;
  if (requests === null || guests === null) {
    throw new TypeError("judged.json isn't the goldens' shape.");
  }
  return { requests, guests };
}

/** Returns a visit's golden lines: those drawn at random, then each wish's edges, inside and then outside. */
export function goldenLines({ drawn, edges }: GoldenVisit): readonly string[] {
  return [
    ...drawn,
    ...edges.flatMap(({ inside, outside }) => [inside, outside]),
  ];
}

/**
 * Returns a golden line with an answer in place of the sketch's, so a
 * line the game answers otherwise shows beside the sketch's.
 *
 * @throws {SyntaxError} For a line that isn't a golden line.
 */
export function answered(line: string, { granted, stars }: Judged): string {
  const [, , , what] = GOLDEN_LINE.exec(line) ?? unread(line);
  const digits = granted.map((one) => (one ? "1" : "0")).join("");
  return `${digits} ${String(stars)} | ${what}`;
}

/** Throws for a golden line that doesn't read. */
function unread(line: string): never {
  throw new SyntaxError(`A golden line doesn't read: "${line}".`);
}

/** Returns a value read from a golden line where it passes a check, throwing for the line where it doesn't. */
function readAs<T>(
  value: unknown,
  is: (value: unknown) => value is T,
  line: string,
): T {
  return is(value) ? value : unread(line);
}

/** Returns a thing written in a golden line, its id and its dye where it was given one, checked by what its id must be. */
function thingIn<T extends string>(
  words: string,
  isId: (value: unknown) => value is T,
  line: string,
): { readonly id: T; readonly dye?: DyeId } {
  const [id, dye, ...more] = words.split("/");
  if (more.length > 0) unread(line);
  return {
    id: readAs(id, isId, line),
    ...(dye === undefined ? {} : { dye: readAs(dye, isDyeId, line) }),
  };
}

/** Returns the things a look wears in its slots, written in a golden line. */
function wornIn(
  part: string,
  line: string,
): Partial<Readonly<Record<WornSlot, Worn>>> {
  const worn: Partial<Record<WornSlot, Worn>> = {};
  if (part === "-") return worn;
  for (const each of part.split(", ")) {
    const [words = "", thing = "", ...more] = each.split(" ");
    const slot = readAs(words, isWornSlot, line);
    if (more.length > 0 || worn[slot] !== undefined) unread(line);
    worn[slot] = thingIn(thing, isThingId, line);
  }
  return worn;
}

/** Returns a look's clingers, in the order they stuck, written in a golden line. */
function clingersIn(part: string, line: string): readonly ShortWorn[] {
  return part === "-"
    ? []
    : part.split(", ").map((each) => thingIn(each, isThingId, line));
}

/**
 * Returns the look a golden line writes.
 *
 * @throws {SyntaxError} For a line that doesn't read as a look.
 */
export function lookIn(line: string): Look {
  const [, , , what = ""] = GOLDEN_LINE.exec(line) ?? unread(line);
  const [
    ,
    cut,
    dye,
    pattern,
    second,
    charge,
    worn = "",
    clingers = "",
    backdrop,
  ] = LOOK_PARTS.exec(what) ?? unread(line);
  return lookOf({
    cut: readAs(cut, isCutId, line),
    dye: readAs(dye, isDyeId, line),
    pattern: readAs(pattern, isPatternId, line),
    ...(second === undefined ? {} : { second: readAs(second, isDyeId, line) }),
    charge: readAs(Number(charge), isCharge, line),
    ...wornIn(worn, line),
    clingers: clingersIn(clingers, line),
    backdrop: readAs(backdrop, isBackdropId, line),
  });
}

/**
 * Returns the room a golden line writes.
 *
 * @throws {SyntaxError} For a line that doesn't read as a room, or whose
 *   room lacks its walls or its floor.
 */
export function roomIn(line: string): Decor {
  const [, , , what = ""] = GOLDEN_LINE.exec(line) ?? unread(line);
  const spots: Partial<Record<SpotId, Placed>> = {};
  for (const each of what.split(", ")) {
    const [words = "", thing = "", ...more] = each.split(" ");
    const spot = readAs(words, isSpotId, line);
    if (more.length > 0 || spots[spot] !== undefined) unread(line);
    spots[spot] = thingIn(thing, isRoomThingId, line);
  }
  const { walls, floor, ...rest } = spots;
  if (walls === undefined || floor === undefined) unread(line);
  return decorOf({ walls, floor, ...rest });
}

/** Returns the ids of the design's requests, through its sets in turn, or of its guests, in order. */
export function designVisitIds(list: "requests" | "guests"): readonly string[] {
  return designVisits(list).flatMap(({ id }) =>
    typeof id === "string" ? [id] : [],
  );
}

/** Returns a visit of the design's, by its list and id, whichever file of the list holds it. */
function designVisitById(
  list: "requests" | "guests",
  id: string,
): Readonly<Record<string, unknown>> {
  const visit = designVisits(list).find((each) => each["id"] === id);
  if (visit === undefined) {
    throw new RangeError(`The design has no ${list} ${id}.`);
  }
  return visit;
}

/** Describes what a request of the design's is judged by: its wishes, and the visitor they are judged for. */
export interface DesignRequest {
  readonly wishes: Wishes<VisitWish<LookWish>>;
  readonly visitor: Visitor;
}

/**
 * Returns what a request of the design's is judged by: its wishes, and the
 * look it arrives in and its photo, read as the game reads them.
 *
 * @throws {RangeError} For a request the design hasn't.
 * @throws {TypeError} For one whose wishes or looks don't read.
 */
export function designRequest(id: string): DesignRequest {
  return requestOf(designVisitById("requests", id));
}

/**
 * Returns what a request is judged by, read from its visit as the design's
 * file writes it.
 *
 * @throws {TypeError} For a visit whose wishes or looks don't read.
 */
export function requestOf(
  visit: Readonly<Record<string, unknown>>,
): DesignRequest {
  const wishes = readVisitWishes(visit["wishes"], isLookWish);
  const arrived = readLook(visit["arrives"]);
  const photo =
    visit["photo"] === undefined ? undefined : readLook(visit["photo"]);
  if (wishes === null || arrived === null || photo === null) {
    throw new TypeError(`The request ${String(visit["id"])} doesn't read.`);
  }
  return {
    wishes,
    visitor: visitorOf(photo === undefined ? {} : { photo }, arrived),
  };
}

/**
 * Returns a guest of the design's wishes, read as the game reads them.
 *
 * @throws {RangeError} For a guest the design hasn't.
 * @throws {TypeError} For one whose wishes don't read.
 */
export function designGuest(id: string): Wishes<VisitWish<RoomWish>> {
  return guestOf(designVisitById("guests", id));
}

/**
 * Returns a guest's wishes, read from its visit as the design's file
 * writes it.
 *
 * @throws {TypeError} For a visit whose wishes don't read.
 */
export function guestOf(
  visit: Readonly<Record<string, unknown>>,
): Wishes<VisitWish<RoomWish>> {
  const wishes = readVisitWishes(visit["wishes"], isRoomWish);
  if (wishes === null) {
    throw new TypeError(`The guest ${String(visit["id"])} doesn't read.`);
  }
  return wishes;
}
