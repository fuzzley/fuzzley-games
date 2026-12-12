import { Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { describeGameCount } from "../../model/game";
import { GameCatalog } from "../../service/game_catalog.service";
import { GameTileComponent, tilesOf } from "../game_tile/game_tile.component";
import { NotFoundComponent } from "../not_found/not_found.component";
import { RowMascotComponent } from "../row_mascot/row_mascot.component";

/**
 * Lists every game in one of the home page's rows, under a band in its hue
 * with its fuzzball, or every game carrying a tag no row shows, under a
 * plain band. A row that groups its games lists them under a heading for
 * each group, with links that jump to each.
 */
@Component({
  selector: "app-category",
  imports: [
    RouterLink,
    GameTileComponent,
    NotFoundComponent,
    RowMascotComponent,
  ],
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
    let above = 0;
    const groups = page.groups.map((group) => {
      const tiles = tilesOf(group.games, above);
      above += tiles.length;
      return {
        tag: group.tag,
        count: describeGameCount(group.games.length),
        tiles,
      };
    });
    return {
      ...page,
      link: ["/category", this.id()],
      hue: page.row?.hue ?? null,
      count: describeGameCount(page.games.length),
      tiles: tilesOf(page.games),
      grouped: groups.length > 0,
      groups,
    };
  });
}
