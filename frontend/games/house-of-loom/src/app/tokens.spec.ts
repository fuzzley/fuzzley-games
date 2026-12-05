import { TestBed } from "@angular/core/testing";
import { CHUNKS } from "../testing/chunks_at_hand";

describe("the game's tokens", () => {
  it.each(CHUNKS)(
    "load %s by default, as provideChunksAtHand() does at once",
    async (_, load, loaded) => {
      await expect(TestBed.inject(load)()).resolves.toBe(loaded);
    },
  );
});
