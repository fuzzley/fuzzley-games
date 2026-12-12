import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { AnnouncerService } from "@fz/ui/announcer";
import { type Game, describeGameCount } from "../../model/game";
import { GameCatalog } from "../../service/game_catalog.service";
import {
  EAGER_TILES,
  GameTileComponent,
} from "../game_tile/game_tile.component";

/** Returns a list's tiles, the first of them loading their pictures at once. */
function tilesOf(games: readonly Game[]): { game: Game; eager: boolean }[] {
  return games.map((game, index) => ({ game, eager: index < EAGER_TILES }));
}

/**
 * Shows the home page: one short row for each of the catalog's rows, linking
 * to its full list, or every match of a search in one grid.
 */
@Component({
  selector: "app-home",
  imports: [RouterLink, GameTileComponent],
  templateUrl: "./home.component.html",
  styleUrl: "./home.component.scss",
})
export class HomeComponent {
  private readonly catalog = inject(GameCatalog);
  private readonly announcer = inject(AnnouncerService);

  /** The `?q=` query parameter, written by the header's search box. */
  readonly q = input<string>();

  protected readonly query = computed(() => (this.q() ?? "").trim());
  protected readonly searching = computed(() => this.query() !== "");

  /** The rows that hold a game, each with every game, as narrow screens scroll through them. */
  protected readonly sections = this.catalog.rows
    .map((row) => {
      const tiles = tilesOf(this.catalog.gamesIn(row.id));
      return {
        row,
        headingId: `section-${row.id}`,
        count: describeGameCount(tiles.length),
        total: tiles.length,
        tiles,
      };
    })
    .filter((section) => section.tiles.length > 0);

  /** The games a search finds, in one grid. */
  protected readonly results = computed(() =>
    this.searching() ? tilesOf(this.catalog.search(this.query())) : [],
  );
  protected readonly nothingFound = computed(
    () => this.searching() && this.results().length === 0,
  );

  protected readonly heading = computed(() =>
    this.searching() ? `Results for “${this.query()}”` : "All games",
  );
  /** What a search found, which screen readers announce as it changes. */
  protected readonly status = computed(() => {
    if (!this.searching()) return "";
    const found = this.results().length;
    return found > 0
      ? `${found} of ${this.catalog.games.length} games`
      : "No games match.";
  });

  constructor() {
    effect(() => {
      const status = this.status();
      if (status) this.announcer.say(status);
      else this.announcer.clear();
    });
    // The announcer outlives the page, so leave nothing for the next to say.
    inject(DestroyRef).onDestroy(() => {
      this.announcer.clear();
    });
  }
}
