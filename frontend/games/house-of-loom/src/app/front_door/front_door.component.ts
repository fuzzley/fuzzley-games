import { Component, computed, inject } from "@angular/core";
import { cssHex } from "@fz/phaser/color";
import type { DyeId } from "../../rules/catalog/dyes";
import type { HouseTap } from "../../rules/game/act_house";
import { GUESTS } from "../../rules/visits/guests";
import { REQUESTS } from "../../rules/visits/requests";
import type { VisitKey } from "../../rules/visits/visit";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import type { CardButton } from "../visit/card_button";
import { VisitsCardComponent } from "../visit/visits_card.component";
import { guestSet, requestSets } from "./front_door_sets";

/** What the front door's buttons do: go to the dressing room, or go back where the player came from. */
type FrontDoorAction = Extract<HouseTap["kind"], "dressingRoom" | "close">;

/** The front door's buttons, as the design's card has them. */
const BUTTONS: readonly CardButton<FrontDoorAction>[] = [
  { action: "dressingRoom", words: "Dressing room", main: false },
  { action: "close", words: "Close", main: true },
];

/** The dye the front door is painted in, which its card is sewn in (C17). */
const DOOR_DYE: DyeId = "teal";

/**
 * Shows the front door's card (`<app-visits-card>`, C13), sewn in the door's
 * teal, while the player is at the front door.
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
  imports: [VisitsCardComponent],
  templateUrl: "./front_door.component.html",
  host: { "[style.--card-stitch]": "stitch()" },
})
export class FrontDoorComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);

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
  protected readonly sets = computed(() => {
    const stars = this.stars();
    return [...requestSets(stars), guestSet(stars)];
  });

  /** The visit in play, by its key, or null for none. */
  protected readonly current = computed(
    () => this.game.game().visit?.visit ?? null,
  );

  /** The running stitch the card is sewn with, in the door's teal, or null while the view's parts load. */
  protected readonly stitch = computed(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    return cssHex(kit.threadOf(palette, palette.dyes[DOOR_DYE]).stitch);
  });

  /** Begins a visit chosen. */
  protected choose(visit: VisitKey): void {
    this.game.play({ kind: "visit", visit });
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
