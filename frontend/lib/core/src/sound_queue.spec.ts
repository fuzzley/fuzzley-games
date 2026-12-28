import { SoundQueue } from "./sound_queue";

describe("SoundQueue", () => {
  it("hands over the sounds asked for, in order, one asked for twice each time", () => {
    const sounds = new SoundQueue<"pause" | "count">();
    sounds.add("count");
    sounds.add("pause");
    sounds.add("count");

    expect(sounds.take()).toEqual(["count", "pause", "count"]);
  });

  it("hands each sound over once", () => {
    const sounds = new SoundQueue<"pause" | "count">();
    sounds.add("pause");
    sounds.take();
    sounds.add("count");

    expect(sounds.take()).toEqual(["count"]);
  });

  it("leaves a list it handed over as it was when more are asked for", () => {
    const sounds = new SoundQueue<"pause" | "count">();
    sounds.add("pause");
    const taken = sounds.take();

    sounds.add("count");

    expect(taken).toEqual(["pause"]);
  });

  it("hands over the same empty list each time where none were asked for", () => {
    const sounds = new SoundQueue<"pause">();
    sounds.add("pause");
    sounds.take();
    const none = sounds.take();

    expect(none).toEqual([]);
    expect(sounds.take()).toBe(none);
  });
});
