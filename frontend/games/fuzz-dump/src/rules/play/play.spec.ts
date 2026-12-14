import type { PlayEvent } from "./events";
import type { FieldSteer } from "./field";
import { startPlay } from "./play";

/** A frame's steering that asks nothing. */
const NO_COMMANDS: FieldSteer = { commands: [] };

describe("FuzzDumpPlay", () => {
  it("moves the field on a step for each millisecond a frame takes", () => {
    const play = startPlay(1);

    play.advance(40, NO_COMMANDS, () => undefined);
    play.advance(25, NO_COMMANDS, () => undefined);

    expect(play.field.now).toBe(65);
  });

  it("hands on each of the field's events once, oldest first", () => {
    const play = startPlay(1);
    const heard: PlayEvent[] = [];
    const hear = ({ event }: { event: PlayEvent }): void => {
      heard.push(event);
    };
    play.field.events.add({ type: "moved", by: 1 });
    play.field.events.add({ type: "refused" });

    play.advance(16, NO_COMMANDS, hear);
    play.advance(16, NO_COMMANDS, hear);

    expect(heard).toEqual([{ type: "moved", by: 1 }, { type: "refused" }]);
  });

  it("begins at the game's first step, the pile at rest", () => {
    const { field } = startPlay(1);

    expect({ now: field.now, busyUntil: field.busyUntil }).toEqual({
      now: 0,
      busyUntil: 0,
    });
  });
});
