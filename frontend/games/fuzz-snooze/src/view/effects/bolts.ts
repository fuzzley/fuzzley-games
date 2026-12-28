import { fadeAlpha, lerp } from "@fz/core/math";
import { hashShareOf } from "@fz/core/random";
import { type Playing, Turns } from "@fz/core/turns";
import type { CellFit } from "@fz/phaser/layout";
import type { FieldEvent } from "../../rules/field/events";
import { SKY_WIDTH } from "../../rules/field/sky";
import type { Drawn } from "../board/drawn";
import type { BoltCorner, BoltDraw } from "../board/frame";
import { acrossOf, downOf } from "../board/layout";
import type { Feel } from "../feel";
import type { Moment } from "../life/moment";

/** How many bolts show at once, more than a jolt sends out in the time one shows. */
const MOST_BOLTS = 24;

/** The fewest straight lengths a bolt is broken into, however short, so it always zigzags. */
const LEAST_LENGTHS = 3;

/**
 * The ways a bolt goes, each with the number its zigzag is drawn by, so no
 * two of a jolt's own are alike: to a sleeper its static is for, along the
 * rug to a wall, or straight up where a jolt found no one.
 */
const WAYS = {
  sleeper: 0,
  left: 1,
  right: 2,
  up: 3,
} as const satisfies Readonly<Record<string, number>>;

/** Records a bolt as it shows, from where its static sets out. */
interface Bolt extends Playing {
  way: keyof typeof WAYS;
  /** Where the sleeper it is for lies across, or 0 for one that goes another way. */
  toX: number;
  /** The height that sleeper lies at, or 0. */
  toY: number;
  /** The serial of its event, by which its zigzag is drawn. */
  serial: number;
}

/** Describes the line a bolt zigzags about, from one end to the other, in widths. */
interface Line {
  x: number;
  y: number;
  toX: number;
  toY: number;
}

/**
 * Shows each bolt of a jolt's static for a moment, from its event alone: a
 * zigzag between two places that takes another shape a few times as it
 * fades.
 */
export class Bolts {
  private readonly bolts = new Turns(MOST_BOLTS, createBolt);
  /** The line of the bolt being drawn, written over for each. */
  private readonly line: Line = { x: 0, y: 0, toX: 0, toY: 0 };

  /** Shows static on its way to a sleeper, from an `arc` event. */
  arc(event: Readonly<FieldEvent>, playMs: number): void {
    const { fromX, fromY, x, y, serial } = event;
    const bolt = this.bolts.play(fromX, fromY, playMs);
    bolt.way = "sleeper";
    bolt.toX = x;
    bolt.toY = y;
    bolt.serial = serial;
  }

  /** Shows a jolt as it leaves you, from its event: along the rug to each wall, and straight up where it found no one. */
  jolt(event: Readonly<FieldEvent>, playMs: number): void {
    this.leave("left", event, playMs);
    this.leave("right", event, playMs);
    if (event.count === 0) this.leave("up", event, playMs);
  }

  /** Adds the bolts that show at a moment to those a frame draws. */
  addTo(drawn: Drawn<BoltDraw>, layout: CellFit, moment: Moment): void {
    const { playMs, feel } = moment;
    for (const bolt of this.bolts.all) {
      const sinceMs = playMs - bolt.at;
      if (sinceMs >= feel.boltMs) continue;
      this.aim(bolt, feel);
      addZigzag(drawn, layout, this.line, bolt, sinceMs, feel);
    }
  }

  /** Has a jolt's own bolt leave you, one way. */
  private leave(
    way: Bolt["way"],
    { x, y, serial }: Readonly<FieldEvent>,
    playMs: number,
  ): void {
    const bolt = this.bolts.play(x, y, playMs);
    bolt.way = way;
    bolt.toX = 0;
    bolt.toY = 0;
    bolt.serial = serial;
  }

  /** Works out the line a bolt zigzags about. */
  private aim({ way, x, y, toX, toY }: Readonly<Bolt>, feel: Feel): void {
    const { line } = this;
    const alongRug = way === "left" || way === "right";
    line.x = x;
    line.y = alongRug ? feel.boltRugY : y;
    line.toX = x;
    line.toY = line.y;
    switch (way) {
      case "sleeper":
        line.toX = toX;
        line.toY = toY;
        return;
      case "left":
        line.toX = feel.boltRugShort;
        return;
      case "right":
        line.toX = SKY_WIDTH - feel.boltRugShort;
        return;
      case "up":
        line.toY = y + feel.boltMissHeight;
        return;
    }
  }
}

/** Returns a record of a bolt that isn't showing. */
function createBolt(): Bolt {
  return {
    at: -Infinity,
    x: 0,
    y: 0,
    way: "sleeper",
    toX: 0,
    toY: 0,
    serial: 0,
  };
}

/**
 * Adds a bolt to those a frame draws, so long after it set out: a zigzag
 * about its line, each corner on the other side of it from the last and from
 * where it was in the shape before, and none where the line is too short for
 * one, as beside a wall.
 */
function addZigzag(
  drawn: Drawn<BoltDraw>,
  layout: CellFit,
  { x, y, toX, toY }: Readonly<Line>,
  { way, serial }: Readonly<Bolt>,
  sinceMs: number,
  feel: Feel,
): void {
  const across = toX - x;
  const up = toY - y;
  const long = Math.hypot(across, up);
  if (long < feel.boltCornerEvery) return;

  const draw = drawn.add();
  draw.width = feel.boltWidth * layout.cell;
  draw.alpha = fadeAlpha(sinceMs / feel.boltMs);
  const lengths = Math.max(
    LEAST_LENGTHS,
    Math.round(long / feel.boltCornerEvery),
  );
  const shape = Math.floor(sinceMs / feel.boltFlickerMs);
  const first = hashShareOf(serial, WAYS[way], 0, 0) < 0.5 ? 0 : 1;
  draw.corners.clear();
  addCorner(draw.corners, layout, x, y);
  for (let i = 1; i < lengths; i++) {
    const wild = hashShareOf(serial, WAYS[way], shape, i);
    const side = (first + shape + i) % 2 === 0 ? 1 : -1;
    const off = (side * feel.boltJag * lerp(feel.boltJagLeast, 1, wild)) / long;
    addCorner(
      draw.corners,
      layout,
      lerp(x, toX, i / lengths) - up * off,
      lerp(y, toY, i / lengths) + across * off,
    );
  }
  addCorner(draw.corners, layout, toX, toY);
}

/** Adds a corner to a bolt, at a place on the sky. */
function addCorner(
  corners: Drawn<BoltCorner>,
  layout: CellFit,
  x: number,
  y: number,
): void {
  const corner = corners.add();
  corner.x = acrossOf(layout, x);
  corner.y = downOf(layout, y);
}
