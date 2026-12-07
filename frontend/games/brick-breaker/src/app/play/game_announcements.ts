import { capsule } from "../../rules/catalog/capsules";
import type { FieldEvent } from "../../rules/field/events";
import { type Field, serveAim } from "../../rules/field/field";
import type { LevelEntry } from "../../rules/levels/levels";
import {
  describeAim,
  describeCaught,
  describeCleared,
  describeEnd,
  describeFewLeft,
  describeLevel,
  describeLives,
  describeOpened,
  describePause,
  describeResume,
  describeStarsWon,
  describeTakenUp,
} from "../../rules/run/describe";
import type { Run } from "../../rules/run/run";
import type { StarId } from "../../rules/run/stars";

/** Describes the serve-guide state passed to {@link GameAnnouncements.noteAim}. */
export interface AimNote {
  readonly shows: boolean;
  readonly turnEnded: boolean;
  readonly alreadyShown: boolean;
  readonly field: Readonly<Field>;
}

/**
 * Formats and buffers spoken game announcements for the live region: gathers
 * what happens within a frame and speaks it together at the frame's end, and
 * speaks immediate stage changes such as pausing, resuming, or starting a
 * level.
 */
export class GameAnnouncements {
  /** What a frame calls to be said, gathered as it is worked out, and said at its end. */
  private readonly pending: string[] = [];

  constructor(private readonly say: (words: string) => void) {}

  /**
   * Hears an event of the field: the gates opened are said, and a capsule
   * caught by its name, except an extra life, which {@link noteLives} says as
   * the run takes it. Made once, so hearing allocates nothing.
   */
  readonly hear = (event: Readonly<FieldEvent>): void => {
    if (event.kind === "opened") {
      this.pending.push(describeOpened());
      return;
    }
    if (event.kind !== "caught" || event.capsule === null) return;
    if (capsule(event.capsule).effect.kind === "life") return;
    this.pending.push(describeCaught(event.capsule));
  };

  /** Buffers the serve's aim when the guide first appears or when the keys finish turning it. */
  noteAim({ shows, turnEnded, alreadyShown, field }: AimNote): void {
    if (!shows || (!turnEnded && alreadyShown)) return;
    this.pending.push(
      describeAim(serveAim(field), alreadyShown ? "turned" : "shown"),
    );
  }

  /** Buffers a warning when the level drops to few bricks remaining. */
  noteFewLeft(before: number, after: number): void {
    const words = describeFewLeft(before, after);
    if (words !== null) this.pending.push(words);
  }

  /** Buffers any lives gained or lost between two run snapshots. */
  noteLives(before: Run, after: Run): void {
    const words = describeLives(before, after);
    if (words !== null) this.pending.push(words);
  }

  /** Buffers the cleared-level summary. */
  noteCleared(run: Run): void {
    this.pending.push(describeCleared(run));
  }

  /** Buffers the end-of-run summary. */
  noteEnd(run: Run, newBest: boolean): void {
    this.pending.push(describeEnd(run, newBest));
  }

  /** Buffers the newly won stars count, if any. */
  noteStarsWon(won: readonly StarId[]): void {
    const words = describeStarsWon(won);
    if (words !== null) this.pending.push(words);
  }

  /** Speaks everything gathered in the frame together and clears the buffer. */
  flush(): void {
    if (this.pending.length === 0) return;
    this.say(this.pending.join(" "));
    this.pending.length = 0;
  }

  /** Announces a level starting with its number, name, and brick count. */
  sayLevel(entry: LevelEntry, needed: number): void {
    this.say(describeLevel(entry, needed));
  }

  /** Announces that the run paused. */
  sayPause(run: Run): void {
    this.say(describePause(run));
  }

  /** Announces that a paused run resumed. */
  sayResume(): void {
    this.say(describeResume());
  }

  /** Announces a saved run taken up paused on a level. */
  sayTakenUp(run: Run, entry: LevelEntry): void {
    this.say(describeTakenUp(run, entry));
  }
}
