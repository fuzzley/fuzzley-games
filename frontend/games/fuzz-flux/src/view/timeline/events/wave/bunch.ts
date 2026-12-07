// A bunch gathered: it sees itself and huddles, wide-eyed, then plays its
// chord as each of it hops off in turn along it with a bubble's pop, or,
// where it makes a special, the rest run into the one that stays as the
// special shows to its own sound, though with Less motion they hop off as
// ever; and over it, in a move's later waves, its wave's mark. Each of it
// sheds what it wears a moment before it goes, hopping off, running into
// the special or staying to become it, by each element's event in the
// list, as a cage or a burr.

import { squareOf } from "../../../../rules/board/cells";
import type { KindId } from "../../../../rules/catalog/kinds";
import type { Bunch, Hit } from "../../../../rules/move/record";
import type { FeelTuning } from "../../config/feel";
import { RAISED } from "../../board/looks";
import {
  type Part,
  cue,
  facing,
  moves,
  noteCue,
  sets,
  tuftsOf,
} from "../../part";
import { type Standing, standingOn } from "../../board/standing";
import type { Place } from "../../timeline";
import { type WavePlay, stayingThrough } from "../../phases/wave_play";
import { shedInBunch } from "../elements/burr";
import { openedInBunch } from "../elements/cage";
import { gatheredFrom, hopOff } from "./hop";
import { chordOf } from "./chord";
import { MADE_SOUNDS, type Made, madeOf } from "../specials/made";
import { waveMarkOf } from "./mark";

/** Returns the parts of a fuzzball of a bunch shedding what it wears a moment before it goes, as a cage or a burr, or none for one that wears nothing. */
type ShedEvent = (
  standing: Standing,
  goesMs: number,
  feel: FeelTuning,
) => readonly Part[];

/** Each element's event for what a fuzzball of a bunch sheds before it goes. */
const SHED_EVENTS: readonly ShedEvent[] = [openedInBunch, shedInBunch];

/** Describes a fuzzball of a bunch gathered from its square. */
interface Member {
  readonly standing: Standing;
  /** The kind it is gathered as, or null for the frizzball. */
  readonly kind: KindId | null;
}

/**
 * Returns the parts of a bunch gathered, the wave's bunches hopping off in
 * the order given, holding the board until it may fall.
 */
export function bunchOf(
  bunch: Bunch,
  order: number,
  play: WavePlay,
): readonly Part[] {
  const { feel, grid } = play;
  const members = play.wave.hits.flatMap((hit) => memberOf(bunch, hit, play));
  const making = bunch.makes;
  const stays =
    making !== null && grid.squares[making.square]?.piece?.id === making.piece;
  const staying =
    making !== null && stays ? standingOn(grid, making.square) : null;
  const keeper = making === null ? null : squareOf(making.square, grid.width);
  const hopsMs = play.hopsMs + order * feel.bunchGapMs;
  const lastHopMs = hopsMs + members.length * feel.hopGapMs;
  // With Less motion, the rest of a bunch that makes a special hop off too.
  const runInto = play.motion === "full" ? keeper : null;
  return [
    ...[
      ...members.map(({ standing }) => standing),
      ...(staying === null ? [] : [staying]),
    ].flatMap((standing) =>
      huddle(standing, keeper ?? middleOf(bunch, grid.width), play),
    ),
    ...chordOf(
      bunch.squares.length,
      play.before + order,
      hopsMs,
      order === 0 ? 1 : feel.laterBunchVolume,
      feel,
    ),
    ...members.flatMap(({ standing, kind }, index) => [
      noteCue(
        "pop",
        hopsMs + feel.bubbleAfterMs + index * feel.bubbleGapMs,
        play.before + index,
        feel.bubbleVolume,
      ),
      ...(runInto === null
        ? shedAndHopOff(
            standing,
            kind,
            hopsMs + (index + 1) * feel.hopGapMs,
            play,
          )
        : [
            ...shedding(standing, hopsMs, feel),
            ...runIn(standing, kind, runInto, hopsMs, feel),
          ]),
    ]),
    ...(staying === null ? [] : shedding(staying, hopsMs, feel)),
    { what: "hold", atMs: lastHopMs + feel.hopMs * feel.fallAfterHop },
    ...waveMarkOf(middleOf(bunch, grid.width), hopsMs, play),
    ...(making === null
      ? []
      : specialMade(
          {
            making,
            kind: bunch.kind,
            at: squareOf(making.square, grid.width),
            stays,
            onlookers: stayingThrough(play).filter(
              ({ piece }) => piece.id !== making.piece,
            ),
          },
          hopsMs,
          feel,
        )),
  ];
}

/** Returns the parts of the special a bunch makes, to its sound, as the rest run into it from a moment, holding the board until it may fall. */
function specialMade(
  made: Made,
  runInMs: number,
  feel: FeelTuning,
): readonly Part[] {
  return [
    cue(MADE_SOUNDS[made.making.what], runInMs + feel.madeSoundAfterMs),
    ...madeOf(made, runInMs + feel.runInMs - feel.madeLeadMs, feel),
    { what: "hold", atMs: runInMs + feel.runInMs + feel.fallAfterMadeMs },
  ];
}

/** Returns a hit as a fuzzball of a bunch gathered from its square, or none for any other hit. */
function memberOf(bunch: Bunch, hit: Hit, play: WavePlay): readonly Member[] {
  return hit.what === "gathered" &&
    hit.blast === null &&
    hit.step === 0 &&
    bunch.squares.includes(hit.square)
    ? [{ standing: standingOn(play.grid, hit.square), kind: hit.kind }]
    : [];
}

/** Returns the middle of a bunch's squares. */
function middleOf(bunch: Bunch, width: number): Place {
  const places = bunch.squares.map((square) => squareOf(square, width));
  return {
    x: places.reduce((sum, { x }) => sum + x, 0) / places.length,
    y: places.reduce((sum, { y }) => sum + y, 0) / places.length,
  };
}

/** Returns the parts of a fuzzball of a bunch huddling toward a place, wide-eyed, as the wave starts. */
function huddle(
  { piece, at }: Standing,
  toward: Place,
  play: WavePlay,
): readonly Part[] {
  const { feel } = play;
  const across = toward.x - at.x;
  const down = toward.y - at.y;
  const far = Math.hypot(across, down) || 1;
  return [
    facing(piece.id, play.startMs, "eep"),
    ...sets(piece.id, play.startMs, { lookX: across / far, lookY: down / far }),
    ...moves(piece.id, play.startMs, feel.huddleMs * play.quickening, "out", {
      x: at.x + (across / far) * feel.huddleLean,
      y: at.y + (down / far) * feel.huddleLean,
      scaleX: feel.huddleScale,
      scaleY: feel.huddleScale,
    }),
  ];
}

/** Returns the parts of a fuzzball of a bunch shedding what it wears a moment before it goes, by each element's event. */
function shedding(
  standing: Standing,
  goesMs: number,
  feel: FeelTuning,
): readonly Part[] {
  return SHED_EVENTS.flatMap((event) => event(standing, goesMs, feel));
}

/** Returns the parts of a fuzzball of a bunch hopping off at a moment, shedding what it wears first. */
function shedAndHopOff(
  standing: Standing,
  kind: KindId | null,
  hopMs: number,
  play: WavePlay,
): readonly Part[] {
  return [
    ...shedding(standing, hopMs, play.feel),
    ...hopOff(standing, kind, hopMs, play.before, play.feel),
  ];
}

/** Returns the parts of a fuzzball of a bunch running into the special it makes, shrinking and fading as it goes. */
function runIn(
  { piece, at }: Standing,
  kind: KindId | null,
  keeper: Place,
  atMs: number,
  feel: FeelTuning,
): readonly Part[] {
  const fadeMs = atMs + feel.runInMs * feel.runInFadeFrom;
  return [
    facing(piece.id, atMs, "happy"),
    ...sets(piece.id, atMs, { raise: RAISED.moving }),
    ...moves(piece.id, atMs, feel.runInMs, "in", {
      ...keeper,
      scaleX: feel.runInScale,
      scaleY: feel.runInScale,
    }),
    ...moves(piece.id, fadeMs, feel.runInMs * (1 - feel.runInFadeFrom), "in", {
      fade: 1,
    }),
    ...tuftsOf(kind, atMs, at, feel.runInTufts, feel.tuftPower),
    { what: "leaves", piece: piece.id, atMs: atMs + feel.runInMs },
    ...gatheredFrom({ piece, at }, atMs),
  ];
}
