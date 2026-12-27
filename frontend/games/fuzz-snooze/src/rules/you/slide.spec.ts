import { fieldFrom, playSteps } from "../../testing/field_picture";
import { stepsIn } from "../stepper";
import { STILL } from "./steer";
import { roomFor, slideYou } from "./slide";

describe("a slide", () => {
  it.each([
    ["left", -1, 1.5],
    ["right", 1, 7.5],
  ] as const)(
    "goes %s at 6 widths a second, from the first step",
    (_, way, x) => {
      const field = fieldFrom(["....@...."]);

      playSteps(field, stepsIn(500), { way });

      expect(field.you.x).toBeCloseTo(x, 10);
    },
  );

  it("stops as soon as the way is let go", () => {
    const field = fieldFrom(["....@...."]);
    playSteps(field, 10, { way: 1 });
    const { x } = field.you;

    playSteps(field, 10);

    expect(field.you).toMatchObject({ x, lastX: x });
  });

  it.each([
    ["left", -1, 0.5],
    ["right", 1, 8.5],
  ] as const)("ends half a width from the %s wall", (_, way, x) => {
    const field = fieldFrom(["....@...."]);

    playSteps(field, stepsIn(1000), { way });

    expect(field.you.x).toBe(x);
  });

  it("ends beside a napper, a width from its middle", () => {
    const field = fieldFrom(["s...@..d."]);

    playSteps(field, stepsIn(400), { way: 1 });

    expect(field.you.x).toBe(6.5);
  });

  it("goes half as fast while you are drowsy", () => {
    const field = fieldFrom(["....@...."]);
    field.you.drowsy = stepsIn(1000);

    playSteps(field, stepsIn(500), { way: 1 });

    expect(field.you.x).toBeCloseTo(6, 10);
  });

  it.each([
    ["left", 2.75, 3.5],
    ["right", 6.25, 5.5],
  ])(
    "goes to a place at your %s at the same pace, and stays there",
    (_, to, partway) => {
      const field = fieldFrom(["....@...."]);
      playSteps(field, 10, { to });
      const onTheWay = field.you.x;

      playSteps(field, 30, { to });

      expect([onTheWay, field.you.x, field.you.lastX]).toEqual([
        expect.closeTo(partway, 10),
        expect.closeTo(to, 10),
        field.you.x,
      ]);
    },
  );

  it("goes to a place no slower as it comes near while you are drowsy", () => {
    const field = fieldFrom(["....@...."]);
    field.you.drowsy = stepsIn(1000);

    playSteps(field, 1, { to: 4.57 });

    expect(field.you.x).toBeCloseTo(4.55, 10);
  });

  it("goes the way held rather than to a place", () => {
    const field = fieldFrom(["....@...."]);

    playSteps(field, 10, { way: -1, to: 8 });

    expect(field.you.x).toBeCloseTo(3.5, 10);
  });

  it("adds up how far you slid, both ways", () => {
    const field = fieldFrom(["....@...."]);
    playSteps(field, 10, { way: 1 });

    playSteps(field, 15, { way: -1 });

    expect(field.tally.slid).toBeCloseTo(2.5, 10);
  });
});

describe("roomFor", () => {
  it.each([
    ["the walls", "....@....", { left: 0.5, right: 8.5 }],
    ["the nappers nearest you", "s.s.@.t.s", { left: 3.5, right: 5.5 }],
  ])("is between %s", (_, rug, room) => {
    expect(roomFor(fieldFrom([rug]))).toEqual(room);
  });

  it("is between the nearest nappers, whichever landed first", () => {
    const field = fieldFrom(["s.s.@.t.s"]);
    field.rug.reverse();

    expect(roomFor(field)).toEqual({ left: 3.5, right: 5.5 });
  });
});

describe("slideYou", () => {
  it.each([
    ["a wall at your left", "@........", { way: -1 }, -1],
    ["a wall at your right", "........@", { way: 1 }, 1],
    ["a napper at your left", "...s@....", { way: -1 }, -1],
    ["a napper at your right", "....@s...", { way: 1 }, 1],
    ["a napper short of the place you go to", "....@s...", { to: 4.51 }, 1],
    ["nothing", "....@....", { way: 1 }, 0],
    ["nothing, though you touch a napper and stay", "....@s...", {}, 0],
  ] as const)("says which way you were stopped by %s", (_, rug, steer, way) => {
    const field = fieldFrom([rug]);
    Object.assign(field.steer, STILL, steer);

    expect(slideYou(field, false)).toBe(way);
  });

  it("says you weren't stopped where you stay, a last bit too near a napper", () => {
    const field = fieldFrom(["....@s..."]);
    field.you.x = 4.500000000000001;

    expect(slideYou(field, false)).toBe(0);
  });

  it("leaves you at the left end of a room a last bit less than none", () => {
    const field = fieldFrom(["....@s..."]);
    field.rug.push({ id: 9, kind: "light", x: 3.500000000000001, pushed: 0 });

    slideYou(field, false);

    expect(field.you.x).toBe(4.500000000000001);
  });
});
