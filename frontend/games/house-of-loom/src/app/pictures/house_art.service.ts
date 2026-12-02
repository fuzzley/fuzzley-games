import { Injectable, inject, signal } from "@angular/core";
import type { RoomPictures } from "../../scene/parts";
import { LOAD_HOUSE_ART } from "../tokens";

/**
 * Loads the house's drawings the first time a room shows, on the stage or
 * on a tile, and holds them once they have arrived. Where they can't be
 * loaded, a room shows bare, and its tile shows no picture.
 */
@Injectable({ providedIn: "root" })
export class HouseArtService {
  private readonly load = inject(LOAD_HOUSE_ART);
  private readonly loaded = signal<RoomPictures | null>(null);
  private asked = false;

  /** The house's drawings, or null until they have arrived. */
  readonly art = this.loaded.asReadonly();

  /** Starts loading the house's drawings, the first time it is called; later calls do nothing. */
  need(): void {
    if (this.asked) return;
    this.asked = true;
    this.load().then(
      (art) => {
        this.loaded.set(art);
      },
      // A room shows bare without them, and the game plays on.
      () => undefined,
    );
  }
}
