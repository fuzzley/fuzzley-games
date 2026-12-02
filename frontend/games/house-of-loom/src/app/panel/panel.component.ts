import { Component, computed, inject } from "@angular/core";
import { lookWords } from "../../rules/look/look_words";
import { GameService } from "../play/game.service";
import { FeltPatchDirective } from "./felt_patch.directive";

/**
 * Shows the top panel, a felt patch over the stage on a phone and beside it
 * on a wider screen: where the player is, "Dressing room", its name,
 * "Anything goes", and the stage's line, the fuzzball's color and what it
 * wears.
 */
@Component({
  selector: "app-panel",
  imports: [FeltPatchDirective],
  templateUrl: "./panel.component.html",
  styleUrl: "./panel.component.scss",
})
export class PanelComponent {
  private readonly game = inject(GameService);

  /** The stage's line: the fuzzball's color and what it wears. */
  protected readonly line = computed(() => lookWords(this.game.game().look));
}
