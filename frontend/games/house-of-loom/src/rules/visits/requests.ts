// The requests, numbered 1 to 36 through their 4 sets in the order they
// are played, and what a request asks of the look beside its wishes: the
// parts it keeps, and the photo it brings.

import type { NumberedLevel } from "@fz/core/levels";
import type { Look } from "../look/look";
import { REQUEST_SETS } from "./data/sets";
import type { RequestSet } from "./data/visit_files";
import { type Kept, type Visit, type VisitOfKind, numberedIn } from "./visit";

/** Describes a request in the game's list: its number, from 1 through the sets, its set, and the request. */
export type RequestEntry = NumberedLevel<RequestSet, VisitOfKind<"request">>;

/** Every request, numbered through the sets in the order they are played. */
export const REQUESTS: readonly RequestEntry[] = numberedIn(
  REQUEST_SETS,
  (set) => set.requests,
);

/** Returns the requests of a set, in the order they are played, from a list of requests: every request, unless another list is handed in. */
export function requestsIn(
  set: RequestSet,
  requests: readonly RequestEntry[] = REQUESTS,
): readonly RequestEntry[] {
  return requests.filter((entry) => entry.set === set);
}

/** What a visit keeps where it keeps nothing: one list, so a value worked out from it stays the same while nothing is kept. */
export const NO_KEEPS: readonly Kept[] = [];

/** Returns the parts of its look a visit won't have changed: a request's, or none for a guest or where no visit is in play. */
export function keepsOf(visit: Visit | undefined): readonly Kept[] {
  return visit?.kind === "request" ? (visit.keeps ?? NO_KEEPS) : NO_KEEPS;
}

/** Returns the look in the photo a visit brings to be copied: a request's, or none for a request that brings none, a guest, or where no visit is in play. */
export function photoOf(visit: Visit | undefined): Look | undefined {
  return visit?.kind === "request" ? visit.photo : undefined;
}
