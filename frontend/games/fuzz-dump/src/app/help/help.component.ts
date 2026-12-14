import { Component, computed, inject, input, output } from "@angular/core";
import { count, formatPoints } from "@fz/core/format";
import { HelpDialogComponent } from "@fz/game-ui/help_dialog";
import { GameViewportService } from "@fz/game-ui/viewport";
import { ROWS_PER_LEVEL } from "../../rules/game/levels";
import {
  DROP_POINTS,
  ROW_POINTS,
  SHAKE_ROW_POINTS,
} from "../../rules/game/scoring";
import { TOUCH_WAYS, type TouchWay } from "../../view/input/touch";
import { SettingsService } from "../settings/settings.service";
import { TOUCH_NAMES } from "../settings/touch_names";

/** The things the player does, each a row of the controls table, in its order. */
const CONTROL_IDS = [
  "move",
  "turn",
  "turnBack",
  "down",
  "drop",
  "pocket",
  "shake",
  "pause",
] as const satisfies readonly string[];

/** Names a thing the player does, a row of the controls table. */
type Control = (typeof CONTROL_IDS)[number];

/** Describes a row of the controls table: what the player does, by the keys and by each way to play by touch. */
interface ControlRow {
  readonly name: string;
  /** The keys that do it, each a choice of keys pressed apart, such as ← and →, the choices said with "or" between them. */
  readonly keys: readonly (readonly string[])[];
  /** What each way to play by touch does it with, or nothing where it has no way to. */
  readonly touch: Readonly<Record<TouchWay, string>>;
}

/** Every row of the controls table, as the keys and the fingers are read (C10). */
const CONTROLS: Readonly<Record<Control, ControlRow>> = {
  move: {
    name: "Move",
    keys: [["←", "→"]],
    touch: { swipe: "Drag sideways", tap: "Tap a column", buttons: "← →" },
  },
  turn: {
    name: "Turn",
    keys: [["↑"], ["X"]],
    touch: { swipe: "Tap", tap: "Turn", buttons: "Turn" },
  },
  turnBack: {
    name: "Turn back",
    keys: [["Z"], ["Ctrl"]],
    touch: { swipe: "Tap 3 times", tap: "Turn 3 times", buttons: "↺" },
  },
  down: {
    name: "Move down",
    keys: [["↓"]],
    touch: { swipe: "Drag down", tap: "", buttons: "↓" },
  },
  drop: {
    name: "Drop",
    keys: [["Space"]],
    touch: {
      swipe: "Flick down",
      tap: "Tap a column the clump is in, or Drop",
      buttons: "Drop",
    },
  },
  pocket: {
    name: "Pocket",
    keys: [["C"], ["Shift"]],
    touch: { swipe: "Swipe up, or Pocket", tap: "Pocket", buttons: "Pocket" },
  },
  shake: {
    name: "Shake",
    keys: [["S"]],
    touch: { swipe: "Shake", tap: "Shake", buttons: "Shake" },
  },
  pause: {
    name: "Pause",
    keys: [["P"], ["Esc"]],
    touch: { swipe: "Pause", tap: "Pause", buttons: "Pause" },
  },
};

/** Describes a row of the controls table as it shows: its touch cells those of the columns shown. */
interface ControlShown extends Omit<ControlRow, "touch"> {
  readonly id: Control;
  readonly touch: readonly string[];
}

/** Describes the controls table as it shows: a column for the keys, then one for each way to play by touch shown. */
interface ControlsShown {
  readonly ways: readonly { readonly id: TouchWay; readonly name: string }[];
  readonly rows: readonly ControlShown[];
}

/** Describes a row of the score's table: how many rows clear at once, and their points before the level multiplies them. */
interface ScoreRow {
  readonly rows: number;
  readonly points: string;
}

/**
 * Shows How to play (`<fz-help-dialog>`): the design's three paragraphs,
 * which are the whole game, then the controls, then Pocket, Score and
 * Chains.
 *
 * The controls table has a column for the keys and one for each way to
 * play by touch, but on a compact screen, where it has room for one, the
 * way chosen in Settings. Swipe drops the clump by a flick only where Flick
 * to drop is on.
 */
@Component({
  selector: "app-help",
  imports: [HelpDialogComponent],
  templateUrl: "./help.component.html",
  styleUrl: "./help.component.scss",
})
export class HelpComponent {
  private readonly viewport = inject(GameViewportService);
  private readonly settings = inject(SettingsService).settings;

  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the dialog asks to close. */
  readonly closed = output();

  /** The score's table, a row for each count of rows that clear at once. */
  protected readonly scores: readonly ScoreRow[] = ROW_POINTS.map(
    (points, index) => ({ rows: index + 1, points: formatPoints(points) }),
  );

  /** What a drop scores for each row the clump falls. */
  protected readonly dropPoints = count(DROP_POINTS, "point", "points");

  /** What each row a shake clears scores, times the level. */
  protected readonly shakeRowPoints = SHAKE_ROW_POINTS;

  /** How many rows take the game up a level. */
  protected readonly rowsPerLevel = ROWS_PER_LEVEL;

  protected readonly controls = computed<ControlsShown>(() => {
    const { touch, flickToDrop } = this.settings();
    const ways = this.viewport.isCompact() ? [touch] : TOUCH_WAYS;
    return {
      ways: ways.map((id) => ({ id, name: TOUCH_NAMES[id] })),
      rows: CONTROL_IDS.map((id) => {
        const { touch: cells, ...row } = CONTROLS[id];
        return {
          ...row,
          id,
          touch: ways.map((way) =>
            id === "drop" && way === "swipe" && !flickToDrop ? "" : cells[way],
          ),
        };
      }),
    };
  });
}
