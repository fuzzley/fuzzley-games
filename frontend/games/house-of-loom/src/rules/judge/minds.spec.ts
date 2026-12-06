import { MINDS, ROOM_MINDS } from "./minds";

describe("MINDS", () => {
  it("lists the 6 kinds of a look's wish a fuzzball minds seeing broken", () => {
    expect(MINDS).toEqual([
      "notStyle",
      "notDye",
      "notCharge",
      "bare",
      "atMost",
      "only",
    ]);
  });
});

describe("ROOM_MINDS", () => {
  it("lists the 2 room wishes a guest minds seeing broken", () => {
    expect(ROOM_MINDS).toEqual(["noStyle", "bare"]);
  });
});
