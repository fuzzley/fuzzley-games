import { Component, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@fz/ui/icon";
import {
  describeLength,
  describePlayers,
  type Game,
  playUrl,
} from "../../model/game";
import { GameThumbComponent } from "../game_thumb/game_thumb.component";

/**
 * How many tiles at the top of a list load their pictures at once: about a
 * row, which is in view as the page opens.
 */
const EAGER_TILES = 6;

/** Describes a game's tile in a list, and whether its picture loads at once. */
export interface Tile {
  readonly game: Game;
  readonly eager: boolean;
}

/**
 * Returns a list's tiles, the first `EAGER_TILES` on the page loading their
 * pictures at once, counting the tiles of the lists above it.
 */
export function tilesOf(games: readonly Game[], above = 0): readonly Tile[] {
  return games.map((game, index) => ({
    game,
    eager: above + index < EAGER_TILES,
  }));
}

/** Returns the badge beside a game's name: coming soon, in development, or none. */
function badgeFor(game: Game): string | null {
  if (!game.play) return "Coming soon";
  if (game.inDevelopment) return "In development";
  return null;
}

/**
 * Shows a game in a row or grid: a link to its page and a direct play link, or
 * no link at all for a game still to come.
 */
@Component({
  selector: "app-game-tile",
  imports: [NgTemplateOutlet, RouterLink, GameThumbComponent, IconComponent],
  templateUrl: "./game_tile.component.html",
  styleUrl: "./game_tile.component.scss",
})
export class GameTileComponent {
  /** The game the tile shows. */
  readonly game = input.required<Game>();
  /** Loads the game's picture at once, for a tile in view as the page opens. */
  readonly eager = input(false);

  /** What the tile shows of its game. */
  protected readonly view = computed(() => {
    const game = this.game();
    return {
      play: game.play
        ? { href: playUrl(game.play), label: `Play ${game.name}` }
        : null,
      badge: badgeFor(game),
      players: describePlayers(game.players),
      length: describeLength(game.minutes),
    };
  });
}
