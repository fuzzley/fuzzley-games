import { Component, computed, input, output } from "@angular/core";
import { formatPoints } from "@fz/core/format";
import {
  type HelpCatalog,
  HelpCatalogComponent,
} from "@fz/game-ui/help_catalog";
import { HelpDialogComponent } from "@fz/game-ui/help_dialog";
import { PINNED_TUNING } from "../../rules/tuning";
import type { Pictures } from "../../view/art/pictures";
import type { TouchWay } from "../../view/input/touch";
import { sleepyheadEntries, sparksFor } from "./sleepyheads";

/** What slides you by touch, by the way the player chose in the settings. */
const SLIDE_BY_TOUCH: Readonly<Record<TouchWay, string>> = {
  drag: "Drag",
  tap: "Tap where to go",
  buttons: "Hold an arrow",
};

/** Describes a row of the score's table: what scores, and how much. */
interface ScoreRow {
  readonly what: string;
  readonly points: string;
}

const { bandPoints, bands, tumblerPoints, napperPoints, wavePoints, lastFew } =
  PINNED_TUNING;

/** Every row of the score's table, each number the rules' own. */
const SCORES: readonly ScoreRow[] = [
  {
    what: "A sleepyhead",
    points: `${formatPoints(bandPoints)} to ${formatPoints(bandPoints * bands)}`,
  },
  { what: "A Deep sleeper", points: "Double" },
  { what: "With a jolt", points: "Double" },
  { what: "In the air", points: formatPoints(tumblerPoints) },
  {
    what: "On your rug",
    points: `Always ${formatPoints(napperPoints)}`,
  },
  {
    what: "A cleared wave",
    points: `${formatPoints(wavePoints)} for each wave so far`,
  },
];

/**
 * Shows How to play: the goal, what you do and how the game ends; the
 * controls, by keys and by the way to slide by touch chosen in the settings;
 * the kinds of sleepyhead, each with its picture once the scene has drawn
 * it; then Static, Yawns, The last 3 and Score.
 */
@Component({
  selector: "app-help",
  imports: [HelpCatalogComponent, HelpDialogComponent],
  templateUrl: "./help.component.html",
  styleUrl: "./help.component.scss",
})
export class HelpComponent {
  /** Whether the dialog is showing. */
  readonly open = input.required<boolean>();

  /** The way the player slides by touch. */
  readonly way = input.required<TouchWay>();

  /** The pictures of the fuzzballs, or null before the scene has drawn them. */
  readonly pictures = input<Pictures | null>(null);

  /** Emitted when the dialog asks to close. */
  readonly closed = output();

  protected readonly scores = SCORES;

  /** How many sparks wake a Deep sleeper. */
  protected readonly deepSparks = sparksFor("deep");

  /** How many sleepyheads a flock has left when they roll out one after another. */
  protected readonly lastFew = lastFew;

  /** What waking a sleepyhead in the air scores. */
  protected readonly inTheAir = formatPoints(tumblerPoints);

  protected readonly slide = computed(() => SLIDE_BY_TOUCH[this.way()]);

  protected readonly sleepyheads = computed<HelpCatalog>(() => ({
    id: "sleepyheads",
    heading: "Sleepyheads",
    intro: null,
    entries: sleepyheadEntries(this.pictures()),
  }));
}
