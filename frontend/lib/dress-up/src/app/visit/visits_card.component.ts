import { Component, computed, input, output } from "@angular/core";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent, type IconName } from "@fz/ui/icon";
import type { Stars } from "../../rules/wishes";
import type { CardButton } from "./card_button";

/** Describes a visit as the visits card offers it: its id, its number, its stars, and whether it may be chosen. */
export interface VisitTile<V extends string> {
  readonly id: V;
  /** Its number as the game numbers its visits, such as 10, on from the set before it, or 1 again. */
  readonly number: number;
  /** The most stars it has given. */
  readonly stars: Stars;
  /** Whether it may be chosen, as the game works it out, such as with `@fz/core/levels`' `isOpen()`. */
  readonly open: boolean;
}

/** Describes a set of visits as the visits card lists it: its name, the note after it, the word for one of its visits, and its visits, in order. */
export interface VisitSet<V extends string> {
  readonly name: string;
  /** What is said after its name, such as "23 of 27 stars". */
  readonly note: string;
  /** The game's word for one of its visits, such as "Request", which a tile is read by before its number. */
  readonly visitWord: string;
  readonly visits: readonly VisitTile<V>[];
}

/** Describes a star's mark on a visit's tile: filled where the visit has given it, outlined where not. */
interface StarMark {
  readonly given: boolean;
  readonly icon: IconName;
}

/** Describes a visit's tile as the card shows it: its states, what is read of it, and, while open, its number and its stars' marks. */
interface ShownTile<V extends string> {
  readonly id: V;
  readonly open: boolean;
  readonly current: "true" | null;
  readonly locked: "true" | null;
  readonly number: number;
  /** A mark for each of the 3 stars, filled for each given. */
  readonly marks: readonly StarMark[];
  /** What a screen reader hears before what it shows, such as "Request", the number being shown while it is open. */
  readonly before: string;
  /** What a screen reader hears after what it shows: its stars while open, its number and "locked" while not. */
  readonly after: string;
}

/** Describes a set as the card lays it out: a section its heading names. */
interface ShownSet<V extends string> {
  readonly name: string;
  readonly note: string;
  /** The id of its heading, which names its section. */
  readonly headingId: string;
  readonly tiles: readonly ShownTile<V>[];
}

/** The most stars a visit gives, one for each of its wishes. */
const MOST_STARS = 3;

/** Tells one card's ids apart from another's on the same page. */
let nextCard = 0;

/**
 * Shows the card a game's visits are chosen from: the line over its
 * heading, then each set under its name, the note after it, its visits as
 * a row of tiles, each its number and stars, a lock while not open, and
 * the game's buttons.
 *
 * A tile shows its visit's number as the game hands it in, so a set may
 * number on from the one before it or from 1 again, and is read by its
 * set's word for a visit, "Request 12, 2 of 3 stars" or "Guest 3, locked".
 *
 * Choosing an open visit hands its id on through `chosen`, for the game to
 * start it and close the card; a locked one hands on nothing. A button
 * pressed hands its action on through `pressed`; Esc, or a click beside
 * the card, emits `closed`.
 */
@Component({
  selector: "fz-visits-card",
  imports: [DialogComponent, IconComponent],
  templateUrl: "./visits_card.component.html",
  styleUrl: "./visits_card.component.scss",
})
export class VisitsCardComponent<V extends string, A extends string> {
  /** Whether the card is showing. */
  readonly open = input.required<boolean>();

  /** The card's heading, which names it, such as "At the front door". */
  readonly heading = input.required<string>();

  /** The line over the heading, such as "36 requests and 6 guests". */
  readonly line = input.required<string>();

  /** The sets of visits, in the order they stand. */
  readonly sets = input.required<readonly VisitSet<V>[]>();

  /** The id of the visit in play, or null for none. */
  readonly current = input<V | null>(null);

  /** The card's buttons, in the order they stand. */
  readonly buttons = input.required<readonly CardButton<A>[]>();

  /** Emits the id of an open visit as it is chosen. */
  readonly chosen = output<V>();

  /** Emits the action of the button pressed. */
  readonly pressed = output<A>();

  /** Emitted as Esc is pressed, or the page beside the card is clicked. */
  readonly closed = output();

  private readonly cardId = `fz-visits-card-${String(nextCard++)}`;

  protected readonly lineId = `${this.cardId}-line`;

  /** How many columns each set's tiles stand in: as many as the longest set has. */
  protected readonly columns = computed(() =>
    Math.max(1, ...this.sets().map((set) => set.visits.length)),
  );

  protected readonly shownSets = computed<readonly ShownSet<V>[]>(() => {
    const current = this.current();
    return this.sets().map((set, at) => ({
      name: set.name,
      note: set.note,
      headingId: `${this.cardId}-set-${String(at)}`,
      tiles: set.visits.map((visit) =>
        shownTile(visit, set.visitWord, current),
      ),
    }));
  });

  /** Hands an open visit's id on; a locked one does nothing. */
  protected choose(tile: ShownTile<V>): void {
    if (tile.open) this.chosen.emit(tile.id);
  }
}

/** Returns a visit's tile as the card shows it, read by its set's word for a visit. */
function shownTile<V extends string>(
  { id, number, stars, open }: VisitTile<V>,
  visitWord: string,
  current: V | null,
): ShownTile<V> {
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
    before: open ? visitWord : "",
    after: open
      ? `, ${String(stars)} of ${String(MOST_STARS)} stars`
      : `${visitWord} ${String(number)}, locked`,
  };
}
