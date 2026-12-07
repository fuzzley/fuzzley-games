import { Component, computed, inject } from "@angular/core";
import { cssHex } from "@fz/phaser/color";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent, type IconName } from "@fz/ui/icon";
import type { DyeId } from "../../rules/catalog/dyes";
import type { HouseTap } from "../../rules/game/act_house";
import { MOST_STARS } from "../../rules/judge/judged";
import { GUESTS } from "../../rules/visits/guests";
import { REQUESTS } from "../../rules/visits/requests";
import type { VisitKey } from "../../rules/visits/visit";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { type VisitTile, guestSet, requestSets } from "./front_door_sets";

/** What the front door's buttons do: go to the dressing room, or go back where the player came from. */
type FrontDoorAction = Extract<HouseTap["kind"], "dressingRoom" | "close">;

/** Describes a button at the foot of the front door's card. */
interface DoorButton {
  readonly action: FrontDoorAction;
  readonly words: string;
  readonly main: boolean;
}

/** The front door's buttons, as the design's card has them. */
const BUTTONS: readonly DoorButton[] = [
  { action: "dressingRoom", words: "Dressing room", main: false },
  { action: "close", words: "Close", main: true },
];

/** The dye the front door is painted in, which its card is sewn in (C17). */
const DOOR_DYE: DyeId = "teal";

/** Describes a star's mark on a visit's tile: filled where the visit has given it, outlined where not. */
interface StarMark {
  readonly given: boolean;
  readonly icon: IconName;
}

/** Describes a visit's tile as the card shows it: its states, what is read of it, and, while open, its number and its stars' marks. */
interface ShownTile {
  readonly id: VisitKey;
  readonly open: boolean;
  readonly current: "true" | null;
  readonly locked: "true" | null;
  readonly number: number;
  /** A mark for each of the 3 stars, filled for each given. */
  readonly marks: readonly StarMark[];
  /** What names it, in one phrase: its word and number, then its stars while open, or "locked" while not, such as "Request 12, 2 of 3 stars". */
  readonly label: string;
}

/** Describes a set as the card lays it out: a section its heading names. */
interface ShownSet {
  readonly name: string;
  readonly note: string;
  /** The id of its heading, which names its section. */
  readonly headingId: string;
  readonly tiles: readonly ShownTile[];
}

/**
 * Shows the front door's card (C13), sewn in the door's teal, while the
 * player is at the front door.
 *
 * The card is "At the front door" under "36 requests and 6 guests", each
 * set of requests a row, numbered 1 to 36 through the sets, then the house
 * guests' row, numbered 1 to 6; each visit's tile its stars, locked until
 * the one before it in its list has a star, the visit in play marked; and
 * its buttons, Dressing room and Close.
 *
 * An open visit chosen begins it, a request in the dressing room and a
 * guest in the guest room, stripped for it; Dressing room goes to the
 * dressing room, ending any visit in play; Close, Esc and a click beside
 * the card go back where the player came from.
 */
@Component({
  selector: "app-front-door",
  imports: [DialogComponent, IconComponent],
  templateUrl: "./front_door.component.html",
  styleUrl: "./front_door.component.scss",
  host: { "[style.--card-stitch]": "stitch()" },
})
export class FrontDoorComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);

  protected readonly lineId = "front-door-line";

  /** The line over the card's heading, counting the visits at the door. */
  protected readonly line = `${String(REQUESTS.length)} requests and ${String(GUESTS.length)} guests`;

  /** The card's buttons, Close its main one. */
  protected readonly buttons = BUTTONS;

  /** Whether the player is at the front door. */
  protected readonly open = computed(
    () => this.game.game().place.kind === "frontDoor",
  );

  /** The stars each visit has given, which change only as a visit gives one. */
  private readonly stars = computed(() => this.game.game().progress.stars);

  /** Each set of requests, then the house guests, as the card lists them. */
  private readonly sets = computed(() => {
    const stars = this.stars();
    return [...requestSets(stars), guestSet(stars)];
  });

  /** The visit in play, by its key, or null for none. */
  private readonly current = computed(
    () => this.game.game().visit?.visit ?? null,
  );

  /** How many columns each set's tiles stand in: as many as the longest set has. */
  protected readonly columns = computed(() =>
    Math.max(1, ...this.sets().map((set) => set.visits.length)),
  );

  /** Each set as the card lays it out, with every tile's marks and accessible label. */
  protected readonly shownSets = computed<readonly ShownSet[]>(() => {
    const current = this.current();
    return this.sets().map((set, at) => ({
      name: set.name,
      note: set.note,
      headingId: `front-door-set-${String(at)}`,
      tiles: set.visits.map((visit) =>
        shownTile(visit, set.visitWord, current),
      ),
    }));
  });

  /** The running stitch the card is sewn with, in the door's teal, or null while the view's parts load. */
  protected readonly stitch = computed(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    return cssHex(kit.threadOf(palette, palette.dyes[DOOR_DYE]).stitch);
  });

  /** Begins an open visit chosen; a locked one does nothing. */
  protected choose(tile: ShownTile): void {
    if (tile.open) this.game.play({ kind: "visit", visit: tile.id });
  }

  /** Plays a button's tap. */
  protected press(action: FrontDoorAction): void {
    this.game.play({ kind: action });
  }

  /** Goes back where the player came from, as Esc or a click beside the card asks. */
  protected close(): void {
    this.game.play({ kind: "close" });
  }
}

/** Returns a visit's tile as the card shows it, read by its set's word for a visit. */
function shownTile(
  { id, number, stars, open }: VisitTile,
  visitWord: string,
  current: VisitKey | null,
): ShownTile {
  return {
    id,
    open,
    current: id === current ? "true" : null,
    locked: open ? null : "true",
    number,
    marks: Array.from({ length: MOST_STARS }, (_, at) => ({
      given: at < stars,
      icon: at < stars ? "star" : "star-outline",
    })),
    label: `${visitWord} ${String(number)}, ${
      open ? `${String(stars)} of ${String(MOST_STARS)} stars` : "locked"
    }`,
  };
}
