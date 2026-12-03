import {
  DestroyRef,
  type ViewContainerRef,
  effect,
  inject,
  inputBinding,
  outputBinding,
  signal,
  untracked,
} from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { onDemand } from "@fz/ui/on_demand";
import type { Moment } from "../../view/moment/moment";
import type { OnStage } from "../../view/stage/stage_view";
import { GameService } from "../play/game.service";
import { LOAD_YOUR_PICTURE } from "./load_your_picture";

/** What the announcer says where Your picture couldn't be loaded. */
export const PICTURE_FAILED_WORDS =
  "Your picture couldn't be loaded. Check your connection and try again.";

/** Describes a picture taken: what stood on the stage at rest, and when, on the game's clock, its print rises, its flash over. */
export interface TakenPicture {
  readonly on: OnStage;
  readonly printsAtMs: number;
}

/**
 * Shows Your picture as each picture is taken, of the stage at rest as it
 * stood, until the player closes it: loaded on demand as the first is
 * taken, a chunk of its own, and made once.
 *
 * A load that fails is said, the picture dropped, and tried again at the
 * next picture taken.
 *
 * Must be called in an injection context: the page's component, whose end
 * the load watches.
 */
export function pictureOpening(host: () => ViewContainerRef): void {
  const game = inject(GameService);
  const announcer = inject(AnnouncerService);
  const destroyRef = inject(DestroyRef);
  const taken = signal<TakenPicture | null>(null);
  const load = onDemand(inject(LOAD_YOUR_PICTURE), host, [
    inputBinding("taken", taken),
    outputBinding("closed", () => {
      taken.set(null);
    }),
  ]);

  const show = async (picture: TakenPicture): Promise<void> => {
    taken.set(picture);
    const made = await load();
    if (made || destroyRef.destroyed || taken() !== picture) return;
    taken.set(null);
    announcer.say(PICTURE_FAILED_WORDS);
  };

  effect(() => {
    const played = game.lastPlayed();
    if (played?.change.kind !== "picture") return;
    untracked(() => {
      void show({
        on: game.onStage(),
        printsAtMs: played.atMs + printAfterMs(played.moment),
      });
    });
  });
}

/** Returns how long after its tap a picture's print rises: as its moment sounds the print, or at once where it plays none, as before the view's parts arrive. */
function printAfterMs(moment: Moment | null): number {
  const print = moment?.cues.find(
    (cue) => cue.kind === "play" && cue.sound === "print",
  );
  return print?.atMs ?? 0;
}
