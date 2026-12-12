import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@fz/ui/icon";
import {
  describeLength,
  describePlayers,
  playUrl,
  screenshotUrl,
} from "../../model/game";
import { GameCatalog } from "../../service/game_catalog.service";
import { GameThumbComponent } from "../game_thumb/game_thumb.component";
import { NotFoundComponent } from "../not_found/not_found.component";
import { TagChipsComponent } from "../tag_chips/tag_chips.component";

/**
 * Shows a single game's page, which opens the game itself full-page, or says it
 * is still to come.
 *
 * A screenshot that fails to load, as a game in development's may while its
 * build ships none yet, leaves the stage's own surface and its Play button
 * showing rather than a broken image.
 */
@Component({
  selector: "app-game-page",
  imports: [
    RouterLink,
    GameThumbComponent,
    IconComponent,
    NotFoundComponent,
    TagChipsComponent,
  ],
  templateUrl: "./game_page.component.html",
  styleUrl: "./game_page.component.scss",
})
export class GamePageComponent {
  private readonly catalog = inject(GameCatalog);

  /** The `:slug` route parameter. */
  readonly slug = input.required<string>();

  /** Everything the page shows of its game, or null for an unknown slug. */
  protected readonly view = computed(() => {
    const game = this.catalog.findGame(this.slug());
    if (!game) return null;
    return {
      game,
      chips: this.catalog.chipsOf(game),
      meta: `${describePlayers(game.players)}, about ${describeLength(game.minutes)} a game`,
      // Where the game is played, and its screenshot; null for one to come.
      play: game.play
        ? {
            href: playUrl(game.play),
            preview: screenshotUrl(game.play, "preview"),
          }
        : null,
      // A game not played with cards shows no felt, where its screenshot
      // doesn't cover the stage.
      plain: !game.tags.includes("cards"),
    };
  });

  /** Whether the game's screenshot failed to load, until another game's page shows. */
  protected readonly previewFailed = linkedSignal({
    source: () => this.view()?.play?.preview,
    computation: () => false,
  });
}
