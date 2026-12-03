import { ErrorHandler, Injectable, inject, signal } from "@angular/core";
import type { RoomArt } from "../../view/stage/stage_drawing";
import { LOAD_HOUSE_ART } from "../tokens";

/**
 * Loads the house's drawings the first time the house card or a room is
 * wanted, on the stage, on a tile or in a picture, and holds them once
 * they have arrived.
 *
 * Where they can't be loaded, a room shows bare, its tile shows no
 * picture, and a picture of it is made of none, until the house card or a
 * room asks for them again, and the app's error handler is told why.
 */
@Injectable({ providedIn: "root" })
export class HouseArtService {
  private readonly load = inject(LOAD_HOUSE_ART);
  private readonly errors = inject(ErrorHandler);
  private readonly loaded = signal<RoomArt | null>(null);
  /** The load under way or arrived, so a room's ask starts none, or null before the first and after one failed. */
  private loading: Promise<RoomArt | null> | null = null;

  /** The house's drawings, or null until they have arrived. */
  readonly art = this.loaded.asReadonly();

  /** Starts loading the house's drawings, where no load is under way and none has arrived: at the first call, and the first after a load failed. */
  need(): void {
    void this.drawings();
  }

  /** Returns the house's drawings once they have arrived, loading them as `need()` does, or null where they can't be loaded. */
  drawings(): Promise<RoomArt | null> {
    this.loading ??= this.load().then(
      (art) => {
        this.loaded.set(art);
        return art;
      },
      (error: unknown) => {
        this.loading = null;
        this.errors.handleError(error);
        return null;
      },
    );
    return this.loading;
  }
}
