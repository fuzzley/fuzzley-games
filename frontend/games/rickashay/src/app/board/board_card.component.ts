import {
  Component,
  computed,
  contentChild,
  inject,
  input,
  output,
} from "@angular/core";
import {
  type BoardCardNewKind,
  type EndedBoardCard,
  type PausedBoardCard,
  type WallBoardCard,
  WallBoardCardComponent,
} from "@fz/brick-wall/app/board_card";
import { count, formatPoints } from "@fz/core/format";
import { GameViewportService } from "@fz/game-ui/viewport";
import { CanvasCardsComponent } from "@fz/phaser/canvas";
import { IconComponent } from "@fz/ui/icon";
import { type KindId, kindOf } from "../../rules/catalog/kinds";
import { starLabel } from "../../rules/run/describe";
import type { LevelPoints } from "../../rules/run/scoring";
import {
  MOST_STARS,
  STARS,
  type StarFlags,
  starCount,
} from "../../rules/run/stars";
import type { Pictures } from "../../view/art/pictures";
import { kindAbout } from "../help/kinds";

/** What the Ready card shows, over a level waiting for its first shot. */
export interface ReadyCard {
  readonly kind: "ready";
  /** The level's number, from 1. */
  readonly level: number;
  /** The level's name. */
  readonly name: string;
  /** What its wall is built around. */
  readonly around: string;
  /** Its par, in shots, on the depth it begins on. */
  readonly par: number;
  /** Its rally mark on that depth. */
  readonly mark: number;
  /** The kind of brick the level brings in, the one whose `firstLevel` it is, or null. */
  readonly newKind: KindId | null;
}

/** What the Paused card shows, over a paused level. */
export type PausedCard = PausedBoardCard;

/** What the Cleared card shows, over a level cleared with another to come. */
export interface ClearedCard {
  readonly kind: "cleared";
  /** The level's number, from 1. */
  readonly level: number;
  /** The shots it took. */
  readonly rounds: number;
  /** Its par, in shots. */
  readonly par: number;
  /** Its rally mark on the depth it began on. */
  readonly mark: number;
  /** The stars it earned. */
  readonly stars: StarFlags;
  /** The best rally of its shots. */
  readonly bestRally: number;
  /** How its points added up. */
  readonly points: LevelPoints;
  /** The run's score. */
  readonly score: number;
}

/**
 * What the Ended card shows, over an ended run once its result is closed: a
 * level lost, which the player may try again, or the last level cleared,
 * after which a new game begins.
 */
export type EndedCard = EndedBoardCard;

/** A card over the field, with what it shows. */
export type BoardCard = ReadyCard | PausedCard | ClearedCard | EndedCard;

/** A line of a card's list: a name and a figure. */
interface FigureLine {
  readonly label: string;
  readonly value: string;
}

/** A star on the Cleared card, by its name, earned or missed, with its icon. */
interface ShownStar {
  readonly label: string;
  readonly earned: boolean;
  readonly icon: "star" | "star-outline";
}

/** Rickashay's Ready body projected into `<fz-wall-board-card>`. */
interface ReadyBody {
  readonly around: string;
  /** Its par and its rally mark. */
  readonly figures: readonly FigureLine[];
}

/** Rickashay's Cleared body projected into `<fz-wall-board-card>`. */
interface ClearedBody {
  /** Each star by its name, in order, earned or missed. */
  readonly stars: readonly ShownStar[];
  /** The stars in words, since they are pictures: "2 of 3 stars". */
  readonly starsWords: string;
  /** The shots against par and the best rally. */
  readonly play: readonly FigureLine[];
  /** How the points added up. */
  readonly tally: readonly FigureLine[];
}

/**
 * Shows the card over the field, if any, through `<fz-wall-board-card>`,
 * projecting Rickashay's Ready body (what its wall is built around, par and
 * rally mark) and Cleared body (the three stars by name, shots against par,
 * best rally and points tally).
 *
 * Its element is the layer the cards show in, which the board lays over the
 * field, a card keeping the board's margin around the field (`--margin`). It
 * re-projects the canvas's own cards (`<fz-canvas-cards>`), passing
 * `covered` while they show so `<fz-wall-board-card>` shows none of its own.
 */
@Component({
  selector: "app-board-card",
  imports: [IconComponent, WallBoardCardComponent],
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

  /** The pictures of each drawn kind of brick, or null before the scene has drawn them. */
  readonly pictures = input<Pictures | null>(null);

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

  /** Whether a re-projected `<fz-canvas-cards>` covers this layer. */
  protected readonly covered = computed(() =>
    Boolean(this.canvasCards()?.card()),
  );

  /** The card mapped for `<fz-wall-board-card>`, or null for none. */
  protected readonly wallCard = computed<WallBoardCard | null>(() => {
    const card = this.card();
    if (card === null) return null;
    switch (card.kind) {
      case "ready":
        return {
          kind: "ready",
          title: `Level ${String(card.level)}: ${card.name}`,
          newKind: this.newKindOf(card.newKind),
        };
      case "paused":
        return card;
      case "cleared":
        return {
          kind: "cleared",
          title: `Level ${String(card.level)} cleared!`,
          score: card.score,
        };
      case "ended":
        return card;
    }
  });

  /** The Ready card's projected body, or null when another card shows. */
  protected readonly ready = computed<ReadyBody | null>(() => {
    if (this.covered() || this.restoring()) return null;
    const card = this.card();
    if (card?.kind !== "ready") return null;
    return {
      around: `${card.around}.`,
      figures: [
        { label: "Par", value: count(card.par, "shot", "shots") },
        { label: "Rally mark", value: String(card.mark) },
      ],
    };
  });

  /** The Cleared card's projected body, or null when another card shows. */
  protected readonly cleared = computed<ClearedBody | null>(() => {
    if (this.covered() || this.restoring()) return null;
    const card = this.card();
    if (card?.kind !== "cleared") return null;
    return clearedBodyOf(card);
  });

  /** Returns the new brick kind strip for `<fz-wall-board-card>`, or null. */
  private newKindOf(newKind: KindId | null): BoardCardNewKind | null {
    if (newKind === null) return null;
    return {
      name: kindOf(newKind).name,
      about: kindAbout(newKind),
      picture: this.pictures()?.bricks[newKind] ?? null,
    };
  }
}

/** Returns Rickashay's Cleared body as it reads. */
function clearedBodyOf(card: ClearedCard): ClearedBody {
  const { points } = card;
  return {
    stars: STARS.map((star) => {
      const earned = card.stars[star];
      return {
        label: starLabel(star, card.par, card.mark),
        earned,
        icon: earned ? "star" : "star-outline",
      };
    }),
    starsWords: `${String(starCount(card.stars))} of ${count(MOST_STARS, "star", "stars")}`,
    play: [
      {
        label: "Shots",
        value: `${String(card.rounds)}, par ${String(card.par)}`,
      },
      { label: "Best rally", value: String(card.bestRally) },
    ],
    tally: [
      { label: "Strikes", value: formatPoints(points.strikes) },
      { label: "Floor bounces", value: formatPoints(points.bounces) },
      { label: "Jumps", value: formatPoints(points.jumps) },
      { label: "Stars", value: formatPoints(points.stars) },
    ],
  };
}
