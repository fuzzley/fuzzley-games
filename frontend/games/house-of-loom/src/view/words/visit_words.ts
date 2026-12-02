// What a visit's cards say of a visit beside its own words: the line over
// its name, and what a request keeps as it is.

import type { Kept, Visit } from "../../rules/visits/visit";

/** What each part a request keeps is called, as "Keeps its hat." says it. */
const KEPT_NAMES = {
  fur: "fur",
  hat: "hat",
  glasses: "glasses",
  neck: "neck",
  face: "face",
  seat: "seat",
} as const satisfies Readonly<Record<Kept, string>>;

/** The word for a visit of each kind, before its number. */
const VISIT_WORDS = {
  request: "Request",
  guest: "Guest",
} as const satisfies Readonly<Record<Visit["kind"], string>>;

/** Returns the line over a visit's name, its kind and its number in its list: "Request 3" or "Guest 2". */
export function visitLine(visit: Visit, number: number): string {
  return `${VISIT_WORDS[visit.kind]} ${String(number)}`;
}

/** Returns what a request keeps as it is, as its cards say it, "Keeps its hat.", or null where it keeps nothing. */
export function keptWords(keeps: readonly Kept[]): string | null {
  if (keeps.length === 0) return null;
  return `Keeps its ${keeps.map((kept) => KEPT_NAMES[kept]).join(" and ")}.`;
}
