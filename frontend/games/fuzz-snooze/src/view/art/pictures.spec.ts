import { FRAMES } from "./frame_names";
import { PICTURE_FRAMES } from "./pictures";

describe("PICTURE_FRAMES", () => {
  it("names a frame of its own for each kind of sleeper and for you, none of them the scene's", () => {
    const pictures = [
      ...Object.values(PICTURE_FRAMES.sleepers),
      PICTURE_FRAMES.you,
    ];

    expect(new Set([...FRAMES, ...pictures]).size).toBe(FRAMES.length + 6);
  });
});
