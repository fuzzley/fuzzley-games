import type { Game, Types } from "phaser";

/**
 * Phaser's config for a game a spec starts, but for its parent, which the
 * harness sets.
 */
export type SpecGameConfig = Omit<Types.Core.GameConfig, "parent">;

/**
 * Starts a game, drawn with WebGL unless the config's `type` names Phaser's
 * Canvas renderer, on a context that draws nothing, on a parent of its own in
 * the page, and resolves once it has booted, its loop asleep for a spec to
 * step, its time at a whole millisecond.
 *
 * Call {@link installHeadlessPhaser} first, from the test setup.
 */
export async function startGame(config: SpecGameConfig = {}): Promise<Game> {
  // Imported here, so a test setup can import this entry before it installs
  // what Phaser needs to load in jsdom.
  const { Core, Game, WEBGL } = await import("phaser");
  const parent = document.createElement("div");
  document.body.append(parent);
  const { input = {}, type = WEBGL, ...rest } = config;
  const game = new Game({
    banner: false,
    autoFocus: false,
    audio: { noAudio: true },
    ...rest,
    // Phaser listens for touches only where it thinks the device has them.
    input: typeof input === "boolean" ? input : { touch: true, ...input },
    type,
    parent,
  });
  await new Promise<void>((resolve) => {
    game.events.once(Core.Events.READY, () => {
      resolve();
    });
  });
  game.loop.sleep();
  // A scene's clock starts at the loop's time, and a spec steps on from it.
  // From the fraction a real frame ends at, frames of whole milliseconds
  // would add up with a rounding that changes from run to run, and a
  // timing's last frame fall a hair short of its end.
  game.loop.time = Math.ceil(game.loop.time);
  return game;
}

/** Destroys a game {@link startGame} started, with its parent. */
export function stopGame(game: Game): void {
  const parent = game.canvas.parentElement;
  try {
    game.destroy(true);
    // Phaser tears a game down on its next frame, which only a step brings
    // while the loop sleeps.
    game.step(game.loop.time, 0);
  } finally {
    parent?.remove();
  }
}
