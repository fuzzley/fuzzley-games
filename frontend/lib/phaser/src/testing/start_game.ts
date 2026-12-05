import type { Game, Types } from "phaser";

/**
 * The time a spec's game starts at, in milliseconds: a whole one, and well
 * after 0, the time Phaser gives a key or a pointer never pressed or let go.
 */
const START_MS = 1_000;

/**
 * Phaser's config for a game a spec starts, but for its parent, which the
 * harness sets.
 */
export type SpecGameConfig = Omit<Types.Core.GameConfig, "parent">;

/**
 * Starts a game, drawn with WebGL unless the config's `type` names Phaser's
 * Canvas renderer, on a context that draws nothing, on a parent of its own in
 * the page, and resolves once it has booted, its loop asleep for a spec to
 * step, its time at 1,000 ms.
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
  // From the time a real frame ends at, a fraction that changes from run to
  // run, frames of whole milliseconds would add up with a rounding that
  // changes too, and whatever a scene works out from the time as a whole
  // would differ from run to run.
  game.loop.time = START_MS;
  game.loop.now = START_MS;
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
