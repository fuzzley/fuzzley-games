import { threadStyle } from "./thread_style";

describe("threadStyle", () => {
  it("writes a thread's stitch, trim and wave as the custom properties a felt patch reads", () => {
    expect(
      threadStyle({ stitch: 0xea2066, felt: 0xb11e57, tint: 0x3a2030 }),
    ).toEqual({
      "--thread": "#ea2066",
      "--thread-felt": "#b11e57",
      "--thread-tint": "#3a2030",
    });
  });
});
