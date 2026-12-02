// A look read back from storage or a bug report: a game's look, the look a
// visit arrived in, a look in the album. Each part it can't trust, an id
// the catalog lacks above all, is dropped: a thing or a clinger left out, a
// thing's dye its own, and any other part the plain fuzzball's. A dye the
// rules leave out, a thing's own or a pattern's Cotton white, is left out
// here too, so a look read back is written as the rules write it.

import { isRecord } from "@fz/core/json";
import { isBackdropId } from "../catalog/backdrops";
import { isCharge } from "../catalog/charges";
import { isCutId } from "../catalog/cuts";
import { isDyeId } from "../catalog/dyes";
import { isPatternId } from "../catalog/patterns";
import { isRoomId } from "../catalog/rooms";
import type { WornSlot } from "../catalog/slots";
import { WARDROBE, isThingId } from "../catalog/wardrobe";
import { SECOND_DYE } from "./fur";
import {
  BARE,
  CLING_SPOTS,
  type Clung,
  type Look,
  type Setting,
  type Worn,
} from "./look";

/**
 * Returns a look read back as it was kept, each part it can't trust
 * dropped, or null for a value that isn't a look's record at all.
 */
export function readLook(value: unknown): Look | null {
  if (!isRecord(value)) return null;
  const { cut, dye, pattern, second, charge, backdrop } = value;
  return {
    cut: isCutId(cut) ? cut : BARE.cut,
    dye: isDyeId(dye) ? dye : BARE.dye,
    pattern: isPatternId(pattern) ? pattern : BARE.pattern,
    ...(isDyeId(second) && second !== SECOND_DYE ? { second } : {}),
    charge: isCharge(charge) ? charge : BARE.charge,
    ...wornIn(value, "hat"),
    ...wornIn(value, "glasses"),
    ...wornIn(value, "neck"),
    ...wornIn(value, "face"),
    ...wornIn(value, "seat"),
    clingers: clingersOf(value["clingers"]),
    backdrop: isSetting(backdrop) ? backdrop : BARE.backdrop,
  };
}

/** Returns whether a value names where a look stands: a backdrop, or a room of the house as `room:<id>`. */
function isSetting(value: unknown): value is Setting {
  return (
    isBackdropId(value) ||
    (typeof value === "string" &&
      value.startsWith("room:") &&
      isRoomId(value.slice("room:".length)))
  );
}

/** Returns a slot's thing read back, as a record to spread into a look, or none where it can't be trusted. */
function wornIn(
  stored: Readonly<Record<string, unknown>>,
  slot: WornSlot,
): Partial<Readonly<Record<WornSlot, Worn>>> {
  const kept = stored[slot];
  const worn = isRecord(kept) ? thingOf(kept) : null;
  return worn !== null && WARDROBE[worn.id].slot === slot
    ? { [slot]: worn }
    : {};
}

/** Returns the clingers read back, in the order they stuck, each in a place in the fur no clinger before it fills. */
function clingersOf(value: unknown): readonly Clung[] {
  if (!Array.isArray(value)) return [];
  const stored: readonly unknown[] = value;
  const clingers: Clung[] = [];
  for (const each of stored) {
    const clung = clungOf(each);
    if (clung !== null && !clingers.some(({ at }) => at === clung.at)) {
      clingers.push(clung);
    }
  }
  return clingers;
}

/** Returns a clinger read back in its place in the fur, or null where it names no clinger or no place. */
function clungOf(value: unknown): Clung | null {
  if (!isRecord(value)) return null;
  const thing = thingOf(value);
  if (thing === null || WARDROBE[thing.id].slot !== "clingers") return null;
  const spot = CLING_SPOTS.find(
    ({ at, out, turn }) =>
      value["at"] === at && value["out"] === out && value["turn"] === turn,
  );
  return spot === undefined ? null : { ...thing, ...spot };
}

/** Returns a thing read back, its dye left out where it is the thing's own or one the catalog lacks, or null where it names no thing. */
function thingOf(stored: Readonly<Record<string, unknown>>): Worn | null {
  const { id, dye } = stored;
  if (!isThingId(id)) return null;
  return isDyeId(dye) && dye !== WARDROBE[id].dye ? { id, dye } : { id };
}
