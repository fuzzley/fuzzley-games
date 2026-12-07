import {
  Component,
  computed,
  contentChild,
  input,
  output,
} from "@angular/core";
import { formatPoints } from "@fz/core/format";
import type { RunStage } from "@fz/core/run";
import { CanvasCardsComponent, KeepKeysDirective } from "@fz/phaser/canvas";
import { IconComponent } from "@fz/ui/icon";
import { endTitle, tryAgainLabel, whereLost } from "../../rules/end_words";

/** The kind of brick a level brings in, as a Ready card introduces it. */
export interface BoardCardNewKind {
  /** The kind's name, as "Heavy block". */
  readonly name: string;
  /** What the kind does, as a sentence. */
  readonly about: string;
  /** A data URL of the kind's picture once the scene has drawn it, or null. */
  readonly picture: string | null;
}

/** What the Ready card shows, over a level waiting for its first move. */
export interface ReadyBoardCard {
  readonly kind: "ready";
  /** The card's heading, as "Level 3: Heavy". */
  readonly title: string;
  /** The kind of brick the level brings in, or null where it brings none. */
  readonly newKind?: BoardCardNewKind | null;
}

/** What the Paused card shows, over a paused level. */
export interface PausedBoardCard {
  readonly kind: "paused";
  /** The run's score. */
  readonly score: number;
}

/** What the Cleared card shows, over a level cleared with another to come. */
export interface ClearedBoardCard {
  readonly kind: "cleared";
  /** The card's heading, as "Level 3 cleared!". */
  readonly title: string;
  /** The run's score. */
  readonly score: number;
}

/**
 * What the Ended card shows, over an ended run once its result is closed: a
 * level lost, which the player may try again, or the last level cleared,
 * after which a new game begins.
 */
export type EndedBoardCard =
  | {
      readonly kind: "ended";
      /** A level lost. */
      readonly outcome: Extract<RunStage, "over">;
      /** The number of the level it was lost on, from 1. */
      readonly level: number;
      /** That level's name. */
      readonly name: string;
      /** The run's score. */
      readonly score: number;
    }
  | {
      readonly kind: "ended";
      /** The last level cleared. */
      readonly outcome: Extract<RunStage, "won">;
      /** The run's score. */
      readonly score: number;
    };

/** A card over a wall game's field, with what the shared frame renders. */
export type WallBoardCard =
  ReadyBoardCard | PausedBoardCard | ClearedBoardCard | EndedBoardCard;

/** The Ready card as it reads. */
interface ShownReady {
  readonly kind: "ready";
  readonly title: string;
  readonly newKind: BoardCardNewKind | null;
}

/** The Paused card as it reads. */
interface ShownPaused {
  readonly kind: "paused";
  readonly score: string;
}

/** The Cleared card as it reads. */
interface ShownCleared {
  readonly kind: "cleared";
  readonly title: string;
  readonly score: string;
}

/** The Ended card as it reads. */
interface ShownEnded {
  readonly kind: "ended";
  /** Whether the last level was cleared, which earns the trophy and a new game rather than another try. */
  readonly won: boolean;
  readonly title: string;
  /** Where a lost run was lost, or null for a won one. */
  readonly where: string | null;
  readonly score: string;
  /** What its button says: "Try again from level 3", or "New game" once every level is cleared. */
  readonly againLabel: string;
}

/** The card that says the board is being restored. */
interface ShownRestoring {
  readonly kind: "restoring";
}

/** A card as it reads. */
type ShownCard =
  ShownReady | ShownPaused | ShownCleared | ShownEnded | ShownRestoring;

/** The number the next board card's ids take, so two boards' never clash. */
let nextCardId = 0;

/**
 * Shows the card over a wall game's field, if any, as it is handed: Ready
 * (projecting `[fzReadyBody]` before the optional new-kind strip and the
 * sideways-phone hint), Paused (marked `data-fz-capture="skip"`), Cleared
 * (projecting `[fzClearedBody]` before the score and `[fzClearedFooter]`
 * before the Next level button), and Ended (with the trophy, where lost,
 * score and the game's next action). While `restoring` is true, after a lost
 * WebGL context, it shows the restoring card in place of any of them.
 *
 * Its element is the layer the cards show in, keeping `--margin` around the
 * field. It shows default content first (such as `<fz-canvas-cards>`), and
 * hides its own card whenever a projected `<fz-canvas-cards>` shows one or
 * `covered` is true (for a wrapper that re-projects `<fz-canvas-cards>`).
 * Its buttons keep their keys from the board, Phaser's keyboard target.
 */
@Component({
  selector: "fz-wall-board-card",
  imports: [IconComponent, KeepKeysDirective],
  templateUrl: "./wall_board_card.component.html",
  styleUrl: "./wall_board_card.component.scss",
})
export class WallBoardCardComponent {
  /** The id of the card's title, which names the card. */
  protected readonly titleId = `fz-wall-board-card-title-${String(nextCardId++)}`;

  /** The canvas's own cards, when projected straight into this component. */
  private readonly canvasCards = contentChild(CanvasCardsComponent);

  /** The card to show, or null for none. */
  readonly card = input.required<WallBoardCard | null>();

  /**
   * Whether the board is being restored, its WebGL context lost, which
   * shows its card in place of the one handed.
   */
  readonly restoring = input(false);

  /**
   * Whether the Ready card asks for the phone upright, for a bigger board:
   * true when the game's viewport is a phone on its side.
   */
  readonly sideways = input(false);

  /**
   * Whether another card covers this layer, as a wrapper's re-projected
   * `<fz-canvas-cards>` does; while true, this component shows none of its own.
   */
  readonly covered = input(false);

  /** Emitted as the player goes on with the paused level. */
  readonly resumeRun = output();

  /** Emitted as the player goes on to the next level. */
  readonly nextLevel = output();

  /** Emitted as the player tries the lost level again. */
  readonly tryAgain = output();

  /** Emitted as the player asks for a new game, after the last level is cleared. */
  readonly newGame = output();

  /** Its own card as it reads, and none while the canvas's shows. */
  protected readonly shown = computed<ShownCard | null>(() => {
    if (this.covered() || this.canvasCards()?.card()) return null;
    if (this.restoring()) return { kind: "restoring" };
    const card = this.card();
    if (card === null) return null;
    switch (card.kind) {
      case "ready":
        return {
          kind: "ready",
          title: card.title,
          newKind: card.newKind ?? null,
        };
      case "paused":
        return { kind: "paused", score: formatPoints(card.score) };
      case "cleared":
        return {
          kind: "cleared",
          title: card.title,
          score: formatPoints(card.score),
        };
      case "ended":
        return endedOf(card);
    }
  });

  /** Asks for a new game once every level is cleared, else to try the lost level again. */
  protected startAgain(won: boolean): void {
    if (won) {
      this.newGame.emit();
    } else {
      this.tryAgain.emit();
    }
  }
}

/** Returns the Ended card as it reads. */
function endedOf(card: EndedBoardCard): ShownEnded {
  const shown = { title: endTitle(card), score: formatPoints(card.score) };
  return card.outcome === "won"
    ? {
        kind: "ended",
        won: true,
        where: null,
        againLabel: "New game",
        ...shown,
      }
    : {
        kind: "ended",
        won: false,
        where: whereLost(card.level, card.name),
        againLabel: tryAgainLabel(card.level),
        ...shown,
      };
}
