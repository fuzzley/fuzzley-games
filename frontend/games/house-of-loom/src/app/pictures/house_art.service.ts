import { ErrorHandler, Injectable, inject, signal } from "@angular/core";
import type { RoomArt } from "../../view/stage/stage_drawing";
import { LOAD_HOUSE_ART } from "../tokens";

/**
 * Loads the house's drawings the first time the house card or a room is
 * wanted, on the stage or on a tile, and holds them once they have
 * arrived.
 *
 * Where they can't be loaded, a room shows bare, and its tile shows no
 * picture, until the house card or a room asks for them again, and the
 * app's error handler is told why.
 */
@Injectable({ providedIn: "root" })
export class HouseArtService {
  private readonly load = inject(LOAD_HOUSE_ART);
  private readonly errors = inject(ErrorHandler);
  private readonly loaded = signal<RoomArt | null>(null);
  /** Whether a load is under way or has arrived, so a room's ask starts none. */
  private asked = false;

  /** The house's drawings, or null until they have arrived. */
  readonly art = this.loaded.asReadonly();

  /** Starts loading the house's drawings, where no load is under way and none has arrived: at the first call, and the first after a load failed. */
  need(): void {
    if (this.asked) return;
    this.asked = true;
    this.load().then(
      (art) => {
        this.loaded.set(art);
      },
      (error: unknown) => {
        this.asked = false;
        this.errors.handleError(error);
      },
    );
  }
}
