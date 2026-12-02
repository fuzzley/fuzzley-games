// A room thing answering a tap, as the sketch's answer() plays it: a swing
// from its top and a rock on its base, each swaying and dying away; a
// bounce on its base, squashing and widening twice; a flutter from its top,
// shivering and dying away; or a swell about its middle and back; each
// sounding as it is tapped. With Less motion an answer is its sound alone.

import { wobbleAt } from "@fz/core/motion";
import type { Answer, AnswerMove } from "../../../rules/catalog/room_things";
import type { SpotId } from "../../../rules/catalog/spots";
import {
  MomentDraft,
  type StageAtTap,
  type TrackDraft,
  stillMoment,
} from "../build";
import type { FeelTuning } from "../feel";
import type { Moment, Pivot } from "../moment";
import type { SoundName } from "../../sounds/sounds";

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

/** Traces a thing swaying a turn each way, a radian each radianMs, and dying away until it rests at ms, as a swing and a rock do. */
function sway(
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

/** Returns the moment a spot's thing answers a tap in, sounding as it is tapped. */
export function answerMoment(
  spot: SpotId,
  answer: Answer,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, answerSound(answer));
  const { move } = answer;
  const track = draft.spot(spot, ANSWERS_ABOUT[move]);
  const ms = answerMs(move, feel);
  const left = (at: number): number => 1 - at / ms;
  switch (move) {
    case "swing":
      sway(track, ms, feel.swingTurn, feel.swingRadianMs, feel);
      break;
    case "rock":
      sway(track, ms, feel.rockTurn, feel.rockRadianMs, feel);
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
      track
        .of("turn")
        .trace(
          0,
          ms,
          (at) =>
            feel.flutterTurn * Math.sin(at / feel.flutterRadianMs) * left(at),
        );
      track
        .of("widen")
        .trace(
          0,
          ms,
          (at) =>
            1 +
            feel.flutterWiden *
              Math.sin(at / feel.flutterWidenRadianMs) *
              left(at),
        );
      break;
    case "pulse":
      track.of("scale").move(0, ms, 1 + feel.pulseSwell, "wobble");
      break;
  }
  return draft.finish();
}

/** Returns the moment a spot's thing answers a tap in with Less motion: its sound alone. */
export function answeredAtOnce(
  answer: Answer,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  return stillMoment(stage.is, feel, answerSound(answer));
}
