import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordingPrinter } from "@fz/dev/script";
import { SOUNDS as VIEW_SOUNDS } from "../src/view/effects";
import { SOUNDS, SOUNDS_DIR, buildSounds } from "./build-sounds.mjs";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

/** Creates a temporary directory cleaned up after the test finishes. */
async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "snake-sounds-"));
  tempDirs.push(dir);
  return dir;
}

describe("build-sounds", () => {
  it("defines the sounds the view plays, in order", () => {
    expect(SOUNDS.map((sound) => sound.name)).toEqual(VIEW_SOUNDS);
  });

  it("writes the same sound sprite and spritemap committed in src/scene/sounds", async () => {
    const dir = await makeTempDir();
    const printer = recordingPrinter();

    const sprite = await buildSounds(dir, printer);

    const [builtWav, builtJson, committedWav, committedJson] =
      await Promise.all([
        readFile(join(dir, "sounds.wav")),
        readFile(join(dir, "sounds.json"), "utf8"),
        readFile(join(SOUNDS_DIR, "sounds.wav")),
        readFile(join(SOUNDS_DIR, "sounds.json"), "utf8"),
      ]);
    expect(builtWav.equals(committedWav)).toBe(true);
    expect(builtJson).toBe(committedJson);
    expect(printer.err).toEqual([]);
    expect(printer.out).toEqual([
      `Wrote ${SOUNDS.length} sounds, ${sprite.seconds.toFixed(2)} s, ${sprite.wav.length} bytes.`,
    ]);
  });
});
