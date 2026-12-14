/** Returns the id a fuzzball of the clump in play is drawn under, by its place among its shape's cells, from 0. */
export function clumpFuzzballId(place: number): number {
  return -1 - place;
}
