import type { PointerSample } from "./finger";
import { Trail } from "./trail";

/** Returns a finger at a moment, its place across the moment's number, so a place found tells the moment it was kept at. */
function at(atMs: number): PointerSample {
  return { x: atMs, y: 2 * atMs, atMs };
}

describe("Trail", () => {
  it("keeps no place before one is added", () => {
    expect(new Trail(100).earliest()).toBeNull();
  });

  it("keeps a place the span before the latest", () => {
    const trail = new Trail(100);

    trail.add(at(0));
    trail.add(at(100));

    expect(trail.earliest()).toEqual(at(0));
  });

  it("forgets a place over the span before the latest", () => {
    const trail = new Trail(100);

    trail.add(at(0));
    trail.add(at(50));
    trail.add(at(101));

    expect(trail.earliest()).toEqual(at(50));
  });

  it("keeps its places in order as it reuses their records", () => {
    const trail = new Trail(100);
    const earliest: (number | undefined)[] = [];

    for (const atMs of [0, 50, 100, 160, 180, 210, 400, 410]) {
      trail.add(at(atMs));
      earliest.push(trail.earliest()?.atMs);
    }

    expect(earliest).toEqual([0, 0, 0, 100, 100, 160, 400, 400]);
  });

  it("keeps no sample it is handed, which may be written over", () => {
    const trail = new Trail(100);
    const sample = { ...at(0) };

    trail.add(sample);
    Object.assign(sample, at(50));

    expect(trail.earliest()).toEqual(at(0));
  });

  it("forgets every place as it clears", () => {
    const trail = new Trail(100);
    trail.add(at(0));

    trail.clear();

    expect(trail.earliest()).toBeNull();
  });
});
