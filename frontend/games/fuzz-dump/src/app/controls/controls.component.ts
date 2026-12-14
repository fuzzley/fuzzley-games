import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  output,
  untracked,
} from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import { KeepKeysDirective } from "@fz/phaser/canvas";
import { IconComponent, type IconName } from "@fz/ui/icon";
import { SHAKE_COST, meterShare } from "../../rules/game/scoring";
import type { Command } from "../../rules/play/commands";
import { type BoardButton, ButtonReader } from "../../view/input/buttons";
import {
  type ClumpPicture,
  ClumpPicturesService,
} from "../clump_pictures/clump_pictures.service";
import { GameService } from "../play/game.service";
import type { TouchWay } from "../../view/input/touch";
import { SettingsService } from "../settings/settings.service";
import { SHAPE_NAMES } from "../../rules/run/describe";
import { WaitingComponent } from "../waiting/waiting.component";
import { SHARED_HELD_WAYS } from "./held_ways";

/** A touch button, which moves or turns the clump, or drops it. */
type Move = Exclude<BoardButton, "pocket" | "shake">;

/** Every touch button, in the order they stand. */
const MOVES = [
  "left",
  "right",
  "down",
  "turnBack",
  "turn",
  "drop",
] as const satisfies readonly Move[];

/** Describes how a touch button shows. */
interface MoveLook {
  /** Its name, where it shows no word to be named by. */
  readonly name: string | null;
  readonly icon: IconName | null;
  readonly word: string | null;
}

/** How each touch button shows: ← → ↓ as the chevron, turned; ↺ and ↻ Turn as the turning arrow; Drop as its word. */
const MOVE_LOOKS: Readonly<Record<Move, MoveLook>> = {
  left: { name: "Move left", icon: "chevron", word: null },
  right: { name: "Move right", icon: "chevron", word: null },
  down: { name: "Move down", icon: "chevron", word: null },
  turnBack: { name: "Turn back", icon: "restart", word: null },
  turn: { name: null, icon: "restart", word: "Turn" },
  drop: { name: null, icon: null, word: "Drop" },
};

/**
 * The touch buttons each way to play by touch shows, in the order they
 * stand (C10): every one for Buttons, Turn and Drop beside tapping a column,
 * and none beside a swipe, which does all they do.
 */
const MOVES_BY_TOUCH: Readonly<Record<TouchWay, readonly Move[]>> = {
  swipe: [],
  tap: ["turn", "drop"],
  buttons: MOVES,
};

/** Describes a touch button as it shows: which it is, how it looks, and whether it is dim. */
interface MoveShown extends MoveLook {
  readonly button: Move;
  /** Whether it is dim, as a press on it would do nothing now. */
  readonly dimmed: boolean;
}

/** Describes the touch buttons as they show: whether there are any, and which, for which way to play by touch. */
interface MovesShown {
  readonly shown: boolean;
  readonly touch: TouchWay;
  readonly looks: readonly MoveShown[];
}

/** Describes Pocket as it shows: the clump in it, its name, and whether it is dim. */
interface PocketShown {
  /** The picture of the clump in the pocket, or null while it is empty. */
  readonly picture: ClumpPicture | null;
  /** Its name, which says what is in it. */
  readonly name: string;
  /** Whether it is dim, as it can't be used now. */
  readonly dimmed: boolean;
}

/** Describes Shake as it shows: its meter, its tone, its name, and whether it is dim. */
interface ShakeShown {
  /** How full the meter is, from 0 to 1. */
  readonly fill: number;
  /** The house's tone for the button: the warning's, as the meter is full, else the quiet one. */
  readonly tone: "fz-button-warning" | "fz-button-secondary";
  /** Its name, which says how full the meter is, or that a press shakes the pile. */
  readonly name: string;
  /** Whether it is dim, as it can't be used now. */
  readonly dimmed: boolean;
}

/**
 * Shows the controls under the board, or beside it on a short screen on its
 * side (C11): Pocket, with the clump in it, dim until it can be used again;
 * Shake, with its meter of static, dim until the meter is full; the touch
 * buttons the way to play by touch asks for (C10), ← → ↓ holding the clump
 * going while held, and Turn, ↺ and Drop dim while the game counts back
 * into play, as Pocket and Shake are; and Waiting, where the bar has no
 * room for it.
 *
 * They are buttons, for a finger, a mouse, the keyboard and a screen reader
 * alike, each doing what its key on the board does. A press with a finger or
 * a mouse acts as it lands and leaves the focus where it was, then asks for
 * the board to take it (`handBack`), so the keys go on playing; a press from
 * the keyboard, or a screen reader's, keeps the focus on the button. A
 * button keeps its keys (`fzKeepKeys`), so Space presses it rather than
 * dropping the clump.
 */
@Component({
  selector: "app-controls",
  imports: [IconComponent, KeepKeysDirective, WaitingComponent],
  templateUrl: "./controls.component.html",
  styleUrl: "./controls.component.scss",
})
export class ControlsComponent {
  protected readonly game = inject(GameService);
  protected readonly viewport = inject(GameViewportService);
  private readonly pictures = inject(ClumpPicturesService).pictures;
  private readonly settings = inject(SettingsService).settings;
  private readonly reader = new ButtonReader(inject(SHARED_HELD_WAYS));

  /** Emits after a press with a finger or a mouse, for the board to take the focus. */
  readonly handBack = output();

  /**
   * Whether the game is in play, counting back into it too, so it takes a
   * hold: one held through the count holds the clump going as it ends.
   */
  private readonly inPlay = computed(() => this.game.outcome() === "playing");

  /**
   * Whether each button is dim now, as it can't be used, so a press on it
   * does nothing: ← → ↓ until the game is in play, and the others too while
   * it counts back into play, as the clump may not move yet.
   */
  private readonly dimmed = computed<Readonly<Record<BoardButton, boolean>>>(
    () => {
      const unheld = !this.inPlay();
      const still = !this.game.moving();
      return {
        left: unheld,
        right: unheld,
        down: unheld,
        turn: still,
        turnBack: still,
        drop: still,
        pocket: !this.game.canPocket(),
        shake: !this.game.canShake(),
      };
    },
  );

  protected readonly pocket = computed<PocketShown>(() => {
    const shape = this.game.shown().pocket;
    return {
      picture: shape === null ? null : (this.pictures()?.[shape] ?? null),
      name: `Pocket, ${shape === null ? "empty" : SHAPE_NAMES[shape].one}`,
      dimmed: this.dimmed().pocket,
    };
  });

  protected readonly shake = computed<ShakeShown>(() => {
    const { static: held, meterFull } = this.game.shown();
    const dimmed = this.dimmed().shake;
    return {
      fill: meterShare(held),
      tone: meterFull ? "fz-button-warning" : "fz-button-secondary",
      name: dimmed ? `Shake, static ${held} of ${SHAKE_COST}` : "Shake ready",
      dimmed,
    };
  });

  protected readonly moves = computed<MovesShown>(() => {
    const { touch } = this.settings();
    const moves = MOVES_BY_TOUCH[touch];
    const dimmed = this.dimmed();
    return {
      shown: moves.length > 0,
      touch,
      looks: moves.map((button) => ({
        button,
        ...MOVE_LOOKS[button],
        dimmed: dimmed[button],
      })),
    };
  });

  constructor() {
    // A finger's lifting may never come once the game stops, as it does when
    // the page loses the focus, or once the buttons go, so whatever they hold
    // is let go then.
    effect(() => {
      if (this.game.outcome() !== "playing") {
        untracked(() => {
          this.letGo();
        });
      }
    });
    effect(() => {
      const shown = MOVES_BY_TOUCH[this.settings().touch];
      untracked(() => {
        for (const move of MOVES) {
          if (!shown.includes(move)) this.send(this.reader.release(move));
        }
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.letGo();
    });
  }

  /**
   * Presses a button as a finger or a mouse lands on it, keeping the focus
   * off it and handing it to the board.
   */
  protected pressWithPointer(event: PointerEvent, button: BoardButton): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.handBack.emit();
    if (this.dimmed()[button]) return;
    this.send(this.reader.press(button));
  }

  /** Lets go of a button as the finger or the mouse on it lifts or slides off. */
  protected releaseWithPointer(button: BoardButton): void {
    this.send(this.reader.release(button));
  }

  /**
   * Presses a button from the keyboard or a screen reader, which report no
   * clicks, and lets go of it at once, as a press of ← → ↓ from the keys
   * moves the clump once; a finger or a mouse pressed it already, as it
   * landed.
   */
  protected pressFromKeys(event: MouseEvent, button: BoardButton): void {
    if (event.detail !== 0 || this.dimmed()[button]) return;
    this.send([...this.reader.press(button), ...this.reader.release(button)]);
  }

  /** Lets go of every button held. */
  private letGo(): void {
    this.send(this.reader.letGo());
  }

  /** Hands the game what the buttons ask. */
  private send(commands: readonly Command[]): void {
    for (const command of commands) this.game.command(command);
  }
}
