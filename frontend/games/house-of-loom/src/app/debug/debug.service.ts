import { Injectable, computed, signal } from "@angular/core";
import { type Tuning, createTuning } from "@fz/game-ui/debug_menu";
import {
  ROOM_THING_IDS,
  type RoomThingId,
} from "../../rules/catalog/room_things";
import { WARDROBE_IDS, type WardrobeId } from "../../rules/catalog/wardrobe";
import type { TapRules } from "../../rules/game/act";
import type { FeelTuning } from "../../view/moment/feel";

/** Every tile of the wardrobe, owned, in the catalog's order. */
const EVERY_TILE: ReadonlySet<WardrobeId> = new Set(WARDROBE_IDS);

/** Every room thing, owned, in the catalog's order. */
const EVERY_ROOM_THING: ReadonlySet<RoomThingId> = new Set(ROOM_THING_IDS);

/**
 * Holds what the debug menu sets: the feel's numbers it tunes, and whether
 * everything is owned. It keeps neither, as they change the player's own
 * game only, until the page is reloaded; what the player puts on while
 * everything is owned is kept with the game, as anything put on is.
 *
 * The numbers start at the design's own as the menu is first made, which
 * hands them in from its own chunk, so the main chunk carries none of
 * them; until then the game plays the feel the view's parts bring.
 */
@Injectable({ providedIn: "root" })
export class DebugService {
  private readonly made = signal<Tuning<FeelTuning> | null>(null);
  private readonly everything = signal(false);

  /** Whether everything of the wardrobe and the house is owned, as the menu sets it. */
  readonly ownsEverything = this.everything.asReadonly();

  /** The feel the menu has tuned, or null until the menu is made. */
  private readonly tuned = computed(() => this.made()?.tuning() ?? null);

  /** Returns the tuning the menu sets, made at the feel handed in the first time it is asked for. */
  tuningFrom(feel: FeelTuning): Tuning<FeelTuning> {
    const made = this.made();
    if (made !== null) return made;
    const tuning = createTuning(feel);
    this.made.set(tuning);
    return tuning;
  }

  /** Returns the feel a moment plays at: the menu's, once it is made, or else the one given. */
  feelOr(feel: FeelTuning): FeelTuning {
    return this.tuned() ?? feel;
  }

  /** Owns everything, or only what the player was given, as the menu sets it. */
  ownEverything(on: boolean): void {
    this.everything.set(on);
  }

  /** Returns the wardrobe's tiles a shelf opens: every one where the menu owns everything, or else those given. */
  tilesOwned(owned: ReadonlySet<WardrobeId>): ReadonlySet<WardrobeId> {
    return this.everything() ? EVERY_TILE : owned;
  }

  /** Returns the room things a room's shelf opens: every one where the menu owns everything, or else those given. */
  roomThingsOwned(owned: ReadonlySet<RoomThingId>): ReadonlySet<RoomThingId> {
    return this.everything() ? EVERY_ROOM_THING : owned;
  }

  /** Returns the rules a tap is played by, everything owned where the menu says so. */
  rulesOf(rules: TapRules): TapRules {
    return this.everything()
      ? { ...rules, owned: EVERY_TILE, ownedRoomThings: EVERY_ROOM_THING }
      : rules;
  }
}
