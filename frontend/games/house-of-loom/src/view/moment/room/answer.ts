// A room thing answering a tap, as the sketch's answer() plays it: a swing
// from its top and a rock on its base, each swaying and dying away; a
// bounce on its base, squashing and widening twice; a flutter from its top,
// shivering and dying away; or a swell about its middle and back; each
// sounding as it is tapped, with stars, drops or steam flying from a thing
// that has them, cut as it stops, and the fuzzball looking its way while it
// answers. A lamp the tap switches lights or goes out at once. With Less
// motion an answer is its sound alone, and a lamp still lights.

import { clamp } from "@fz/core/math";
import { wobbleAt } from "@fz/core/motion";
import type { Answer, AnswerMove } from "../../../rules/catalog/room_things";
import type { Change } from "../../../rules/game/change";
import { ROOM_VIEWS } from "../../art/room/views";
import type { SoundName } from "../../sounds/sounds";
import { MomentDraft, type StageAtTap, type TrackDraft } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment, Pivot } from "../moment";

/** Describes a room thing answering a tap, the change that plays as an answer. */
export type Answered = Extract<Change, { readonly kind: "answer" }>;

/** The point of a thing each way of answering turns and scales it about: a swing and a flutter its top, a rock and a bounce its base, and a swell its middle. */
const ANSWERS_ABOUT = {
  swing: "top",
  rock: "bottom",
  bounce: "bottom",
  flutter: "top",
  pulse: "middle",
} as const satisfies Readonly<Record<AnswerMove, Pivot>>;

/** Returns the sound a thing answers a tap with. */
function answerSound(answer: Answer): SoundName {
  return `answer-${answer.sound}`;
}

/** Returns how long a way of answering a tap plays. */
export function answerMs(move: AnswerMove, feel: FeelTuning): number {
  switch (move) {
    case "swing":
      return feel.swingMs;
    case "rock":
      return feel.rockMs;
    case "bounce":
      return feel.bounceMs;
    case "flutter":
      return feel.flutterMs;
    case "pulse":
      return feel.pulseMs;
  }
}

/** Traces a thing swaying a turn each way, a radian each radianMs, and dying away by the feel's power until it rests at ms, as a swing and a rock do, where `KeysDraft.sway()` dies away in a line. */
function swayDyingAway(
  track: TrackDraft,
  ms: number,
  turn: number,
  radianMs: number,
  feel: FeelTuning,
): void {
  track
    .of("turn")
    .trace(
      0,
      ms,
      (at) =>
        turn * Math.sin(at / radianMs) * (1 - at / ms) ** feel.answerDieAway,
    );
}

/** Writes into a moment the lamp a tap switched lighting or going out as it is tapped, where the tap switched one. */
function switchLight(draft: MomentDraft, { spot, lit }: Answered): void {
  if (lit !== undefined) {
    draft.effect({ kind: "light", atMs: 0, spot, on: lit });
  }
}

/** Returns the moment a spot's thing answers a tap in, sounding as it is tapped, its lamp switched at once, and the fuzzball looking its way until it rests. */
export function answerMoment(
  change: Answered,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const { spot, answer } = change;
  const view = ROOM_VIEWS[change.thing];
  const [x, y] = view;
  const draft = new MomentDraft(stage.is, feel).plays(0, answerSound(answer));
  const { move, effect } = answer;
  const track = draft.spot(spot, ANSWERS_ABOUT[move]);
  const ms = answerMs(move, feel);
  switchLight(draft, change);
  if (effect !== undefined) {
    draft.effect({ kind: effect, atMs: 0, spot, view, untilMs: ms });
  }
  draft
    .gaze(
      0,
      0,
      clamp(
        x / feel.answerGazeAcross,
        -feel.answerGazeAcrossMost,
        feel.answerGazeAcrossMost,
      ),
      clamp(
        (y - feel.answerGazeLevel) / feel.answerGazeDown,
        -feel.answerGazeUpMost,
        feel.answerGazeDownMost,
      ),
      "linear",
    )
    .gaze(ms, 0, 0, 0, "linear");
  switch (move) {
    case "swing":
      swayDyingAway(track, ms, feel.swingTurn, feel.swingRadianMs, feel);
      break;
    case "rock":
      swayDyingAway(track, ms, feel.rockTurn, feel.rockRadianMs, feel);
      break;
    case "bounce":
      track
        .of("squash")
        .trace(
          0,
          ms,
          (at) => 1 - feel.bounceSquash * wobbleAt(at / ms, feel.bounces),
        );
      track
        .of("widen")
        .trace(
          0,
          ms,
          (at) => 1 + feel.bounceWiden * wobbleAt(at / ms, feel.bounces),
        );
      break;
    case "flutter":
      track.of("turn").sway(ms, feel.flutterTurn, feel.flutterRadianMs);
      track
        .of("widen")
        .trace(
          0,
          ms,
          (at) =>
            1 +
            feel.flutterWiden *
              Math.sin(at / feel.flutterWidenRadianMs) *
              (1 - at / ms),
        );
      break;
    case "pulse":
      track.of("scale").move(0, ms, 1 + feel.pulseSwell, "wobble");
      break;
  }
  return draft.finish();
}

/** Returns the moment a spot's thing answers a tap in with Less motion: its sound alone, and its lamp switched at once. */
export function answeredAtOnce(
  change: Answered,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(
    0,
    answerSound(change.answer),
  );
  switchLight(draft, change);
  return draft.finish();
}
