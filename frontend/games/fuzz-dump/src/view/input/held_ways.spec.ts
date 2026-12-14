import type { HeldWay } from "../../rules/play/commands";
import { HeldWays } from "./held_ways";

/** The way each name holds: two for left, one each for right and down. */
const WAYS: Readonly<Record<string, HeldWay>> = {
  left: "left",
  alsoLeft: "left",
  right: "right",
  down: "down",
};

/** Returns the way a name holds, by {@link WAYS}. */
function wayOf(name: string): HeldWay {
  const way = WAYS[name];
  if (way === undefined) throw new RangeError(`No way for ${name}`);
  return way;
}

/** Returns ways held, those named pressed in order, each holding its way by {@link WAYS}. */
function holding(...names: readonly string[]): HeldWays {
  const ways = new HeldWays();
  for (const name of names) ways.press(name, wayOf(name));
  return ways;
}

describe("HeldWays", () => {
  it.each<HeldWay>(["left", "right", "down"])(
    "holds %s as its key is pressed",
    (way) => {
      expect(holding().press(way, way)).toEqual([{ type: "hold", way }]);
    },
  );

  it.each<HeldWay>(["left", "right", "down"])(
    "lets go of %s as its key is let go",
    (way) => {
      expect(holding(way).release(way)).toEqual([{ type: "letGo", way }]);
    },
  );

  it("holds nothing again for a key held already, as a held key repeats", () => {
    expect(holding("left").press("left", "left")).toEqual([]);
  });

  it("lets go of nothing for a key not held", () => {
    expect(holding("left").release("right")).toEqual([]);
  });

  it("holds right in place of left as right is pressed while left is held", () => {
    expect(holding("left").press("right", "right")).toEqual([
      { type: "letGo", way: "left" },
      { type: "hold", way: "right" },
    ]);
  });

  it("holds left again as right is let go while left is still held", () => {
    expect(holding("left", "right").release("right")).toEqual([
      { type: "letGo", way: "right" },
      { type: "hold", way: "left" },
    ]);
  });

  it("changes nothing as left is let go while right, pressed after it, wins", () => {
    expect(holding("left", "right").release("left")).toEqual([]);
  });

  it("holds left again as a second key for left is pressed while right wins", () => {
    expect(holding("left", "right").press("alsoLeft", "left")).toEqual([
      { type: "letGo", way: "right" },
      { type: "hold", way: "left" },
    ]);
  });

  it("holds down beside the way across", () => {
    expect(holding("left").press("down", "down")).toEqual([
      { type: "hold", way: "down" },
    ]);
  });

  it("keeps holding a way while another key for it is held", () => {
    expect(holding("left", "alsoLeft").release("left")).toEqual([]);
  });

  it("lets go of every way held as the player looks away", () => {
    expect(holding("left", "down").letGo()).toEqual([
      { type: "letGo", way: "left" },
      { type: "letGo", way: "down" },
    ]);
  });

  it("lets go of nothing as a key forgotten is let go after", () => {
    const ways = holding("left");
    ways.letGo();

    expect(ways.release("left")).toEqual([]);
  });
});
