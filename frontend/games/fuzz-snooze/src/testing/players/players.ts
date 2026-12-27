// The players the game is measured with, each made of dice: it looks at the
// sky only now and then, lines up a little off, and misses some of what comes
// at it. None of them is a person, so what their games come to tells one set
// of numbers from another, not how long a person lasts.

/** Every player, by name, the least able first, as the pinned figures list them. */
export const PLAYER_NAMES = ["New", "Casual", "Steady"] as const;

/** Names one of the players. */
export type PlayerName = (typeof PLAYER_NAMES)[number];

/** Describes how a player plays. A length is in widths, and a chance from 0 to 1. */
export interface Player {
  /** How long it goes between two looks at the sky, give or take a fifth, in milliseconds. It settles where to slide only as it looks. */
  readonly lookMs: number;
  /** How far off it lines up: twice this at the most to each side, and mostly far nearer. */
  readonly aimOff: number;
  /** The share it allows for of how far a sleeper swings while a spark climbs to it. */
  readonly lead: number;
  /** The share of your full slide it moves at, but when it dodges, which it does as fast as it can. */
  readonly pace: number;
  /** Its chance of noticing each yawn and each tumbler that comes at it. */
  readonly notices: number;
  /** How long before one reaches it that it can notice it, in milliseconds. */
  readonly noticeMs: number;
  /** Its chance at each look of standing still until the next. */
  readonly idles: number;
  /** How near your line a sleeper must be for it to send up a spark, or null to send them up all the time. */
  readonly sparksWithin: number | null;
  /** How many of the flock a jolt must wake for it to fire one, where nothing presses it to. */
  readonly joltsAt: number;
  /** Whether it goes for sinkers before others. */
  readonly sinkersFirst: boolean;
}

/** Each player, by name. */
export const PLAYERS: Readonly<Record<PlayerName, Player>> = {
  New: {
    lookMs: 600,
    aimOff: 0.4,
    lead: 0,
    pace: 0.4,
    notices: 0.45,
    noticeMs: 900,
    idles: 0.3,
    sparksWithin: null,
    joltsAt: 1,
    sinkersFirst: false,
  },
  Casual: {
    lookMs: 360,
    aimOff: 0.22,
    lead: 0.5,
    pace: 0.65,
    notices: 0.72,
    noticeMs: 1200,
    idles: 0.12,
    sparksWithin: 0.7,
    joltsAt: 3,
    sinkersFirst: false,
  },
  Steady: {
    lookMs: 240,
    aimOff: 0.13,
    lead: 0.9,
    pace: 0.85,
    notices: 0.92,
    noticeMs: 1500,
    idles: 0.03,
    sparksWithin: 0.4,
    joltsAt: 4,
    sinkersFirst: true,
  },
};
