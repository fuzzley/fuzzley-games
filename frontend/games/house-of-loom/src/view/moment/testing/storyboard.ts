// Storyboard harness shared only by src/view/moment/'s storyboard specs:
// builds taps and frames, finds the active tap for each shot, samples its
// moment and effects, and runs each storyboard's frame assertions.

import { itemAt } from "@fz/core/records";
import type { ThingId } from "../../../rules/catalog/wardrobe";
import type { Change } from "../../../rules/game/change";
import { NO_TURN } from "../../../rules/judge/judged";
import type { Worn } from "../../../rules/look/look";
import type { ShortLook } from "../../../testing/looks";
import { type TapMore, tapOn } from "../../../testing/taps";
import type { StageAtTap } from "../build";
import { type EffectsFrame, effectsFor, sampleEffects } from "../effects";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { momentOf } from "../moment_of";
import { frameFor, sampleAt } from "../sample";

/** Where a tapped tile lies, in the fuzzball's units. */
export const TILE = [-150, 400] as const;

/** A wish ticked by a change. */
export const A_WISH = { ticked: [1], unticked: [], minded: false } as const;

/** Describes a tap of a storyboard's script: when, what the script taps, what it changed and the stage as it landed. */
export interface Tap {
  readonly atMs: number;
  readonly script: string;
  readonly change: Change;
  readonly stage: StageAtTap;
}

/** Describes the moment of the tap before a frame, and how far into it the frame is. */
export interface Played {
  readonly moment: Moment;
  readonly ms: number;
}

/** Describes a frame of a storyboard: when, its caption, what it reads of the frame the moment of the tap before it shows then, or of the moment, and what the caption says that is. */
export interface Shot {
  readonly atMs: number;
  readonly caption: string;
  readonly reads: (
    frame: MomentFrame,
    effects: EffectsFrame,
    played: Played,
  ) => Readonly<Record<string, unknown>>;
  readonly shows: Readonly<Record<string, unknown>>;
}

/** Describes a storyboard: its file's name, the taps of its script whose moments its frames show, and its frames. */
export interface Story {
  readonly id: string;
  readonly taps: readonly Tap[];
  readonly shots: readonly Shot[];
}

/** Returns a tap of a storyboard's script. */
export function tap(
  atMs: number,
  script: string,
  change: Change,
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
): Tap {
  return { atMs, script, change, stage: tapOn(was, is, more) };
}

/** Returns a frame of a storyboard. */
export function shot(
  atMs: number,
  caption: string,
  reads: Shot["reads"],
  shows: Shot["shows"],
): Shot {
  return { atMs, caption, reads, shows };
}

/** Returns a change of the dressing room that puts a hat on, swaps it or takes it off. */
export function hat(
  was: ThingId | undefined,
  is: ThingId | undefined,
  liked = false,
): Change {
  return {
    kind: "wear",
    slot: "hat",
    was: was === undefined ? undefined : { id: was },
    is: is === undefined ? undefined : { id: is },
    wishes: liked ? A_WISH : NO_TURN,
  };
}

/** Returns the sounds a moment has played by a while into it, in order. */
export function sounded({ moment, ms }: Played): readonly string[] {
  return moment.cues
    .filter((cue) => cue.kind === "play" && cue.atMs <= ms)
    .map((cue) => cue.sound);
}

/** Returns the thing in the air in a frame, or none. */
export function flyer(frame: MomentFrame): Worn | undefined {
  return itemAt(frame.flying, 0).thing;
}

/** Returns the last of a storyboard's taps by a time, throwing if taps are out of order or none precede it. */
export function lastTap(story: Story, atMs: number): Tap {
  for (let i = 1; i < story.taps.length; i++) {
    const prev = itemAt(story.taps, i - 1);
    const curr = itemAt(story.taps, i);
    if (curr.atMs <= prev.atMs) {
      throw new RangeError(
        `${story.id} has non-ascending tap "${curr.script}" at ${String(curr.atMs)}.`,
      );
    }
  }
  const last = story.taps.filter((each) => each.atMs <= atMs).at(-1);
  if (last === undefined) {
    throw new RangeError(`${story.id} has no tap by ${String(atMs)}.`);
  }
  return last;
}

/** Returns the frame and the effects the moment of the last tap before a time shows then, and the moment playing. */
export function showing(
  story: Story,
  atMs: number,
): readonly [MomentFrame, EffectsFrame, Played] {
  const last = lastTap(story, atMs);
  const moment: Moment = momentOf(last.change, last.stage, FEEL, "full");
  const ms = atMs - last.atMs;
  return [
    sampleAt(moment, ms, frameFor()),
    sampleEffects(moment, ms, FEEL, effectsFor()),
    { moment, ms },
  ];
}

/** Registers Vitest suites asserting every shot of each storyboard against its sampled moment frame. */
export function describeStoryboards(stories: readonly Story[]): void {
  describe.each(stories)("the storyboard $id", (story) => {
    it.each(story.shots)(
      "shows its frame at $atMs: $caption",
      ({ atMs, reads, shows }) => {
        expect(reads(...showing(story, atMs))).toEqual(shows);
      },
    );
  });
}
