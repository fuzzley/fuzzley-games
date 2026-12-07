import {
  Component,
  computed,
  contentChild,
  inject,
  input,
  output,
} from "@angular/core";
import {
  type EndedBoardCard,
  type PausedBoardCard,
  type WallBoardCard,
  WallBoardCardComponent,
} from "@fz/brick-wall/app/board_card";
import { count, formatPoints } from "@fz/core/format";
import { GameViewportService } from "@fz/game-ui/viewport";
import { CanvasCardsComponent } from "@fz/phaser/canvas";
import { IconComponent } from "@fz/ui/icon";
import { type BrickKindId, brickKind } from "../../rules/catalog/bricks";
import { describeBoon } from "../../rules/run/describe";
import type { LevelTally } from "../../rules/run/scoring";
import { MOST_STARS, starsFor } from "../../rules/run/stars";
import type { Boon } from "../../rules/shot";
import { CrewComponent } from "../bar/crew.component";
import type { HelpPictures } from "../help/help.component";

/** What the Ready card shows, over a level waiting for its first move. */
export interface ReadyCard {
  readonly kind: "ready";
  /** The level's number, from 1. */
  readonly level: number;
  /** The level's name. */
  readonly name: string;
  /** The boon the level's jumps earn. */
  readonly boon: Boon;
  /** The kind of brick the level brings in, the one whose `firstLevel` it is, or null. */
  readonly newKind: BrickKindId | null;
}

/** What the Paused card shows, over a paused level. */
export type PausedCard = PausedBoardCard;

/** What the Cleared card shows, over a level cleared with another to come. */
export interface ClearedCard {
  readonly kind: "cleared";
  /** The level's number, from 1. */
  readonly level: number;
  /** The rounds it took. */
  readonly rounds: number;
  /** Its par, in rounds, which with the rounds says the stars it earned. */
  readonly par: number;
  /** How its points added up. */
  readonly tally: LevelTally;
  /** The run's score. */
  readonly score: number;
  /** Each friend its cages freed, by its ink, 0 to 7: the crew's `friends`. */
  readonly friends: readonly number[];
}

/**
 * What the Ended card shows, over an ended run once its result is closed: a
 * level lost, which the player may try again, or the last level cleared,
 * after which a new game begins.
 */
export type EndedCard = EndedBoardCard;

/** A card over the field, with what it shows. */
export type BoardCard = ReadyCard | PausedCard | ClearedCard | EndedCard;

/** A line of how a cleared level's points added up. */
interface TallyLine {
  readonly label: string;
  readonly points: string;
}

/** Brick Fuzz Pop's Cleared card body and footer as they read. */
interface ShownCleared {
  /** A star for each earned. */
  readonly stars: readonly number[];
  /** The stars in words, since they are pictures: "2 of 3 stars". */
  readonly starsWords: string;
  /** The shots against par: "7 shots, par 9". */
  readonly rounds: string;
  readonly tally: readonly TallyLine[];
  readonly friends: readonly number[];
  /** The friends freed in words, since the crew is pictures, or null for none. */
  readonly friendsWords: string | null;
}

/**
 * Shows the card over the field, if any, through `<fz-wall-board-card>`: the
 * level waiting for its first move (projecting what its jumps earn), Paused,
 * Cleared (projecting its stars, its rounds against par, its tally and its
 * freed crew), Ended, and the restoring notice while a lost WebGL context
 * comes back.
 *
 * Its element is the layer the cards show in, which the board lays over the
 * field, a card keeping the board's margin around the field (`--margin`). It
 * re-projects the canvas's own cards (`<fz-canvas-cards>`) and tells
 * `<fz-wall-board-card>` whenever one covers the layer.
 */
@Component({
  selector: "app-board-card",
  imports: [CrewComponent, IconComponent, WallBoardCardComponent],
  templateUrl: "./board_card.component.html",
  styleUrl: "./board_card.component.scss",
})
export class BoardCardComponent {
  private readonly viewport = inject(GameViewportService);

  /** The canvas's own cards, which the board hands it, if it does. */
  private readonly canvasCards = contentChild(CanvasCardsComponent);

  /** The card to show, or null for none. */
  readonly card = input.required<BoardCard | null>();

  /**
   * Whether the board is being restored, its WebGL context lost, which
   * shows its card in place of the one handed.
   */
  readonly restoring = input(false);

  /** The pictures of every kind of brick, How to play's, or null before the scene has drawn. */
  readonly pictures = input<HelpPictures | null>(null);

  /** Emitted as the player goes on with the paused level. */
  readonly resumeRun = output();

  /** Emitted as the player goes on to the next level. */
  readonly nextLevel = output();

  /** Emitted as the player tries the lost level again. */
  readonly tryAgain = output();

  /** Emitted as the player asks for a new game, after the last level is cleared. */
  readonly newGame = output();

  /** Whether the Ready card asks for the phone upright, for a bigger board: on a phone on its side. */
  protected readonly sideways = computed(
    () => this.viewport.formFactor() === "phone-landscape",
  );

  /** Whether a re-projected `<fz-canvas-cards>` is showing its own card over the layer. */
  protected readonly covered = computed(() =>
    Boolean(this.canvasCards()?.card()),
  );

  /** The card handed to the shared `<fz-wall-board-card>` frame. */
  protected readonly wallCard = computed<WallBoardCard | null>(() => {
    const card = this.card();
    if (card === null) return null;
    switch (card.kind) {
      case "ready":
        return {
          kind: "ready",
          title: `Level ${String(card.level)}: ${card.name}`,
          newKind:
            card.newKind === null
              ? null
              : {
                  name: brickKind(card.newKind).name,
                  about: brickKind(card.newKind).about,
                  picture: this.pictures()?.bricks[card.newKind] ?? null,
                },
        };
      case "cleared":
        return {
          kind: "cleared",
          title: `Level ${String(card.level)} cleared!`,
          score: card.score,
        };
      case "paused":
      case "ended":
        return card;
    }
  });

  /** What the Ready card says the level's jumps earn, or null for other cards. */
  protected readonly readyBoon = computed<string | null>(() => {
    const card = this.card();
    return card?.kind === "ready" ? describeBoon(card.boon) : null;
  });

  /** The Cleared card's stars, rounds, tally and crew, or null for other cards. */
  protected readonly cleared = computed<ShownCleared | null>(() => {
    const card = this.card();
    return card?.kind === "cleared" ? clearedOf(card) : null;
  });
}

/** Returns Brick Fuzz Pop's Cleared card body and footer as they read. */
function clearedOf(card: ClearedCard): ShownCleared {
  const { tally, friends } = card;
  const stars = starsFor(card.rounds, card.par);
  return {
    stars: Array.from({ length: stars }, (_, star) => star),
    starsWords: `${String(stars)} of ${count(MOST_STARS, "star", "stars")}`,
    rounds: `${count(card.rounds, "shot", "shots")}, par ${String(card.par)}`,
    tally: [
      { label: "Bricks", points: formatPoints(tally.bricks) },
      { label: "Jumps", points: formatPoints(tally.jumps) },
      { label: "Stars", points: formatPoints(tally.stars) },
    ],
    friends,
    friendsWords:
      friends.length === 0
        ? null
        : `${count(friends.length, "friend", "friends")} freed`,
  };
}
