import {
  Component,
  type ElementRef,
  computed,
  input,
  linkedSignal,
  viewChildren,
} from "@angular/core";
import { count } from "@fz/core/format";
import { IconComponent } from "@fz/ui/icon";
import type { Wind } from "../../rules/board/board";
import { goalName } from "../../rules/run/describe";
import type { Pictures } from "../../scene/pictures";
import type { RunState } from "../../view/run_state";
import { StarsComponent } from "../stars/stars.component";
import { goalPictureOf } from "./goal_pictures";

/** How far the chevron, which points down, turns to point the way each wind blows, in degrees clockwise. */
const WIND_TURNS: Readonly<Record<Wind, number>> = {
  down: 0,
  right: -90,
  up: 180,
  left: 90,
};

/** Returns a turn in degrees the short way round: a half turn either way at the most. */
function shortWay(degrees: number): number {
  return (((degrees % 360) + 540) % 360) - 180;
}

/**
 * Shows a level's figures, in the bar or in the panel beside the board: the
 * wind's arrow, the way it blows, and its moves to turn; each goal's
 * picture and what it still asks for, with a check once met; and the moves
 * left, in the warning color once they run low, over the stars the level
 * can still earn. It is marked `crowded` where the wind's stands beside
 * three goals, for a compact bar to set closer.
 *
 * Not a live region: the announcer says each change that matters.
 */
@Component({
  selector: "app-level-figures",
  imports: [IconComponent, StarsComponent],
  templateUrl: "./level_figures.component.html",
  styleUrl: "./level_figures.component.scss",
  host: { "[class.crowded]": "crowded()" },
})
export class LevelFiguresComponent {
  /** What the shell shows of the level in play. */
  readonly state = input.required<RunState>();

  /** The pictures of the pieces, or null before the board has baked them. */
  readonly pictures = input.required<Pictures | null>();

  /** The wind, as its figure shows it, or null for a level with none. */
  protected readonly wind = computed(() => {
    const wind = this.state().wind;
    if (wind === null) return null;
    return {
      blows: wind.blows,
      turnsIn:
        wind.turnsIn === null ? null : `turns in ${String(wind.turnsIn)}`,
    };
  });

  /**
   * How far the wind's arrow is turned, in degrees clockwise: from where it
   * last pointed, the short way round to the way the wind blows, so a wind
   * that turns a quarter turns it a quarter, as the sketch turns it, never
   * three.
   */
  protected readonly turn = linkedSignal<Wind | null, number>({
    source: () => this.state().wind?.blows ?? null,
    computation: (blows, previous) => {
      const from = previous?.value ?? 0;
      return blows === null ? from : from + shortWay(WIND_TURNS[blows] - from);
    },
  });

  /** Each goal, as its figure shows it: its name, its picture once the board has baked it, and what it still asks for. */
  protected readonly goals = computed(() => {
    const pictures = this.pictures();
    return this.state().goals.map(({ goal, left, met }) => ({
      name: goalName(goal),
      picture: pictures && goalPictureOf(goal, pictures),
      left,
      met,
    }));
  });

  /**
   * Whether the figures are five or more, the wind's, turning or not,
   * beside three goals and the moves: more than a compact bar holds in a
   * row on the narrowest phone.
   */
  protected readonly crowded = computed(() => {
    const { wind, goals } = this.state();
    return wind !== null && goals.length >= 3;
  });

  /** The moves left, whether they show low, and the word under them. */
  protected readonly moves = computed(() => {
    const { movesLeft, movesLow } = this.state();
    return {
      left: movesLeft,
      low: movesLow,
      label: movesLeft === 1 ? "move" : "moves",
    };
  });

  /** The stars still in reach, as they show lit under the moves left, and in words: left to earn, or earned once the Cleared card shows. */
  protected readonly stars = computed(() => {
    const { starsInReach: inReach, card } = this.state();
    const stars = count(inReach, "star", "stars");
    return {
      inReach,
      words:
        card?.what === "cleared" ? `${stars} earned` : `${stars} left to earn`,
    };
  });

  /** Each goal's picture, in the level's order, where a fuzzball's copy flies to. */
  readonly goalPictures = viewChildren<ElementRef<HTMLElement>>("goalPicture");
}
