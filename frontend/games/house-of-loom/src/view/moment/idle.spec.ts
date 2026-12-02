import { FEEL } from "./feel";
import { idleAt } from "./idle";
import { frameFor } from "./sample";

describe("idleAt", () => {
  it("breathes every 3,200 ms, swelling 1.2% a quarter of the way through", () => {
    const frame = idleAt(800, FEEL, "full", frameFor());

    expect(frame.body.squash).toBeCloseTo(1.012, 12);
  });

  it("is back where it started a breath later", () => {
    const frame = idleAt(3200, FEEL, "full", frameFor());

    expect(frame.body.squash).toBeCloseTo(1, 12);
  });

  it.each([4250, 4600 + 4250, 9 * 4600 + 4330])(
    "blinks for 140 ms, 4,200 into each 4,600: at %i",
    (ms) => {
      expect(idleAt(ms, FEEL, "full", frameFor()).face).toBe("blink");
    },
  );

  it.each([4200, 4341, 4600 + 100])(
    "looks ahead with its eyes open between blinks: at %i",
    (ms) => {
      expect(idleAt(ms, FEEL, "full", frameFor()).face).toBe("rest");
    },
  );

  it.each([4600 + 1501, 4600 + 2599, 4 * 4600 + 2000])(
    "glances aside, 4 across and 1 down, in the second of every 3 whiles between blinks: at %i",
    (ms) => {
      const frame = idleAt(ms, FEEL, "full", frameFor());

      expect([frame.gazeX, frame.gazeY]).toEqual([4, 1]);
    },
  );

  it.each([2000, 4600 + 1500, 4600 + 2600, 2 * 4600 + 2000])(
    "looks ahead the rest of the time: at %i",
    (ms) => {
      const frame = idleAt(ms, FEEL, "full", frameFor());

      expect([frame.gazeX, frame.gazeY]).toEqual([0, 0]);
    },
  );

  it("writes into the records it is handed", () => {
    const frame = frameFor();
    const body = frame.body;

    const idle = idleAt(800, FEEL, "full", frame);

    expect(idle).toBe(frame);
    expect(idle.body).toBe(body);
  });
});

describe("idleAt with Less motion", () => {
  it("stops the breath", () => {
    expect(idleAt(800, FEEL, "less", frameFor()).body.squash).toBe(1);
  });

  it("still blinks", () => {
    expect(idleAt(4250, FEEL, "less", frameFor()).face).toBe("blink");
  });

  it("still glances aside", () => {
    expect(idleAt(6101, FEEL, "less", frameFor()).gazeX).toBe(4);
  });
});
