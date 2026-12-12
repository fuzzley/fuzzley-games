import { Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FuzzballComponent } from "@fz/ui/fuzzball";
import type { TagChip } from "../../service/game_catalog.service";

/**
 * Lists a game's tags, each a link to the page that lists its kind, a tag a
 * row shows in the row's tint with its fuzzball.
 */
@Component({
  selector: "app-tag-chips",
  imports: [RouterLink, FuzzballComponent],
  templateUrl: "./tag_chips.component.html",
  styleUrl: "./tag_chips.component.scss",
})
export class TagChipsComponent {
  readonly chips = input.required<readonly TagChip[]>();
}
