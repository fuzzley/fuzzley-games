// @vitest-environment jsdom
import { type SoundLab, mountSoundLab } from "./sound_lab_page.ts";
import { installAudioHarness } from "../testing/fake_audio.ts";

/** Returns a minimal sound lab backed by a single sprite URL. */
function testLab(url: string): SoundLab<"hit"> {
  return {
    game: "Test Game",
    sprite: {
      url,
      spritemap: {
        spritemap: {
          hit: { start: 0, end: 0.05, loop: false },
        },
      },
    },
    sounds: [{ name: "hit", plays: "When the ball hits." }],
    scenes: [
      {
        name: "Bounce",
        what: "A single hit.",
        cues: [{ at: 0, sound: "hit" }],
      },
    ],
  };
}

describe("mountSoundLab", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("reports the HTTP status and URL without decoding when fetching the sprite fails", async () => {
    const harness = installAudioHarness(
      () => new Response("Not Found", { status: 404 }),
    );
    const host = document.createElement("div");

    mountSoundLab(testLab("/sounds/missing.ogg"), host);

    await vi.waitFor(() => {
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Couldn't load the sounds: HTTP 404 loading /sounds/missing.ogg",
      );
    });
    expect(harness.decodedCount()).toBe(0);
  });

  it("decodes the sprite and reports ready when fetching succeeds", async () => {
    const harness = installAudioHarness(
      () => new Response(new ArrayBuffer(8), { status: 200 }),
    );
    const host = document.createElement("div");

    mountSoundLab(testLab("/sounds/sprite.ogg"), host);

    await vi.waitFor(() => {
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Ready. Pick a scene.",
      );
    });
    expect(harness.decodedCount()).toBe(1);
  });
});
