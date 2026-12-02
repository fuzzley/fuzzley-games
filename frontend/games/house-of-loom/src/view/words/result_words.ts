// What a visit's result says beside the visit's own words: the line over
// its title, what is said over its gift, and its buttons. Kept apart from
// the visit's words the page loads at its start, as only the result,
// loaded on demand, says them.

import type { Visit } from "../../rules/visits/visit";
import { visitLine } from "./visit_words";

/** Returns the line over a visit's result's title, its kind, number and name: "Request 3: Beach day". */
export function resultLine(visit: Visit, number: number): string {
  return `${visitLine(visit, number)}: ${visit.name}`;
}

/** What is said over a gift woven for a visit that didn't have every wish granted (decision 50). */
export const LIANA_WOVE = "Thank you! Liana wove you this.";

/** Returns what is said over a visit's gift: its own thanks where every wish is granted, else Liana's line. */
export function thanksOf(visit: Visit, allGranted: boolean): string {
  return allGranted ? visit.thanks : LIANA_WOVE;
}

/** What a result's button does: begins the next visit, puts the result away to go on with the visit, or goes to the front door to choose another. */
export type ResultAction = "next" | "keep" | "choose";

/** The words of a visit's result's buttons, by the kind of visit: the next one's, staying to change the look or the room, and going to choose another. */
export const RESULT_WORDS = {
  request: {
    next: "Next request",
    keep: "Keep dressing",
    choose: "Choose a request",
  },
  guest: {
    next: "Next guest",
    keep: "Keep decorating",
    choose: "Choose a guest",
  },
} as const satisfies Readonly<
  Record<Visit["kind"], Readonly<Record<ResultAction, string>>>
>;
