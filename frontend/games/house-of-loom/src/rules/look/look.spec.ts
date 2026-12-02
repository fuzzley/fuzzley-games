import { designPart } from "../../testing/design_files";
import { ROOM_IDS } from "../catalog/rooms";
import { BARE, CLING_SPOTS, isClung, roomOf, roomSetting } from "./look";

describe("CLING_SPOTS", () => {
  it("lists the design's 8 places a clinger sticks, in the order they fill", () => {
    const design = designPart("art/look.mjs", "export const CLING_SPOTS", "];");

    expect(CLING_SPOTS).toEqual(
      [
        ...design.matchAll(
          /\{ at: (-?[\d.]+), out: ([\d.]+), turn: (-?[\d.]+) \}/g,
        ),
      ].map(([, at, out, turn]) => ({
        at: Number(at),
        out: Number(out),
        turn: Number(turn),
      })),
    );
  });
});

describe("BARE", () => {
  it("is the design's plain fuzzball", () => {
    const design = designPart("art/look.mjs", "export const BARE", "});");

    expect(BARE).toEqual({
      cut: /cut: "(\w+)"/.exec(design)?.[1],
      dye: /dye: "(\w+)"/.exec(design)?.[1],
      pattern: /pattern: "(\w+)"/.exec(design)?.[1],
      charge: Number(/charge: (\d+)/.exec(design)?.[1]),
      clingers: [],
      backdrop: /backdrop: "(\w+)"/.exec(design)?.[1],
    });
  });
});

describe("roomSetting", () => {
  it("names a room as a look stands in it", () => {
    expect(roomSetting("guestRoom")).toBe("room:guestRoom");
  });
});

describe("roomOf", () => {
  it.each(ROOM_IDS)("is the room a setting names, the %s", (room) => {
    expect(roomOf(`room:${room}`)).toBe(room);
  });
});

describe("isClung", () => {
  it.each([
    ["a clinger in its place", { id: "daisy", at: 10, out: 1, turn: 0 }, true],
    ["a thing worn", { id: "beanie" }, false],
  ] as const)("tells %s", (_, thing, clung) => {
    expect(isClung(thing)).toBe(clung);
  });
});
