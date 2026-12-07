import { NO_INSETS } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import { fieldMetrics, fieldShape } from "../../view/field_metrics";
import { FIRST_SHAPE, RoomShape, isSameShape } from "./room_shape";

const TALL: Viewport = {
  width: 900,
  height: 2400,
  pixelRatio: 1,
  insets: NO_INSETS,
};

const HIDDEN: Viewport = { ...TALL, width: 0, height: 0 };

describe("RoomShape", () => {
  it("starts on FIRST_SHAPE with no layout metrics", () => {
    const room = new RoomShape();

    expect({
      shape: room.shape(),
      depth: room.depth,
      metrics: room.metrics(),
    }).toEqual({
      shape: FIRST_SHAPE,
      depth: FIRST_SHAPE.depth,
      metrics: null,
    });
  });

  it("ignores a viewport with no room", () => {
    const room = new RoomShape();

    const changed = room.setRoom(HIDDEN, null);

    expect([changed, room.depth]).toEqual([false, FIRST_SHAPE.depth]);
  });

  it("updates the room's depth on a new viewport without publishing until takeRoom", () => {
    const room = new RoomShape();
    const expected = fieldShape(TALL);

    const changed = room.setRoom(TALL, null);
    const beforeTake = room.shape();
    room.takeRoom();

    expect({
      changed,
      depth: room.depth,
      beforeTake,
      afterTake: room.shape(),
    }).toEqual({
      changed: true,
      depth: expected.depth,
      beforeTake: FIRST_SHAPE,
      afterTake: expected,
    });
  });

  it("reports no change for a viewport that yields the same shape", () => {
    const room = new RoomShape();
    room.setRoom(TALL, null);

    expect(room.setRoom({ ...TALL, width: TALL.width + 1 }, null)).toBe(false);
  });

  it("ignores reshape before a canvas is known", () => {
    const room = new RoomShape();

    expect([room.reshape(15), room.depth]).toEqual([false, FIRST_SHAPE.depth]);
  });

  it("applies and clears a debug depth override once a canvas is known", () => {
    const room = new RoomShape();
    room.setRoom(TALL, null);

    const overridden = room.reshape(15);
    const overriddenDepth = room.depth;
    const restored = room.reshape(null);

    expect([overridden, overriddenDepth, restored, room.depth]).toEqual([
      true,
      15,
      true,
      fieldShape(TALL).depth,
    ]);
  });

  it("records scene layout metrics", () => {
    const room = new RoomShape();
    const metrics = fieldMetrics(TALL, fieldShape(TALL));

    room.onLayout(metrics);

    expect(room.metrics()).toBe(metrics);
  });
});

describe("isSameShape", () => {
  it("distinguishes shapes that differ in any field", () => {
    const base = fieldShape(TALL);

    expect([
      isSameShape(base, { ...base }),
      isSameShape(base, { ...base, unit: base.unit + 1 }),
      isSameShape(base, { ...base, depth: base.depth - 1 }),
      isSameShape(base, { ...base, band: base.band + 0.1 }),
      isSameShape(base, { ...base, lintel: base.lintel + 0.1 }),
      isSameShape(base, { ...base, panels: !base.panels }),
      isSameShape(base, { ...base, pixelRatio: 2 }),
    ]).toEqual([true, false, false, false, false, false, false]);
  });
});
