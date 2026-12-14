// A game played through the game service as the board's frames play it, a
// script's commands handed it for each clump once the pile is at rest, so a
// spec can hold what the shell makes of every event of a whole game.

import type { AnnouncerService } from "@fz/ui/announcer";
import type { PlayEvent } from "../../../rules/play/events";
import { stepOf } from "../../../rules/play/steps";
import { playMsAtStep } from "../../../view/timeline/play_ms";
import type { GoldenGame } from "../../../testing/golden";
import type { Script } from "../../../testing/replay";
import type { GameService } from "../game.service";

/** How long a frame of the board takes, as a scripted game plays one. */
const SCRIPTED_FRAME_MS = 16;

/** The most frames a scripted game plays, far more than any game of the golden players lasts. */
const MOST_FRAMES = 500_000;

/** Describes a frame of a scripted game: each event the play handed on, and what the announcer said, or null where it said nothing. */
export interface PlayedFrame {
  readonly events: readonly PlayEvent[];
  readonly said: string | null;
}

/** Returns a source of seeds, as `GAME_RANDOM` gives one, from which each new game is dealt a golden game's seed. */
export function goldenSeed(golden: GoldenGame): () => number {
  return () => (golden.seed + 0.5) / 2 ** 32;
}

/**
 * Plays the game in play on through the service, a frame of
 * `SCRIPTED_FRAME_MS` at a time, until it ends or `stop` says, and returns
 * each frame: once the pile is at rest and the clump may move, it hands the
 * service a script's commands for the clump in play, once for each.
 *
 * @throws {RangeError} for a game that outlasts `MOST_FRAMES`.
 */
export function playScripted(
  game: GameService,
  announcer: AnnouncerService,
  script: Script,
  stop: () => boolean = () => false,
): readonly PlayedFrame[] {
  const frames: PlayedFrame[] = [];
  let busyUntil = playMsAtStep(stepOf(0));
  let scriptedFor = -1;
  while (!game.ended() && !stop()) {
    if (frames.length >= MOST_FRAMES) {
      throw new RangeError(
        `A scripted game outlasted ${String(MOST_FRAMES)} frames.`,
      );
    }
    const { clumps } = game.game();
    if (game.moving() && game.playMs() >= busyUntil && clumps !== scriptedFor) {
      scriptedFor = clumps;
      for (const command of script(game.game())) game.command(command);
    }
    const before = announcer.message();
    const events: PlayEvent[] = [];
    game.tick(SCRIPTED_FRAME_MS, (event) => {
      events.push(event);
      if (event.type === "rested" || event.type === "shook") {
        busyUntil = playMsAtStep(event.busyUntil);
      }
    });
    const after = announcer.message();
    frames.push({
      events,
      said: after === before ? null : withoutRepeatMark(after),
    });
  }
  return frames;
}

/** Returns words the announcer said without the no-break space it adds to words said again. */
function withoutRepeatMark(said: string): string {
  return said.replace(/\u00a0$/, "");
}
