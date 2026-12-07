import { TOUCH_STEERINGS, isTouchSteering } from "./touch_steering";

describe("isTouchSteering", () => {
  it.each(TOUCH_STEERINGS)("knows %s", (steering) => {
    expect(isTouchSteering(steering)).toBe(true);
  });

  it.each(["swipe", "", 1, null])("refuses %j", (value) => {
    expect(isTouchSteering(value)).toBe(false);
  });
});
