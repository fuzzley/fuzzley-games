// The words the game says as it is played and as it ends: the line beside the
// sky, the card over an ended game, and what a screen reader says for what
// happens on the field and as the game pauses.

import { count, formatPoints } from "@fz/core/format";
import type { FieldEvent } from "../field/events";
import type { FieldView } from "../field/field";

/** What the line says while a full jolt waits. */
export const JOLT_READY = "Jolt ready";

/** What an ended game is called. */
export const GAME_OVER = "Game over";

/** Returns what the line says as a wave's flock comes: "Wave 4: Rolling over". */
export function waveLine(wave: number, flock: string): string {
  return `Wave ${wave}: ${flock}`;
}

/** Returns what the line says once a wave is cleared: "Wave 4 cleared!". */
export function clearedLine(wave: number): string {
  return `Wave ${wave} cleared!`;
}

/** Returns what ended a game: "A sleepyhead landed on wave 12.". */
export function landedWords(wave: number): string {
  return `A sleepyhead landed on wave ${wave}.`;
}

/** Returns how a game ended: "A sleepyhead landed on wave 12. Score 16,200.". */
export function endWords(wave: number, score: number): string {
  return `${landedWords(wave)} Score ${formatPoints(score)}.`;
}

/**
 * Returns what a screen reader says for events heard together, such as a
 * frame's, each in whole sentences: "Wave 4 cleared. Score 1,240. Jolt
 * ready."; or null where it says nothing of any.
 *
 * Say them together: an announcement says only the last of several made at
 * once.
 *
 * @param field The field they happened on, in the frame they are heard in.
 */
export function describeEvents(
  events: readonly Readonly<FieldEvent>[],
  field: FieldView,
): string | null {
  const said = events.flatMap((event) => describeEvent(event, field) ?? []);
  return said.length > 0 ? said.join(" ") : null;
}

/** Returns what a screen reader says for an event, or null for one it says nothing of. */
function describeEvent(
  { kind, count: counted }: Readonly<FieldEvent>,
  { wave, score, flock }: FieldView,
): string | null {
  switch (kind) {
    case "wave":
      return flock && flockWords(counted, flock.name, flock.sleepers.length);
    case "ready":
      return `${JOLT_READY}.`;
    case "drowsy":
      return "Drowsy. Static lost.";
    case "low":
      return "The flock is low.";
    case "cleared":
      return `Wave ${counted} cleared. Score ${formatPoints(score)}.`;
    case "over":
      return `${GAME_OVER}. ${endWords(wave, counted)}`;
    case "wake":
    case "stir":
    case "wide":
    case "jolt":
    case "arc":
    case "spark":
    case "yawn":
    case "pop":
    case "push":
    case "rock":
    case "roll":
    case "land":
      return null;
  }
}

/** Returns what is said as a wave's flock comes: "Wave 4, Rolling over. 30 sleepyheads.". */
function flockWords(wave: number, flock: string, sleepers: number): string {
  return `Wave ${wave}, ${flock}. ${count(sleepers, "sleepyhead", "sleepyheads")}.`;
}

/** Returns what is said as the game pauses: "Paused on wave 4. Score 1,240. Press Enter to resume.". */
export function describePause({ wave, score }: FieldView): string {
  return `Paused on wave ${wave}. Score ${formatPoints(score)}. Press Enter to resume.`;
}
