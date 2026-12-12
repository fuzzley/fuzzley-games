import {
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThing,
  type RoomThingId,
} from "../../../rules/catalog/room_things";
import { referencePalette } from "../../../testing/reference_palette";
import { canonicalDigest } from "../../../testing/digest";
import ART_MARKS from "../../../testing/fixtures/art_marks.json";
import { portMarks } from "../../../testing/svg_marks";
import { lightCast, lightOf } from "./lights";
import { ROOM_ART } from "./room_art";

/** The things a tap lights, in the catalog's order. */
const LAMPS = [
  "pendant",
  "paperLantern",
  "chandelier",
  "floorLamp",
  "jackLantern",
] as const satisfies readonly RoomThingId[];

/** Each thing a tap lights, lit in each reference palette mode. */
const CASES = LAMPS.flatMap((id) =>
  (["dark", "light"] as const).map((mode) => [id, mode] as const),
);

/** Returns a room thing as the catalog lists it, whatever its id. */
function thingOf(id: RoomThingId): RoomThing {
  return ROOM_THINGS[id];
}

describe("lightOf", () => {
  it.each(CASES)(
    "casts the light of a lit %s behind it on the %s palette matching its pinned marks",
    (id, mode) => {
      const palette = referencePalette(mode);
      const { dye, answer } = thingOf(id);
      const drawing = ROOM_ART[id];

      const light = lightOf(drawing.view, answer?.light, palette);

      expect(
        canonicalDigest([
          ...portMarks(light),
          ...portMarks(drawing.draw(palette.dyes[dye], palette)),
        ]),
      ).toBe(ART_MARKS.lights[id][mode]);
    },
  );

  it("casts no light from a thing that has none to cast", () => {
    const palette = referencePalette("dark");
    const { answer } = thingOf("sofa");

    const light = lightOf(ROOM_ART.sofa.view, answer?.light, palette);

    expect(light).toEqual([]);
  });

  it("is held for every thing whose answer gives it a light", () => {
    const lit = ROOM_THING_IDS.filter(
      (id) => thingOf(id).answer?.light !== undefined,
    );

    expect(lit).toEqual(LAMPS);
  });
});

describe("lightCast", () => {
  it("is where a lit thing's light falls, as the catalog has it", () => {
    expect(lightCast({ id: "pendant", lit: true })).toEqual(
      thingOf("pendant").answer?.light,
    );
  });

  it("is none while the thing is unlit", () => {
    expect(lightCast({ id: "pendant" })).toBeUndefined();
  });

  it("is none from a lit thing that has no light to cast", () => {
    expect(lightCast({ id: "sofa", lit: true })).toBeUndefined();
  });
});
