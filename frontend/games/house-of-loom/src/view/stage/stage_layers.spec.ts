import { designPart } from "../../testing/design_files";
import { STAGE_LAYERS } from "./stage_layers";

/** Describes a function of the design's that draws part of the stage, and what each layer of it is drawn by there, back to front. */
interface Drawn {
  readonly file: string;
  readonly from: string;
  readonly layers: readonly (readonly [layer: string, drawnBy: string])[];
}

/** The fuzzball and what it wears, as look.mjs's dollSvg() draws them. */
const DOLL: Drawn = {
  file: "art/look.mjs",
  from: "export function dollSvg(",
  layers: [
    ["seatBehind", 'worn("seat", "behind")'],
    ["neckBehind", 'worn("neck", "behind")'],
    ["fur", "fur +"],
    ["neck", 'worn("neck", "draw")'],
    ["eyes", "eyes(pose.face"],
    ["face", 'worn("face", "draw")'],
    ["glasses", 'worn("glasses", "draw")'],
    ["hat", 'worn("hat", "draw")'],
    ["clingers", "clung +"],
    ["sparks", "sparks("],
    ["seat", 'worn("seat", "draw")'],
  ],
};

/** The stage, as look.mjs's stageSvg() draws it, the fuzzball drawn by dollSvg(). */
const STAGE: Drawn = {
  file: "art/look.mjs",
  from: "export function stageSvg(",
  layers: [
    ["behind", "behind +"],
    ["roomEffects", "options.roomFx"],
    ["shadow", "oval("],
    ["doll", "dollSvg(look, palette, pose)"],
    ["soak", "+ wipe +"],
    ["effects", "options.fx"],
  ],
};

/** The stage with what the sketch's screen draws over it. */
const SCREEN: Drawn = {
  file: "sketch/room/screen.mjs",
  from: "function drawStage(",
  layers: [
    ["stage", "stageSvg(look, p, pose"],
    ["flash", "if (frame?.flash)"],
    ["flying", "if (frame?.flying)"],
  ],
};

/** Returns where in its function each layer of a drawing is drawn. */
function placesOf({ file, from, layers }: Drawn): readonly number[] {
  const drawing = designPart(file, from, "}");
  return layers.map(([, drawnBy]) => drawing.indexOf(drawnBy));
}

/** Returns the layers of a drawing, a layer drawn by another drawing as that drawing's. */
function layersOf(
  drawn: Drawn,
  inner: Readonly<Record<string, Drawn>>,
): readonly string[] {
  return drawn.layers.flatMap(([layer]) => {
    const drawing = inner[layer];
    return drawing === undefined ? [layer] : layersOf(drawing, inner);
  });
}

describe("STAGE_LAYERS", () => {
  it("lays the stage back to front as the design draws it", () => {
    expect(STAGE_LAYERS).toEqual(
      layersOf(SCREEN, { stage: STAGE, doll: DOLL }),
    );
  });

  it.each([
    ["dollSvg()", DOLL],
    ["stageSvg()", STAGE],
    ["the sketch's drawStage()", SCREEN],
  ])("holds each layer %s draws in the order it draws them", (_, drawn) => {
    const places = placesOf(drawn);

    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(Math.min(...places)).toBeGreaterThan(0);
  });
});
