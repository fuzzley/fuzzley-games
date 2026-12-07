import {
  Component,
  type Signal,
  computed,
  inject,
  input,
  output,
} from "@angular/core";
import { formatPoints } from "@fz/core/format";
import { helpEntries } from "@fz/game-ui/help_catalog";
import { GameViewportService } from "@fz/game-ui/viewport";
import { KeepKeysDirective } from "@fz/phaser/canvas";
import { brickKind } from "../../rules/catalog/bricks";
import { endTitle } from "../../rules/run/describe";
import type { Pictures } from "../../view/art/art";
import { GameService } from "../play/game.service";
import { StarsComponent } from "../stars/stars.component";

/** Names a card of the board's own laid over the field, or none. */
export type BoardCard = "ready" | "paused" | "cleared" | "ended" | null;

/**
 * Shows the board's overlay card over the field: how to launch and what the
 * level's stars and new brick kinds are while waiting to serve, Paused with
 * Resume, the Cleared card with stars and score breakdown, or the card over
 * an ended run once its result dialog has been put away.
 *
 * Buttons carry `fzKeepKeys` so Phaser's keyboard listener on the board does
 * not steal their key presses.
 */
@Component({
  selector: "app-board-card",
  imports: [KeepKeysDirective, StarsComponent],
  templateUrl: "./board_card.component.html",
  styleUrl: "./board_card.component.scss",
})
export class BoardCardComponent {
  protected readonly game = inject(GameService);
  private readonly viewport = inject(GameViewportService);

  /** Which card to show over the field, or null for none. */
  readonly card = input.required<BoardCard>();

  /**
   * Signal of the scene's baked pictures; kept lazy so the scene encodes
   * nothing unless the Ready card names a kind of brick new in the level.
   */
  readonly pictures = input.required<Signal<Pictures | null>>();

  /** Whether the field is too short for the Cleared card at its full size. */
  readonly shortField = input(false);

  /** Emitted when the player clicks Resume on the Paused card. */
  readonly resumeRun = output();

  /** Emitted when the player clicks Next level on the Cleared card. */
  readonly nextLevel = output();

  /** Emitted when the player clicks New game on the ended-run card. */
  readonly newGame = output();

  /** What the Ready card calls the level: its number and its name. */
  protected readonly levelTitle = computed(() => {
    const { number, data } = this.game.level();
    return `Level ${String(number)}: ${data.name}`;
  });

  /**
   * Whether the level opens, before its first serve, as the Ready card names
   * its stars and the kinds of brick new in it; not at a serve after a lost
   * ball, where the card would only stand taller over the field.
   */
  protected readonly opening = computed(() => this.game.outcome() === "ready");

  /**
   * The kinds of brick new in the level, the first by number to hold them,
   * which the Ready card names as the level opens, before its first serve,
   * each with its line and its picture once the scene has drawn it; it
   * reads the pictures only where a kind is new.
   */
  protected readonly newKinds = computed(() => {
    if (!this.opening()) return [];
    const ids = this.game
      .kindsHere()
      .filter(({ isNew }) => isNew)
      .map(({ id }) => id);
    return ids.length === 0
      ? []
      : helpEntries(ids, brickKind, this.pictures()()?.bricks);
  });

  /**
   * What the Ready card says launches the ball, then aims it, a line each: a
   * tap and a drag up on a touch screen, else Space or a click, and a hold.
   */
  protected readonly launchWords = computed(() =>
    this.viewport.isTouchScreen()
      ? ["Tap to launch.", "Drag up to aim."]
      : ["Press Space or click to launch.", "Hold to aim."],
  );

  /**
   * Whether the Ready card steps aside as the player aims, faded out of the
   * guide's way and hidden from a screen reader, which hears the aim
   * instead: "true", or null while it shows.
   */
  protected readonly readyAside = computed(() =>
    this.game.aiming() ? "true" : null,
  );

  /** The run's score, as the cards write it. */
  protected readonly score = computed(() => formatPoints(this.game.score()));

  /** What the Cleared card calls the level. */
  protected readonly clearedTitle = computed(
    () => `Level ${String(this.game.level().number)} cleared!`,
  );

  /** How the level just cleared added up, a line for each part, for its card. */
  protected readonly tallyLines = computed(() => {
    const tally = this.game.tally();
    if (!tally) return [];
    return [
      { label: "Bricks", points: formatPoints(tally.bricks) },
      { label: "Streaks", points: formatPoints(tally.streaks) },
      ...(tally.dares > 0
        ? [{ label: "Double score", points: formatPoints(tally.dares) }]
        : []),
      { label: "Bonus", points: formatPoints(tally.bonus) },
    ];
  });

  /** What the card over an ended run calls it. */
  protected readonly endCardTitle = computed(() => endTitle(this.game.run()));
}
