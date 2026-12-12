import { Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { describeGameCount } from "../../model/game";
import { GameCatalog } from "../../service/game_catalog.service";
import { GameTileComponent, tilesOf } from "../game_tile/game_tile.component";
import { NotFoundComponent } from "../not_found/not_found.component";

/**
 * Lists every game in one of the home page's rows, or every game carrying a
 * tag no row shows, as a plain grid.
 */
@Component({
  selector: "app-category",
  imports: [RouterLink, GameTileComponent, NotFoundComponent],
  templateUrl: "./category.component.html",
  styleUrl: "./category.component.scss",
})
export class CategoryComponent {
  private readonly catalog = inject(GameCatalog);

  /** The `:id` route parameter. */
  readonly id = input.required<string>();

  /** What the page lists, or null for an id that names nothing. */
  protected readonly view = computed(() => {
    const page = this.catalog.findCategory(this.id());
    if (!page) return null;
    return {
      ...page,
      count: describeGameCount(page.games.length),
      tiles: tilesOf(page.games),
    };
  });
}
