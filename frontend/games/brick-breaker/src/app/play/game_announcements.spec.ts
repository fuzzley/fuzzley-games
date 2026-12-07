import type { FieldEvent } from "../../rules/field/events";
import { createField } from "../../rules/field/field";
import { parseLevel } from "../../rules/levels/levels";
import { type Run, createRun } from "../../rules/run/run";
import { SPEC_LEVELS } from "../../testing/play";
import { GameAnnouncements } from "./game_announcements";

/** Builds a minimal field event with only the kind and optional capsule set. */
function eventOf(
  kind: FieldEvent["kind"],
  capsule: FieldEvent["capsule"] = null,
): FieldEvent {
  return {
    serial: 1,
    kind,
    cell: 0,
    x: 0,
    y: 0,
    capsule,
    streak: 0,
    way: 0,
    ink: -1,
  };
}

/** Creates a baseline run at level 1 for announcement specs. */
function makeRun(overrides?: Partial<Run>): Run {
  return {
    ...createRun({
      id: 1,
      seed: 1,
      speed: "normal",
      lastLevel: 5,
      level: 1,
    }),
    ...overrides,
  };
}

/** Creates a fresh `GameAnnouncements` paired with the messages it spoke. */
function makeAnnouncements(): {
  announcements: GameAnnouncements;
  spoken: string[];
} {
  const spoken: string[] = [];
  const announcements = new GameAnnouncements((words) => {
    spoken.push(words);
  });
  return { announcements, spoken };
}

describe("GameAnnouncements", () => {
  it("joins multiple frame notes into one utterance and clears the buffer on flush", () => {
    const { announcements, spoken } = makeAnnouncements();
    const run = makeRun();

    announcements.hear(eventOf("opened"));
    announcements.hear(eventOf("caught", "wide"));
    announcements.noteFewLeft(6, 5);
    announcements.noteCleared(run);
    announcements.noteStarsWon(["clear", "clean"]);
    announcements.flush();
    announcements.flush();

    expect(spoken).toEqual([
      "The gates are open. Wide paddle. 5 bricks left. Level 1 cleared. Score 0. 2 new stars.",
    ]);
  });

  it("skips extra-life capsule events so lives are spoken once via noteLives", () => {
    const { announcements, spoken } = makeAnnouncements();

    announcements.hear(eventOf("caught", "life"));
    announcements.hear(eventOf("broken"));
    announcements.flush();

    expect(spoken).toEqual([]);
  });

  it("speaks life gains and losses through noteLives and ignores unchanged runs", () => {
    const { announcements, spoken } = makeAnnouncements();
    const before = makeRun({ lives: 3, levelLost: 0 });
    const gained = makeRun({ lives: 4, levelLost: 0 });
    const lost = makeRun({ lives: 2, levelLost: 1 });

    announcements.noteLives(before, before);
    announcements.noteLives(before, gained);
    announcements.noteLives(before, lost);
    announcements.flush();

    expect(spoken).toEqual(["Extra life. 4 lives. Ball lost. 2 lives left."]);
  });

  it("speaks lost and won run endings with optional new-best callout", () => {
    const { announcements, spoken } = makeAnnouncements();

    announcements.noteEnd(
      makeRun({ outcome: "over", level: 2, score: 1_200 }),
      false,
    );
    announcements.flush();
    announcements.noteEnd(
      makeRun({ outcome: "won", level: 5, score: 8_400 }),
      true,
    );
    announcements.flush();

    expect(spoken).toEqual([
      "Game over. Out of lives on level 2. Score 1,200.",
      "Every level cleared. Score 8,400. New best.",
    ]);
  });

  it("suppresses null notes for non-threshold brick counts, unchanged lives, and empty stars", () => {
    const { announcements, spoken } = makeAnnouncements();
    const run = makeRun();

    announcements.noteFewLeft(8, 6);
    announcements.noteFewLeft(5, 4);
    announcements.noteFewLeft(6, 0);
    announcements.noteLives(run, run);
    announcements.noteStarsWon([]);
    announcements.flush();

    expect(spoken).toEqual([]);
  });

  it("speaks the serve aim when shown and when a keyboard turn ends, not while steady", () => {
    const { announcements, spoken } = makeAnnouncements();
    const field = createField(parseLevel(SPEC_LEVELS[0]!), {
      speed: "normal",
      seed: 1,
    });

    announcements.noteAim({
      shows: true,
      turnEnded: false,
      alreadyShown: false,
      field,
    });
    announcements.noteAim({
      shows: true,
      turnEnded: false,
      alreadyShown: true,
      field,
    });
    announcements.noteAim({
      shows: true,
      turnEnded: true,
      alreadyShown: true,
      field,
    });
    announcements.noteAim({
      shows: false,
      turnEnded: true,
      alreadyShown: true,
      field,
    });
    announcements.flush();

    expect(spoken).toEqual(["Aiming 20 degrees right. 20 degrees right."]);
  });

  it("speaks immediate level, pause, resume, and taken-up announcements directly", () => {
    const { announcements, spoken } = makeAnnouncements();
    const entry = SPEC_LEVELS[0]!;
    const run = makeRun();

    announcements.sayLevel(entry, 4);
    announcements.sayPause(run);
    announcements.sayResume();
    announcements.sayTakenUp(run, entry);

    expect(spoken).toEqual([
      "Level 1, Blasts. 4 bricks.",
      "Paused. Score 0. Press Enter to resume.",
      "Resumed.",
      "Paused on level 1, Blasts. Score 0. 3 lives. Press Enter to resume.",
    ]);
  });
});
