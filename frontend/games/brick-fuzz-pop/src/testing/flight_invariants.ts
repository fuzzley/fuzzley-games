// Checks that hold a flight to the event order and track paths described in
// src/rules/flight/events.ts, used against both hand-worked fixtures in
// flight_fixtures.ts and fly() in src/rules/flight/flight.spec.ts.

import { RADIUS } from "@fz/brick-wall/rules/field";
import type { Waypoint } from "@fz/brick-wall/rules/track";
import type {
  BallTrack,
  BreakCause,
  Flight,
  FlightEvent,
} from "../rules/flight/events";

/** The order a fuzzball's events go in at one moment, the order `FlightEvent` lists their kinds in. */
const BALL_ORDER = {
  launch: 0,
  turn: 1,
  strike: 2,
  recharge: 3,
  portal: 4,
  split: 5,
  yawn: 6,
  drop: 7,
  land: 8,
} as const;

/** An event that breaks a brick or frees a friend, which follows what caused it. */
type Caused = Extract<FlightEvent, { readonly kind: "break" | "free" }>;

/** An event that causes breaks and frees at its moment: a strike or a zap. */
type Cause = Extract<FlightEvent, { readonly kind: "strike" | "zap" }>;

/**
 * Returns what is out of order in a flight's events, as `Flight.events`
 * orders them, a sentence for each: none for a flight in order.
 *
 * At one moment, the fuzzballs' events go first, by ball, then in their
 * kinds' order, each strike followed by the brick it broke and the friend
 * that brick freed; then the zaps that land then, by cell, each followed by
 * the bricks it broke and the friends they freed, by cell, a cell's break
 * before its free; then the drops, by ball, each followed by its fuzzball's
 * landing, if it lands then, the flight's drops all at one moment, after
 * which no fuzzball does anything but land on its way home. A fuzzball's
 * events lie between its launch and its landing, nothing but its landing
 * after it yawns or drops, and every fuzzball launched lands.
 */
export function orderProblemsOf(events: readonly FlightEvent[]): string[] {
  const problems: string[] = [];
  const launched = new Set<number>();
  const landed = new Set<number>();
  let moment = Number.NEGATIVE_INFINITY;
  // What came last at the moment, each -Infinity before anything has: the
  // fuzzball and its event's rank, and the zap; and the cell and rank (a
  // break 0, a free 1) of what the last strike or zap caused, which every
  // event of a fuzzball and every zap sets back.
  let lastBall = Number.NEGATIVE_INFINITY;
  let lastRank = 0;
  let lastZap = Number.NEGATIVE_INFINITY;
  let cause: Cause | null = null;
  let lastCell = Number.NEGATIVE_INFINITY;
  let lastCausedRank = 0;
  // The fuzzball of the last drop at the moment, -Infinity before one has
  // dropped then; the flight's drops' moment, null before the first; and
  // the fuzzballs dropping home, yawned or dropped.
  let lastDrop = Number.NEGATIVE_INFINITY;
  let dropAt: number | null = null;
  const homing = new Set<number>();
  for (const [index, event] of events.entries()) {
    const named = `Event ${index}, a ${event.kind} at ${event.at},`;
    if (!(event.at >= moment)) {
      problems.push(`${named} comes before the moment of the one before it.`);
    }
    if (event.at !== moment) {
      moment = event.at;
      lastBall = Number.NEGATIVE_INFINITY;
      lastZap = Number.NEGATIVE_INFINITY;
      lastDrop = Number.NEGATIVE_INFINITY;
      cause = null;
    }
    switch (event.kind) {
      case "break":
      case "free": {
        const rank = event.kind === "break" ? 0 : 1;
        if (cause === null) {
          problems.push(`${named} follows no strike or zap at its moment.`);
        } else {
          problems.push(...causeProblems(named, event, cause));
        }
        if (
          event.cell < lastCell ||
          (event.cell === lastCell && rank <= lastCausedRank)
        ) {
          problems.push(`${named} is out of order by cell after its cause.`);
        }
        if (
          event.kind === "free" &&
          (event.cell !== lastCell || lastCausedRank !== 0)
        ) {
          problems.push(`${named} follows no break of its cage.`);
        }
        lastCell = event.cell;
        lastCausedRank = rank;
        break;
      }
      case "zap": {
        if (lastDrop > Number.NEGATIVE_INFINITY) {
          problems.push(`${named} comes after a drop at its moment.`);
        }
        if (event.cell <= lastZap) {
          problems.push(`${named} lands out of order by cell.`);
        }
        if (!isAscending(event.reaches)) {
          problems.push(`${named} lists the cells it reaches out of order.`);
        }
        lastZap = event.cell;
        cause = event;
        lastCell = Number.NEGATIVE_INFINITY;
        break;
      }
      default: {
        const rank = BALL_ORDER[event.kind];
        const { ball } = event;
        if (event.kind === "drop") {
          if (dropAt !== null && event.at !== dropAt) {
            problems.push(
              `${named} isn't at the moment of the drops before it.`,
            );
          }
          if (ball <= lastDrop) {
            problems.push(
              `${named} is out of order by fuzzball among the drops.`,
            );
          }
          dropAt = event.at;
          lastDrop = ball;
        } else if (lastDrop > Number.NEGATIVE_INFINITY) {
          if (event.kind !== "land" || ball !== lastDrop) {
            problems.push(`${named} comes after a drop at its moment.`);
          }
        } else {
          if (lastZap > Number.NEGATIVE_INFINITY) {
            problems.push(`${named} comes after a zap at its moment.`);
          }
          if (ball < lastBall || (ball === lastBall && rank < lastRank)) {
            problems.push(`${named} is out of order by fuzzball and kind.`);
          }
        }
        if (event.kind === "launch") {
          if (launched.has(ball)) {
            problems.push(`${named} launches fuzzball ${ball} again.`);
          }
          launched.add(ball);
        } else if (!launched.has(ball)) {
          problems.push(`${named} is of fuzzball ${ball}, which hasn't left.`);
        }
        if (landed.has(ball)) {
          problems.push(`${named} is of fuzzball ${ball}, which has landed.`);
        }
        if (
          dropAt !== null &&
          event.at > dropAt &&
          (event.kind !== "land" || !homing.has(ball))
        ) {
          problems.push(
            `${named} comes after the drops, not as a landing on the way home.`,
          );
        }
        if (homing.has(ball) && event.kind !== "land") {
          problems.push(
            `${named} is of fuzzball ${ball}, which is dropping home.`,
          );
        }
        if (event.kind === "yawn" || event.kind === "drop") {
          homing.add(ball);
        }
        if (event.kind === "land") {
          landed.add(ball);
        }
        lastBall = ball;
        lastRank = rank;
        cause = event.kind === "strike" ? event : null;
        lastCell = Number.NEGATIVE_INFINITY;
      }
    }
  }
  for (const ball of launched) {
    if (!landed.has(ball)) {
      problems.push(`Fuzzball ${ball} never lands.`);
    }
  }
  return problems;
}

/** Returns what is wrong with a break or a free as its cause's: a cell the cause doesn't reach, or a break by another cause. */
function causeProblems(named: string, event: Caused, cause: Cause): string[] {
  const problems: string[] = [];
  const reached =
    cause.kind === "strike"
      ? event.cell === cause.cell
      : cause.reaches.includes(event.cell);
  if (!reached) {
    problems.push(`${named} is of a cell its ${cause.kind} doesn't reach.`);
  }
  const by: BreakCause =
    cause.kind === "strike"
      ? "fuzzball"
      : cause.pattern === "blast"
        ? "blast"
        : "zap";
  if (event.kind === "break" && event.by !== by) {
    problems.push(`${named} is by ${event.by}, not ${by}.`);
  }
  return problems;
}

/** Returns whether numbers rise, each above the one before. */
function isAscending(numbers: readonly number[]): boolean {
  return numbers.every((n, i) => i === 0 || n > (numbers[i - 1] ?? n));
}

/** How far a place or a length may stray from another, for the rounding of the arithmetic that found them. */
const NEAR = 1e-9;

/**
 * Returns what is wrong with a flight's paths against its events, a
 * sentence for each: none for a flight whose fuzzballs fly as its events
 * say.
 *
 * Each fuzzball launched has a track, the tracks listed by ball, and a mate
 * or a friend a drop kept from leaving has one with no waypoints; it
 * leaves from its launch's place, heading along its first leg, and lands
 * where its landing says, on the floor; its waypoints are joined at a unit a unit, but at a
 * portal, whose two places share a moment; each place between is a turn's,
 * heading along the next leg, a yawn's, a drop's or a portal's; and the
 * flight is as long as its last event. A fuzzball that turns again where
 * it stands, at the same moment, as into a corner, turns at one waypoint,
 * and only its last turn there heads along the next leg; one that yawns or
 * drops as it launches or turns heads down the next leg instead.
 */
export function trackProblemsOf(flight: Flight): string[] {
  const problems: string[] = [];
  const launches = flight.events.filter(({ kind }) => kind === "launch");
  const left = flight.tracks.filter(({ waypoints }) => waypoints.length > 0);
  if (launches.length !== left.length) {
    problems.push(
      `The flight tracks ${left.length} fuzzballs and launches ${launches.length}.`,
    );
  }
  const dropped = flight.events.some(({ kind }) => kind === "drop");
  for (const [index, track] of flight.tracks.entries()) {
    if (track.ball !== index) {
      problems.push(`Track ${index} is fuzzball ${track.ball}'s.`);
    }
    const waiting = track.role === "mate" || track.role === "friend";
    if (track.waypoints.length === 0 && !(dropped && waiting)) {
      problems.push(
        `Track ${index}, a ${track.role}'s, has no waypoints, though no drop kept it from leaving.`,
      );
    }
    problems.push(...legProblems(track, flight.events));
  }
  for (const [index, event] of flight.events.entries()) {
    if (!("ball" in event)) {
      continue;
    }
    const named = `Event ${index}, a ${event.kind} at ${event.at},`;
    const track = flight.tracks[event.ball];
    if (track === undefined) {
      problems.push(
        `${named} is of fuzzball ${event.ball}, which has no track.`,
      );
      continue;
    }
    const at = waypointAt(track, event.at);
    switch (event.kind) {
      case "launch":
        if (track.role !== event.role || at !== track.waypoints[0]) {
          problems.push(`${named} isn't where a ${event.role}'s track starts.`);
        }
        problems.push(
          ...placeProblems(named, at, event),
          ...(headsOnAt(flight.events, index, event, HOMING)
            ? []
            : headingProblems(named, track, at, event)),
        );
        break;
      case "turn":
        problems.push(
          ...placeProblems(named, at, event),
          ...(headsOnAt(flight.events, index, event, TURNING)
            ? []
            : headingProblems(named, track, at, event)),
        );
        break;
      case "yawn":
      case "drop":
        problems.push(...placeProblems(named, at, event));
        break;
      case "land":
        if (at !== track.waypoints.at(-1)) {
          problems.push(`${named} isn't where its track ends.`);
        }
        problems.push(...placeProblems(named, at, { x: event.x, y: RADIUS }));
        break;
      default:
        break;
    }
  }
  const moments = flight.events.map(({ at }) => at);
  if (flight.length !== Math.max(0, ...moments)) {
    problems.push(
      `The flight is ${flight.length} long, not as long as its last event.`,
    );
  }
  if (!Number.isInteger(flight.capped) || flight.capped < 0) {
    problems.push(`The flight brings ${flight.capped} fuzzballs home early.`);
  }
  return problems;
}

/** Returns what is wrong with a track's legs: one flown at another speed, or a place no event explains. */
function legProblems(
  track: BallTrack,
  events: readonly FlightEvent[],
): string[] {
  const problems: string[] = [];
  const { ball, waypoints } = track;
  for (const [index, to] of waypoints.entries()) {
    const from = waypoints[index - 1];
    if (from === undefined) {
      continue;
    }
    const ballsAt = events.filter(
      (event) => event.at === to.at && "ball" in event && event.ball === ball,
    );
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const flown =
      to.at === from.at
        ? ballsAt.some(({ kind }) => kind === "portal")
        : Math.abs(length - (to.at - from.at)) <= NEAR;
    if (!flown) {
      problems.push(
        `Fuzzball ${ball}'s leg to ${to.at} isn't flown at a unit a unit.`,
      );
    }
    const explained = ballsAt.some(
      ({ kind }) =>
        kind === "turn" ||
        kind === "yawn" ||
        kind === "drop" ||
        kind === "portal" ||
        kind === "land",
    );
    if (!explained) {
      problems.push(`Fuzzball ${ball}'s place at ${to.at} is no event's.`);
    }
  }
  return problems;
}

/** Returns a track's waypoint at a moment, the later of two that share it, or null. */
function waypointAt(track: BallTrack, at: number): Waypoint | null {
  for (let i = track.waypoints.length - 1; i >= 0; i--) {
    const waypoint = track.waypoints[i];
    if (waypoint?.at === at) {
      return waypoint;
    }
  }
  return null;
}

/** Returns what is wrong with an event's place: no waypoint at its moment, or another place than the waypoint's. */
function placeProblems(
  named: string,
  at: Waypoint | null,
  place: { readonly x: number; readonly y: number },
): string[] {
  if (at === null) {
    return [`${named} is at no waypoint of its fuzzball's.`];
  }
  return Math.abs(at.x - place.x) > NEAR || Math.abs(at.y - place.y) > NEAR
    ? [`${named} is at (${place.x}, ${place.y}), not its waypoint's place.`]
    : [];
}

/** The kinds of a fuzzball's event that head it down to the floor. */
const HOMING: readonly FlightEvent["kind"][] = ["yawn", "drop"];

/** The kinds of a fuzzball's event that head it on another way after a turn at their moment. */
const TURNING: readonly FlightEvent["kind"][] = ["turn", ...HOMING];

/**
 * Returns whether a fuzzball has an event of one of some kinds after its
 * event at an index of a flight's events, at the same moment, which heads it
 * on another way than that event.
 */
function headsOnAt(
  events: readonly FlightEvent[],
  index: number,
  { at, ball }: { readonly at: number; readonly ball: number },
  kinds: readonly FlightEvent["kind"][],
): boolean {
  for (let later = index + 1; events[later]?.at === at; later++) {
    const event = events[later];
    if (
      event !== undefined &&
      "ball" in event &&
      event.ball === ball &&
      kinds.includes(event.kind)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns what is wrong with an event's heading: not a unit long, or
 * another way than its track's next leg goes.
 *
 * It measures how far the leg's end lies off the heading's line, rather
 * than the leg's own heading, which a short leg late in a flight rounds
 * past `NEAR`.
 */
function headingProblems(
  named: string,
  track: BallTrack,
  at: Waypoint | null,
  { dx, dy }: { readonly dx: number; readonly dy: number },
): string[] {
  const next =
    at === null ? undefined : track.waypoints[track.waypoints.indexOf(at) + 1];
  if (at === null || next === undefined) {
    return [];
  }
  const across = next.x - at.x;
  const up = next.y - at.y;
  const off = Math.abs(dx * up - dy * across);
  const along = dx * across + dy * up;
  return Math.abs(Math.hypot(dx, dy) - 1) > NEAR || off > NEAR || along <= 0
    ? [`${named} heads another way than its track's next leg.`]
    : [];
}
