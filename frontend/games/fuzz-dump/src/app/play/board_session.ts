import type { CssRect } from "@fz/phaser/layout";
import type { FuzzDumpSceneOptions } from "../../scene/fuzz_dump_scene";
import type { ArtPalette } from "../../view/colors/art_palette";
import type { HeldWays } from "../../view/input/held_ways";
import type { TuningService } from "../debug/tuning.service";
import type { SettingsService } from "../settings/settings.service";
import type { GameService } from "./game.service";

/** Describes what the board gives its scene: the colors to draw in, a place to hear where the board was laid out, and the ways held. */
export interface BoardSurface {
  /** Returns the colors to draw in, a new value as the art's roles or the palette's mode change. */
  readonly palette: () => ArtPalette;
  /** Takes where the scene laid the board out on the canvas, in CSS pixels. */
  readonly onLayout: (board: CssRect) => void;
  /** The ways the clump is held going, which the board's keys share with the shell's buttons. */
  readonly held: HeldWays;
}

/**
 * Returns the session between the board's scene and the shell: the scene's
 * options as plain functions over the game in play, the player's settings,
 * the numbers the debug menu tunes, and the board.
 */
export function boardSession(
  game: GameService,
  settings: SettingsService,
  tuning: TuningService,
  board: BoardSurface,
): FuzzDumpSceneOptions {
  return {
    tick: (deltaMs, hear) => {
      game.tick(deltaMs, hear);
    },
    run: () => game.runs(),
    shown: () => game.shownNow(),
    playMs: () => game.playMs(),
    palette: board.palette,
    motion: () => !settings.lessMotion(),
    feel: () => tuning.feel(),
    life: () => tuning.life(),
    sound: () => settings.settings().sound,
    touchWay: () => settings.settings().touch,
    flickToDrop: () => settings.settings().flickToDrop,
    touch: () => tuning.touch(),
    onLayout: board.onLayout,
    command: (command) => {
      game.command(command);
    },
    sounds: () => game.sounds.take(),
    held: board.held,
  };
}
