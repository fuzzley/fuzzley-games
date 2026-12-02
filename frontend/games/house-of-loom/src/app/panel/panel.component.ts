import { Component, computed, inject, output } from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import { placeShown } from "../../rules/game/places";
import { GameService } from "../play/game.service";
import { roomPanel } from "../room/room_panel";
import { FeltPatchDirective } from "./felt_patch.directive";
import { type PanelWords, dressingPanel } from "./panel_words";

/**
 * Shows the top panel, a felt patch over the stage on a phone and beside it
 * on a wider screen: where the player is, "Dressing room", its name,
 * "Anything goes", and the stage's line, the fuzzball's color and what it
 * wears; or in a room, "The house", the room's name and its line, and
 * Dress up, which dresses the fuzzball standing in it.
 */
@Component({
  selector: "app-panel",
  imports: [FeltPatchDirective, IconComponent],
  templateUrl: "./panel.component.html",
  styleUrl: "./panel.component.scss",
})
export class PanelComponent {
  private readonly game = inject(GameService);

  /** Emits as Dress up leaves the page with the focus, for the page to hand it on in the room. */
  readonly focusLeft = output();

  /** What the panel says: where the player is, its name and the stage's line, and whether it offers Dress up. */
  protected readonly words = computed<PanelWords>(() => {
    const { place, look } = this.game.game();
    const shown = placeShown(place);
    return shown.kind === "room" ? roomPanel(shown.room) : dressingPanel(look);
  });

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
