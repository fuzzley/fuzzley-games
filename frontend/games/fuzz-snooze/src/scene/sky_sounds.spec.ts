import { cacheSounds } from "@fz/phaser/testing";
import { Sound } from "phaser";
import type { MockInstance } from "vitest";
import { builtField } from "../testing/built_field";
import { type Sky, runSky, stillShell } from "../testing/fake_shell";
import { PINNED_FEEL } from "../view/feel";
import type { SoundName } from "../view/sounds/sounds";
import { SOUND_SPRITE } from "./sky_sounds";

/** Describes the sky heard: the scene run for a shell, no frame of it drawn yet, and each sound its player is asked for, with how far it rose. */
interface Heard extends Sky {
  readonly played: MockInstance<(name: SoundName, detune: number) => void>;
}

/** Runs the scene for a shell of a still field, and hears what it plays from its first frame. */
async function startHearing(): Promise<Heard> {
  const sky = await runSky(stillShell());
  return { ...sky, played: vi.spyOn(sky.scene.sounds.player, "playRisen") };
}

/** Has a sleeper wake on the field in play. */
function wake({ shell }: Heard): void {
  shell.field.events.addWake({ x: 4, y: 9 }, "light", 10, "spark");
}

describe("the sounds", () => {
  it("play as an event calls for one, from the first frame on, as recorded", async () => {
    const heard = await startHearing();

    wake(heard);
    heard.run.advance(16);

    expect(heard.played.mock.calls).toEqual([["wake-1", 0]]);
  });

  it("climb with each wake soon after the last", async () => {
    const heard = await startHearing();

    wake(heard);
    heard.run.advance(16);
    wake(heard);
    heard.run.advance(16);

    expect(heard.played.mock.calls).toEqual([
      ["wake-1", 0],
      ["wake-2", 0],
    ]);
  });

  it("start again from the lowest note at a wake that comes later than the shell's feel has a run of them hold", async () => {
    const heard = await startHearing();
    heard.shell.tunedFeel = { ...PINNED_FEEL, ladderHoldsMs: 10 };

    wake(heard);
    heard.run.advance(16);
    wake(heard);
    heard.run.advance(16);

    expect(heard.played.mock.calls).toEqual([
      ["wake-1", 0],
      ["wake-1", 0],
    ]);
  });

  it("play one that several events of a frame call for once", async () => {
    const heard = await startHearing();
    const { events } = heard.shell.field;

    events.addPop({ x: 2, y: 5 });
    events.addPop({ x: 3, y: 5 });
    heard.run.advance(16);

    expect(heard.played.mock.calls).toEqual([["pop", 0]]);
  });

  it("play the shell's own as it asks for them", async () => {
    const { shell, run, played } = await startHearing();

    shell.cued.push("start");
    run.advance(16);

    expect(played.mock.calls).toEqual([["start", 0]]);
  });

  it("start from the lowest note of a run of wakes as another game begins", async () => {
    const heard = await startHearing();
    wake(heard);
    heard.run.advance(16);

    heard.shell.begin(builtField({ waiting: true }));
    wake(heard);
    heard.run.advance(16);

    expect(heard.played.mock.calls).toEqual([
      ["wake-1", 0],
      ["wake-1", 0],
    ]);
  });

  it("reach the sprite, once it has loaded", async () => {
    const heard = await startHearing();
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");
    onTestFinished(() => {
      play.mockRestore();
    });
    cacheSounds(heard.scene, SOUND_SPRITE.key);

    wake(heard);
    heard.run.advance(16);

    expect(play.mock.calls).toEqual([["wake-1", { detune: 0 }]]);
  });

  it("are muted while the player wants none", async () => {
    const { shell, run, scene } = await startHearing();
    run.advance(16);
    const muted = scene.sound.mute;

    shell.wantsSound = false;
    run.advance(16);

    expect([muted, scene.sound.mute]).toEqual([false, true]);
  });
});
