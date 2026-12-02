import { Injectable, inject, signal } from "@angular/core";
import { LOAD_VIEW_KIT } from "../tokens";
import type { ViewKit } from "./view_kit";

/**
 * Loads the view's parts the shell plays the game with, a chunk of their
 * own, as the game starts, and holds them once they have arrived. Where
 * they can't be loaded, the stage can't be drawn, which its canvas says;
 * the game plays on without moments.
 */
@Injectable({ providedIn: "root" })
export class ViewKitService {
  private readonly loaded = signal<ViewKit | null>(null);

  /** The view's parts, or null until they have arrived. */
  readonly kit = this.loaded.asReadonly();

  /** Settles with the view's parts once they have arrived, or fails where they can't be loaded. */
  readonly arrived: Promise<ViewKit> = inject(LOAD_VIEW_KIT)();

  constructor() {
    this.arrived.then(
      (kit) => {
        this.loaded.set(kit);
      },
      // The stage's canvas, which waits on them too, says they failed.
      () => undefined,
    );
  }
}
