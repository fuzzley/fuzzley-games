// Shared round-playback helpers and fixtures for the RoundPlay specs in
// src/view/.

import { AIMS_PER_DEGREE, FIRST_AIM_DEGREES } from "@fz/brick-wall/rules/aims";
import { RADIUS } from "@fz/brick-wall/rules/field";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { type Waypoint, positionAt } from "@fz/brick-wall/rules/track";
import type { FrameChange } from "@fz/brick-wall/view/rounds_played";
import { itemAt } from "@fz/core/records";
import { expect } from "vitest";
import type {
  BallRole,
  BallTrack,
  FlightEvent,
} from "../../rules/flight/events";
import { WALL_LEGEND } from "../../rules/levels/legend";
import {
  type Round,
  type RoundStart,
  playRound,
} from "../../rules/round/round";
import type { Shot } from "../../rules/shot";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../../testing/flight_fixtures";
import type { Beat, SoundName } from "../effects/effects";
import {
  type BallView,
  FLIGHT_PACE,
  type PlayOptions,
  RoundPlay,
} from "../round_play";

/** A frame's time in these specs, which adds up to whole milliseconds exactly. */
export const FRAME_MS = 25;

/** How near a place a fuzzball must be to be there, in field units: a hair. */
export const HAIR = 1e-9;

/** A frame at Normal, long flights sped up, motion welcome and the run under way. */
export const NORMAL: PlayOptions = {
  pace: FLIGHT_PACE,
  speed: "normal",
  fast: false,
  speedUp: true,
  motion: true,
  paused: false,
};

/** Describes a place in the field. */
export interface Place {
  readonly x: number;
  readonly y: number;
}

/** A frame as {@link NORMAL}, changed as given. */
export function options(changes: Partial<PlayOptions>): PlayOptions {
  return { ...NORMAL, ...changes };
}

/** Returns a level's play with a fixture's round released from its start. */
export function playing(fixture: FlightFixture): RoundPlay {
  const play = new RoundPlay(fixture.start);
  play.release(fixture.round);
  return play;
}

/** Plays as many frames as add up to some milliseconds, and returns the last frame's change. */
export function playMs(
  play: RoundPlay,
  ms: number,
  frame: PlayOptions = NORMAL,
  frameMs = FRAME_MS,
): FrameChange<Round> {
  let change = play.advance(frameMs, frame);
  for (let played = 1; played < Math.round(ms / frameMs); played++) {
    change = play.advance(frameMs, frame);
  }
  return change;
}

/** Plays one frame that moves the flight on by some units at Normal, long flights not sped up. */
export function playOnBy(play: RoundPlay, units: number): void {
  const ms = (units / FLIGHT_PACE.unitsPerSecond.normal) * 1000;
  play.advance(ms, options({ speedUp: false }));
}

/** Plays frames until the round's flight ends, and returns the last frame's change. */
export function playUntilLanded(play: RoundPlay): FrameChange<Round> {
  let change = play.advance(FRAME_MS, NORMAL);
  for (
    let played = FRAME_MS;
    play.phase === "flying" && played < 600_000;
    played += FRAME_MS
  ) {
    change = play.advance(FRAME_MS, NORMAL);
  }
  expect(play.phase, "The flight never ended.").not.toBe("flying");
  return change;
}

/** Plays frames until the round's wall comes to rest, and returns how long that took. */
export function playUntilSettled(
  play: RoundPlay,
  frame: PlayOptions = NORMAL,
  frameMs = FRAME_MS,
): number {
  let played = frameMs;
  let change = play.advance(frameMs, frame);
  while (change.settled === null && played < 600_000) {
    played += frameMs;
    change = play.advance(frameMs, frame);
  }
  expect(change.settled, "The wall never came to rest.").not.toBeNull();
  return played;
}

/** Returns the events a level's play has handed on, in order. */
export function loggedEvents(play: RoundPlay): FlightEvent[] {
  const events: FlightEvent[] = [];
  play.view.events.forEachSince(0, ({ event }) => events.push(event));
  return events;
}

/** Returns the sounds of the events a level's play has handed on, in order, since a serial. */
export function loggedSounds(play: RoundPlay, since = 0): (SoundName | null)[] {
  const sounds: (SoundName | null)[] = [];
  play.view.events.forEachSince(since, ({ effects }) =>
    sounds.push(effects.sound),
  );
  return sounds;
}

/** Returns the beats a level's play has handed on, in order. */
export function loggedBeats(play: RoundPlay): Beat[] {
  const beats: Beat[] = [];
  play.view.beats.forEachSince(0, ({ beat }) => beats.push(beat));
  return beats;
}

/** Returns a fuzzball in the air by its number, or undefined. */
export function ballOf(play: RoundPlay, ball: number): BallView | undefined {
  return play.view.balls.find((each) => each.ball === ball);
}

/** Returns where a fuzzball in the air is. */
export function placeIn(play: RoundPlay, ball: number): Place {
  const view = ballOf(play, ball);
  expect(view, `${String(ball)} isn't in the air.`).toBeDefined();
  return { x: view!.x, y: view!.y };
}

/** Returns how far a fuzzball in the air is from a place, in field units, failing if it is not in the air. */
export function offPlace(play: RoundPlay, ball: number, place: Place): number {
  const { x, y } = placeIn(play, ball);
  return Math.hypot(x - place.x, y - place.y);
}

/**
 * Returns how far a fuzzball in the air is from where its track has it at a
 * moment, as the rules' `positionAt()` says, in field units, failing if it
 * has no track, its track has it nowhere then, or it is not in the air.
 */
export function offTrack(
  play: RoundPlay,
  fixture: FlightFixture,
  ball: number,
  at: number,
): number {
  const track = fixture.round.flight.tracks[ball];
  expect(track, `${String(ball)} has no track.`).toBeDefined();
  const place = positionAt(track!, at);
  expect(
    place,
    `${String(ball)}'s track has it nowhere at ${String(at)}.`,
  ).not.toBeNull();
  return offPlace(play, ball, place!);
}

/** Returns how far the fuzzballs in the air are, the furthest of them, from where their tracks have them at a moment, failing if none is in the air. */
export function offTracks(
  play: RoundPlay,
  fixture: FlightFixture,
  at: number,
): number {
  expect(play.view.balls, "No fuzzball is in the air.").not.toHaveLength(0);
  return Math.max(
    ...play.view.balls.map(({ ball }) => offTrack(play, fixture, ball, at)),
  );
}

/** Returns a fuzzball's launch from a place, plain and straight up: the player's unless said. */
export function launchFrom(
  { at, x, y }: Waypoint,
  ball = 0,
  role: BallRole = "player",
): FlightEvent {
  return {
    at,
    kind: "launch",
    ball,
    role,
    x,
    y,
    dx: 0,
    dy: 1,
    charge: 0,
    hot: false,
  };
}

/** Returns waypoints from the floor's middle through places, a unit of `at` a unit. */
export function pathThrough(
  places: readonly (readonly [number, number])[],
): [Waypoint, ...Waypoint[]] {
  let at = 0;
  let [fromX, fromY] = [4.5, RADIUS];
  const rest = places.map(([x, y]) => {
    at += Math.hypot(x - fromX, y - fromY);
    [fromX, fromY] = [x, y];
    return { at, x, y };
  });
  return [{ at: 0, x: 4.5, y: RADIUS }, ...rest];
}

/**
 * Returns a fixture of one fuzzball flown along waypoints, launched and
 * landed and nothing between, the plain shot's outcome and next round kept.
 */
export function flownAlong(
  waypoints: readonly [Waypoint, ...Waypoint[]],
): FlightFixture {
  const first = waypoints[0];
  const last = itemAt(waypoints, waypoints.length - 1);
  const flight = {
    events: [
      launchFrom(first),
      { at: last.at, kind: "land", ball: 0, x: last.x },
    ] satisfies FlightEvent[],
    tracks: [{ ball: 0, role: "player", waypoints }] satisfies BallTrack[],
    length: last.at,
    capped: 0,
  };
  const { plain } = FLIGHT_FIXTURES;
  return { ...plain, round: { ...plain.round, flight } };
}

/**
 * A fuzzball that rattles between the side walls along row 5 and comes back
 * to the floor's middle, some 982 units: 70 seconds at Normal.
 */
export const LONG: FlightFixture = flownAlong(
  pathThrough([
    ...Array.from({ length: 115 }, (_, crossing): [number, number] => [
      crossing % 2 === 0 ? 8.75 : 0.25,
      5,
    ]),
    [4.5, RADIUS],
  ]),
);

/** Returns a fixture of the round the rules play from a start at a shot, the level's boon a hot shot. */
export function ruled(start: RoundStart, shot: Shot): FlightFixture {
  return {
    start,
    shot,
    levelBoon: "hot",
    round: playRound(start, shot, "hot"),
  };
}

/**
 * Where a round of five fuzzballs starts: a triple shot with friends in the
 * third and sixth inks behind it, under a wall with a row zapper in its
 * fifth row and a column zapper in its lowest.
 */
export const FIVE_START: RoundStart = {
  wall: wallFrom(
    [
      "ooooooooo",
      "o-ooooo2o",
      "2o2o2o2o2",
      ".........",
      ".......2.",
      "o..|....o",
    ],
    WALL_LEGEND,
    { lowestRow: 5 },
  ),
  depth: 11,
  x: 4.5,
  crew: { friends: [2, 5] },
  boon: "triple",
};

/**
 * The rules' round of five fuzzballs at 100°: the player's breaks the
 * column zapper at about 4.57, whose zap lands half a unit later, and all
 * five are in the air from 2.8 until a mate lands at about 20. Dropped at
 * 4.8, the zap lands among the five coming down, and the round steps.
 */
export const ZAPPED: FlightFixture = ruled(FIVE_START, {
  aim: (100 - FIRST_AIM_DEGREES) * AIMS_PER_DEGREE,
  charge: 2,
});
