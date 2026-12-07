import type { EventLog } from "@fz/core/event_log";
import { cacheSounds } from "@fz/phaser/testing";
import { Sound } from "phaser";
import type { MockInstance } from "vitest";
import type { FlightEvent } from "../rules/flight/events";
import type { Cue } from "../view/effects/effects";
import { SOUNDS, type SoundName } from "../view/effects/sounds";
import type { LoggedBeat, LoggedEvent } from "../view/run_state";
import { SOUNDS_KEY } from "./rickashay_scene";
import spritemap from "./sounds/sounds.json";
import {
  type Board,
  type FakeShell,
  beatLog,
  eventLog,
  logBeat,
  startBoard,
  turnAt,
} from "./testing/scene_harness";

/** A strike of the plain round's tough brick. */
const STRIKE: FlightEvent = {
  kind: "strike",
  at: 1,
  cell: 8,
  took: 1,
  broke: false,
  rally: 1,
};

/** Writes an event to a log, calling for some sounds and no flourish. */
function logSounds(
  log: EventLog<LoggedEvent>,
  event: FlightEvent,
  ...sounds: Cue[]
): void {
  const record = log.next();
  record.event = event;
  record.effects = { flourishes: [], sounds };
}

/** Runs the scene with the view's logs of events and beats, and spies on the sounds it plays from the next frame. */
async function startHearing(
  setUp: (shell: FakeShell) => void = () => undefined,
): Promise<
  Board & {
    events: EventLog<LoggedEvent>;
    beats: EventLog<LoggedBeat>;
    played: MockInstance<(name: SoundName, detune: number) => void>;
  }
> {
  const events = eventLog();
  const beats = beatLog();
  const board = await startBoard((shell) => {
    shell.show({ events, beats });
    setUp(shell);
  });
  const played = vi.spyOn(board.scene.sounds, "playRisen");
  return { ...board, events, beats, played };
}

describe("RickashayScene sounds", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("are the view's, in the sprite's order", () => {
    expect(Object.keys(spritemap.spritemap)).toEqual(SOUNDS);
  });

  it("can be heard while the player wants them", async () => {
    const { scene } = await startBoard();

    expect(scene.sound.mute).toBe(false);
  });

  it("are muted while the player wants none", async () => {
    const { shell, run, scene } = await startBoard();

    shell.wantsSound = false;
    run.advance(16);

    expect(scene.sound.mute).toBe(true);
  });

  it("leave the field drawn where they can't be loaded", async () => {
    const { run, scene } = await startBoard();

    expect({ loaded: scene.sounds.loaded, ready: run.ready }).toEqual({
      loaded: false,
      ready: true,
    });
  });

  it("play each sound the frame's events call for once, at the most it rose, in the sprite's order", async () => {
    const { events, run, played } = await startHearing();

    logSounds(events, STRIKE, { sound: "strike", detune: 500 });
    logSounds(events, STRIKE, { sound: "strike", detune: 300 });
    logSounds(events, turnAt(0.5, 3), { sound: "knock", detune: 0 });
    run.advance(16);

    expect(played.mock.calls).toEqual([
      ["knock", 0],
      ["strike", 500],
    ]);
  });

  it("reach the sprite, each risen as it calls for", async () => {
    const { scene, events, run } = await startHearing();
    cacheSounds(scene, SOUNDS_KEY);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    logSounds(events, STRIKE, { sound: "strike", detune: 300 });
    run.advance(16);

    expect(play.mock.calls).toEqual([["strike", { detune: 300 }]]);
  });

  it("play each sound a beat calls for", async () => {
    const { beats, run, played } = await startHearing();

    logBeat(beats, "cleared");
    logBeat(beats, "release");
    run.advance(16);

    expect(played.mock.calls).toEqual([
      ["release", 0],
      ["chime", 0],
    ]);
  });

  it("play where motion isn't welcome", async () => {
    const { events, beats, run, played } = await startHearing((each) => {
      each.welcomesMotion = false;
    });

    logSounds(events, turnAt(0.5, 3), { sound: "knock", detune: 0 });
    logBeat(beats, "lost");
    run.advance(16);

    expect(played.mock.calls).toEqual([
      ["knock", 0],
      ["lost", 0],
    ]);
  });

  it("play once each, not again in the frames after", async () => {
    const { beats, run, played } = await startHearing();

    logBeat(beats, "step");
    run.advance(48, 16);

    expect(played.mock.calls).toEqual([["step", 0]]);
  });

  it("leave unplayed what the view's logs held before the scene met them", async () => {
    const events = eventLog();
    logSounds(events, STRIKE, { sound: "strike", detune: 0 });
    const { run, scene } = await startBoard((shell) => {
      shell.show({ events });
    });
    const played = vi.spyOn(scene.sounds, "playRisen");

    run.advance(16);

    expect(played).not.toHaveBeenCalled();
  });
});
