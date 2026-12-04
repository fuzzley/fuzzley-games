import { Component, computed, inject, input, output } from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import { placeShown } from "../../rules/game/places";
import { GameService } from "../play/game.service";
import { roomPanel } from "../room/room_panel";
import { type VisitPanel, visitPanel } from "../visit/visit_panel";
import { WishChipsComponent } from "../wishes/wish_chips.component";
import { FeltPatchDirective } from "./felt_patch.directive";
import { type PanelWords, dressingPanel } from "./panel_words";

/**
 * Shows the top panel, a felt patch over the stage on a phone and beside it
 * on a wider screen: where the player is, "Dressing room", its name,
 * "Anything goes", the stage's line, the fuzzball's color and what it
 * wears, and Looks, which the page opens; or in a room, "The house", the
 * room's name and its line, and Dress up, which dresses the fuzzball
 * standing in it; and in either, Picture, which takes a picture of the
 * stage.
 *
 * Where the visit in play is played, it says the visit instead: "Request
 * 2" or "Guest 1" over its name, what it says beside the stage, its wishes
 * as chips (`<app-wish-chips>`), each ticked the moment the look, or a
 * guest's room, grants it and unticked the moment it is broken, what it
 * keeps, and Done, which D presses too.
 */
@Component({
  selector: "app-panel",
  imports: [FeltPatchDirective, IconComponent, WishChipsComponent],
  templateUrl: "./panel.component.html",
  styleUrl: "./panel.component.scss",
})
export class PanelComponent {
  private readonly game = inject(GameService);

  /** Emits as Dress up leaves the page with the focus, for the page to hand it on in the room. */
  readonly focusLeft = output();

  /** Whether Looks is loading after a press, which shows its button busy. */
  readonly looksLoading = input(false);

  /** Emits as Looks is pressed, for the page to open it. */
  readonly openLooks = output();

  /** Emits as Picture is pressed, for the page to drop Looks' opening, so Looks never opens with Your picture. */
  readonly picturePressed = output();

  /** What the panel says: where the player is, its name and the stage's line, and whether it offers Dress up. */
  protected readonly words = computed<PanelWords>(() => {
    const { place, look } = this.game.game();
    const shown = placeShown(place);
    return shown.kind === "room" ? roomPanel(shown.room) : dressingPanel(look);
  });

  /** What the panel says of the visit in play where it is played, or null where it says the place. */
  protected readonly visit = computed<VisitPanel | null>(() =>
    visitPanel(this.game.game()),
  );

  /** Asks the page to open Looks, with the button's sound. */
  protected looks(): void {
    this.game.soundPress("button");
    this.openLooks.emit();
  }

  /** Takes a picture of the stage at rest, and tells the page Picture was pressed. */
  protected takePicture(): void {
    this.game.play({ kind: "picture" });
    this.picturePressed.emit();
  }

  /** Says the visit is done, to be judged. */
  protected done(): void {
    this.game.play({ kind: "done" });
  }

  /**
   * Dresses the fuzzball standing in the room, which goes to the dressing
   * room and takes Dress up from the page; where it had the focus, the
   * page is told, so a player at the keys keeps their place in the room.
   */
  protected dressUp(button: HTMLElement): void {
    const focused = button === button.ownerDocument.activeElement;
    this.game.play({ kind: "dressUp" });
    if (focused) this.focusLeft.emit();
  }
}
