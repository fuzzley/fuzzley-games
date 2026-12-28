import { eventsSince } from "@fz/core/testing";
import type { FieldEvent } from "../rules/field/events";
import {
  type Field,
  holdField,
  steerField,
  stepField,
} from "../rules/field/field";
import { type KeptGame, readSavedGame } from "../rules/run/saved_game";
import { stepsIn } from "../rules/stepper";
import { PINNED_TUNING } from "../rules/tuning";
import { STILL, type Steer } from "../rules/you/steer";
import { isStaticFull } from "../rules/you/static";
import { keptGame } from "./kept_games";
import type { ScriptMoment } from "./script_api";

/** Returns the game kept at a moment as a page takes it up from storage, its field held still. */
function takenUp(moment: ScriptMoment): KeptGame {
  const stored: unknown = JSON.parse(JSON.stringify(keptGame(moment)));
  const game = readSavedGame(stored, PINNED_TUNING);
  if (game === null) throw new Error("A page wouldn't take the game up.");
  holdField(game.field);
  return game;
}

/** Plays a field on for so many steps by one frame's steering, then with nothing held but what is held on, and returns what happened. */
function playOn(
  field: Field,
  steps: number,
  steer: Steer,
  heldOn: Steer = STILL,
): readonly FieldEvent[] {
  const events: FieldEvent[] = [];
  let heard = field.events.latest;
  for (let step = 0; step < steps; step++) {
    steerField(field, step === 0 ? steer : heldOn);
    stepField(field);
    events.push(...eventsSince(field.events, heard));
    heard = field.events.latest;
  }
  return events;
}

describe("keptGame()", () => {
  it.each<ScriptMoment>(["landing", "jolt"])(
    "keeps a game at %s that counts for the records",
    (moment) => {
      expect(takenUp(moment).marks).toEqual({ tuned: false, reported: false });
    },
  );

  it("keeps one a sleeper lands in within a second, though Space is held", () => {
    const { field } = takenUp("landing");
    const sparking = { ...STILL, sparks: true };

    playOn(field, stepsIn(1000), sparking, sparking);

    expect([field.over, field.wave]).toEqual([true, 24]);
  });

  it("keeps one with 18 still asleep over you, and a full jolt that wakes 6 light ones", () => {
    const { field } = takenUp("jolt");
    const before = {
      asleep: field.flock?.sleepers.length,
      full: isStaticFull(field),
      sparks: field.sparks.length,
    };

    const woken = playOn(field, stepsIn(500), { ...STILL, jolt: true })
      .filter(({ kind }) => kind === "wake")
      .filter(({ sleeper }) => sleeper === "light");

    expect({ ...before, woken: woken.length }).toEqual({
      asleep: 18,
      full: true,
      sparks: 0,
      woken: 6,
    });
  });
});
