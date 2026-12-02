// What a visit's cards say of a visit beside its own words: the line over
// its name, and the word before its number in it, which the front door's
// tiles read too; what a request keeps as it is, as its cards say it and
// as the shelf of a part it keeps does; and what is said as a visit ends.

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

/** What a tile of a part a request keeps shows as it shakes its head, a notice whose subject is the part. */
const KEPT_NOTICES = {
  fur: "Fur stays as is",
  hat: "Hat stays as is",
  glasses: "Glasses stay as is",
  neck: "Neck stays as is",
  face: "Face stays as is",
  seat: "Seat stays as is",
} as const satisfies Readonly<Record<Kept, string>>;

/** The word for a visit of each kind, before its number. */
const VISIT_WORDS = {
  request: "Request",
  guest: "Guest",
} as const satisfies Readonly<Record<Visit["kind"], string>>;

/** Returns the word for a visit of a kind, before its number: "Request" or "Guest". */
export function visitWord(kind: Visit["kind"]): string {
  return VISIT_WORDS[kind];
}

/** Returns the line over a visit's name, its kind and its number in its list: "Request 3" or "Guest 2". */
export function visitLine({ kind, number }: Visit): string {
  return `${visitWord(kind)} ${String(number)}`;
}

/** Returns what is said as a visit ends with the player leaving it: "Request 2 ended." */
export function endedWords(visit: Visit): string {
  return `${visitLine(visit)} ended.`;
}

/** Returns what a request keeps as it is, as its cards say it, "Keeps its hat.", or null where it keeps nothing. */
export function keptWords(keeps: readonly Kept[]): string | null {
  if (keeps.length === 0) return null;
  return `Keeps its ${keeps.map((kept) => KEPT_NAMES[kept]).join(" and ")}.`;
}

/** Returns what a tile of a part a request keeps shows as it is clicked: "Hat stays as is". */
export function keptNotice(kept: Kept): string {
  return KEPT_NOTICES[kept];
}

/** Returns what the shelf of a part a request keeps says in place of its swatches: "This request keeps its hat." */
export function keptLine(kept: Kept): string {
  return `This request keeps its ${KEPT_NAMES[kept]}.`;
}
