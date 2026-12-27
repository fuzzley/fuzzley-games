import { fieldFrom, playSteps } from "../../testing/field_picture";
import { pushNapper } from "./push";

describe("a push", () => {
  it.each([
    ["left", "...s@....", -1, 3.5],
    ["right", "....@s...", 1, 5.5],
  ] as const)(
    "wakes the napper at your %s after 0.8 seconds, for 10 points",
    (_, rug, way, x) => {
      const field = fieldFrom([rug]);

      const events = playSteps(field, 48, { way });

      const at = { x, y: 0.5, sleeper: "light" };
      expect({ events, field }).toMatchObject({
        events: [
          { kind: "push", ...at },
          { kind: "wake", ...at, count: 10, by: "push" },
        ],
        field: { score: 10, rug: [], tally: { pushed: 1, woken: 1 } },
      });
    },
  );

  it("wakes no one before that", () => {
    const field = fieldFrom(["....@s..."]);

    playSteps(field, 47, { way: 1 });

    expect(field).toMatchObject({ you: { pushing: 1 }, rug: [{ pushed: 47 }] });
  });

  it("is a push on the way to a place beyond, too", () => {
    const field = fieldFrom(["....@s..."]);

    playSteps(field, 10, { to: 8 });

    expect(field.rug).toMatchObject([{ pushed: 10 }]);
  });

  it("wears off all of them by a step each step you push no one, down to none", () => {
    const field = fieldFrom(["...s@s..."]);
    playSteps(field, 10, { way: 1 });
    playSteps(field, 12, { way: -1 });
    playSteps(field, 4);
    const left = field.rug.map(({ pushed }) => pushed);

    playSteps(field, 20);

    expect([left, field.rug.map(({ pushed }) => pushed)]).toEqual([
      [8, 6],
      [0, 0],
    ]);
  });

  it("wears off while a wall holds you, too", () => {
    const field = fieldFrom(["......s@."]);
    playSteps(field, 30, { way: -1 });

    playSteps(field, 20, { way: 1 });

    expect(field.rug).toMatchObject([{ pushed: 10 }]);
  });

  it("doesn't wear off while you push another", () => {
    const field = fieldFrom(["...s@s..."]);
    playSteps(field, 10, { way: 1 });

    playSteps(field, 10, { way: -1 });

    expect(field.rug).toMatchObject([{ pushed: 10 }, { pushed: 10 }]);
  });

  it("is said each time it starts, or turns to the other side", () => {
    const field = fieldFrom(["...s@s..."]);

    const ways = [1, -1, 0, -1] as const;
    const events = ways.flatMap((way) => playSteps(field, 3, { way }));

    expect(events.map(({ kind, x }) => [kind, x])).toEqual([
      ["push", 5.5],
      ["push", 3.5],
      ["push", 3.5],
    ]);
  });

  it("is no push against a wall", () => {
    const field = fieldFrom(["......s@."]);

    const events = playSteps(field, 30, { way: 1 });

    expect({ events, pushing: field.you.pushing }).toEqual({
      events: [],
      pushing: 0,
    });
  });

  it.each([
    ["pushes a napper within 0.02 widths of touching you", 0.019, 1],
    ["pushes no napper farther off", 0.021, 0],
  ])("%s", (_, off, pushing) => {
    const field = fieldFrom(["....@s..."]);
    field.you.x -= off;

    pushNapper(field, 1);

    expect(field.you.pushing).toBe(pushing);
  });
});
