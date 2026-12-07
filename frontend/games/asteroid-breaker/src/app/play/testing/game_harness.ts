import { TestBed } from "@angular/core/testing";
import { FRAME_MS } from "@fz/core/testing";
import { NO_INSETS } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import { AnnouncerService } from "@fz/ui/announcer";
import {
  type SavedGame,
  type TakenUp,
  restoreGame,
} from "../../../rules/run/saved_game";
import { STILL, type Steer } from "../../../rules/ship/ship";
import type { WaveEntry } from "../../../rules/waves/waves";
import { SPEC_WAVES, endRun, playToClear, shoot } from "../../../testing/play";
import type { Feel } from "../../../view/debug_tuning";
import type { BoardSetting } from "../../../view/field/field_metrics";
import { GAME_WAVES, TUNING } from "../../tokens";
import { GameService } from "../game.service";

/** A board with no margin and no deck, as on a screen with no touch. */
export const BOARD: BoardSetting = {
  marginCss: 0,
  deck: false,
  stickOnRight: false,
  fireByItself: false,
};

/** A canvas on its side, which shapes a field wider than it is tall. */
export const WIDE: Viewport = {
  width: 1280,
  height: 720,
  pixelRatio: 1,
  insets: NO_INSETS,
};

/** A square canvas, which shapes a field of the first wave's shape, the short side's square. */
export const SQUARE: Viewport = { ...WIDE, width: 800, height: 800 };

/** Fire held, which a new wave's ship takes as held when it is held as the wave is laid out. */
export const FIRE: Readonly<Steer> = { ...STILL, fire: true };

/** A turn of the keys, a first move that fires no shot. */
export const TURN: Readonly<Steer> = { ...STILL, turn: 1 };

/** Lets every promise the game is waiting on settle. */
export async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Tunes a number that sets the feel, as the debug menu does. */
export function tune<K extends keyof Feel>(id: K, value: Feel[K]): void {
  TestBed.inject(TUNING).tune(id, value);
}

/** Puts the numbers that set the feel back to `tuning.ts`'s, as the debug menu does. */
export function resetTuning(): void {
  TestBed.inject(TUNING).reset();
}

/** Returns what the live region last said. */
export function said(): string {
  return TestBed.inject(AnnouncerService).message();
}

/** Returns the game with a new run at one of the specs' waves, waiting for its first move. */
export async function gameAt(wave: number): Promise<GameService> {
  const game = TestBed.inject(GameService);
  await game.startAt(wave);
  return game;
}

/** Returns the game with its run's wave started by a first move. */
export async function startedAt(wave: number): Promise<GameService> {
  const game = await gameAt(wave);
  game.tick(FRAME_MS, shoot(game));
  return game;
}

/** Returns the game with the wave its run is at cleared. */
export async function clearedAt(wave: number): Promise<GameService> {
  const game = await gameAt(wave);
  playToClear(game);
  return game;
}

/** Returns the game over waves of a spec's own, its run waiting at the first for its first move. */
export function gameOver(waves: readonly WaveEntry[]): GameService {
  TestBed.overrideProvider(GAME_WAVES, { useValue: waves });
  return TestBed.inject(GameService);
}

/** Returns the game with a run at a wave that has lost every ship. */
export async function endedAt(wave: number): Promise<GameService> {
  const game = await gameAt(wave);
  endRun(game);
  return game;
}

/**
 * Returns another game, made beside the first, on the same waves, seeds and
 * numbers, as a page loaded again makes one.
 */
export function anotherGame(): GameService {
  return TestBed.runInInjectionContext(() => new GameService());
}

/** Returns a run the game kept, as a page would take it up, under the id its next run takes. */
export function takenUp(
  game: GameService,
  saved: SavedGame | null,
  waves: readonly WaveEntry[] = SPEC_WAVES,
): TakenUp {
  const taken = restoreGame(saved, waves, game.run().id + 1);
  if (!taken) throw new Error("The run kept can't be taken up.");
  return taken;
}
