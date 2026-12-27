// A recorded game played through the scene by its keys: what stands between
// a key and the rules, and what draws a frame no other spec draws, is held
// to here for a game's whole length.

import { objectsIn } from "@fz/phaser/testing";
import { CANVAS, WEBGL } from "phaser";
import { layOut } from "../rules/field/field";
import { STEP_MS } from "../rules/stepper";
import { PINNED_TUNING } from "../rules/tuning";
import type { Steer } from "../rules/you/steer";
import { FakeShell, type Sky, startSky } from "../testing/fake_shell";
import { RECORDED_GAMES, type RecordedGame, steersOf } from "../testing/replay";

/** How long a game may take to play, in milliseconds: one takes 2 seconds, and several times that beside a busy machine's other work. */
const PATIENCE_MS = 60_000;

/** Returns the recorded game a bot played at Normal. */
function gameOf(player: string): RecordedGame {
  const game = RECORDED_GAMES.find(
    (recorded) => recorded.player === player && recorded.speed === "normal",
  );
  if (game === undefined) throw new Error(`${player} played no such game.`);
  return game;
}

/** Returns the keys held through a step, by their codes, but the jolt's, which is only pressed. */
function heldIn({ way, sparks }: Steer): readonly string[] {
  return [
    ...(way < 0 ? ["ArrowLeft"] : []),
    ...(way > 0 ? ["ArrowRight"] : []),
    ...(sparks ? ["Space"] : []),
  ];
}

/** Plays a game by its keys, a frame to each step, each key pressed as it is first held and let go once it isn't. */
function playByKeys({ run }: Sky, steers: readonly Steer[]): void {
  let held: readonly string[] = [];
  for (const steer of steers) {
    const next = heldIn(steer);
    for (const code of held) if (!next.includes(code)) run.key("keyup", code);
    for (const code of next) if (!held.includes(code)) run.key("keydown", code);
    held = next;
    if (steer.jolt) {
      run.key("keydown", "KeyX");
      run.key("keyup", "KeyX");
    }
    run.advance(STEP_MS, STEP_MS);
  }
}

describe("a whole game", () => {
  it.each([
    ["WebGL", WEBGL],
    ["Canvas", CANVAS],
  ])(
    "plays from its first key to its end as the rules alone play it, drawn on Phaser's %s renderer by what was made before it began",
    async (_, type) => {
      const game = gameOf("Casual");
      const shell = new FakeShell(layOut(game.seed, "normal", PINNED_TUNING));
      const sky = await startSky(shell, { config: { type } });
      const objects = objectsIn(sky.scene);

      playByKeys(
        sky,
        game.marks.flatMap(({ presses }) => steersOf(presses)),
      );

      const { over, wave, steps, score, draws, you } = shell.field;
      const end = game.marks.at(-1);
      expect({
        ended: {
          over,
          wave,
          steps,
          score,
          draws,
          x: you.x,
          static: you.static,
        },
        renderer: sky.run.game.renderer.type,
        objects: objectsIn(sky.scene),
      }).toEqual({
        ended: {
          over: true,
          wave: end?.wave,
          steps: end?.step,
          score: end?.score,
          draws: end?.draws,
          x: end?.x,
          static: end?.static,
        },
        renderer: type,
        objects,
      });
    },
    PATIENCE_MS,
  );
});
