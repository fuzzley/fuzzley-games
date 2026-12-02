// The look's parts on the stage, each in its layer, as the design's
// stageSvg() and dollSvg() draw them: the backdrop, where no room stands
// behind the fuzzball, whose things room/room_parts.ts draws; the
// fuzzball's shadow on its ground; a seat's part behind it and its part in
// front; a cape's cloth behind the fur and the rest of it over; the face,
// the glasses and the hat; each clinger in its place in the fur; the
// sparks about Frizzy fur; and a thing in the air, where the moment flies
// it. Each is painted into a texture through the cache, at its palette and
// its layer's scale, and laid each frame from the moment's records.

import { itemAt } from "@fz/core/records";
import { dyeOf } from "@fz/dress-up/rules/slots";
import type { GameObjects, Scene } from "phaser";
import type { BackdropId } from "../rules/catalog/backdrops";
import type { RoomThing, RoomThingId } from "../rules/catalog/room_things";
import type { RoomId } from "../rules/catalog/rooms";
import type { SpotId } from "../rules/catalog/spots";
import { WARDROBE } from "../rules/catalog/wardrobe";
import type { Decor } from "../rules/house/decor";
import {
  CLING_SPOTS,
  type Clung,
  type Look,
  type Worn,
  isClung,
} from "../rules/look/look";
import type { ArtPalette } from "../view/art/art_palette";
import { backdropBehind } from "../view/art/backdrops";
import type { ThingDrawing } from "../view/art/drawing";
import { SPARK_PLACES, sparkStrength, sparks } from "../view/art/sparks";
import type { ThingArtId } from "../view/art/things";
import type { FeelTuning } from "../view/moment/feel";
import type { MomentFrame, PartFrame, Pivot } from "../view/moment/moment";
import { IN_THE_AIR } from "../view/moment/sample";
import {
  type PartPose,
  clungPose,
  poseRecord,
  shadowPose,
  shiftedPose,
  sparkPose,
} from "../view/stage/poses";
import { SEAT_DROP, shadowArt } from "../view/stage/stage_parts";
import type { StageLayers } from "./layers";
import { Part } from "./part";
import type { PartTextures } from "./textures";

/** Describes the house's drawings, and the dye each room thing comes in and how it answers a tap, its light among it, as the shell hands them once they have loaded. */
export interface RoomPictures {
  readonly drawings: Readonly<Record<RoomThingId, ThingDrawing>>;
  readonly catalog: Readonly<
    Record<RoomThingId, Pick<RoomThing, "dye" | "answer">>
  >;
}

/** Describes the drawings the stage shows what is worn and a room's things in: the wardrobe's, and the house's once they have loaded, or none before; a backdrop is drawn as the view's `backdropBehind()` has it. */
export interface StagePictures {
  readonly things: Readonly<Record<ThingArtId, ThingDrawing>>;
  readonly rooms: RoomPictures | undefined;
}

/** Describes what the look's parts are drawn from at a frame: records the scene writes over each frame. */
export interface PartsShown {
  /** The look the stage shows. */
  look: Look;
  /** What stands behind the fuzzball: a backdrop of the wardrobe's, or a room. */
  behind: BackdropId | Decor;
  /** The room of the house that stands behind the fuzzball, or null where a backdrop of the wardrobe's does. */
  room: RoomId | null;
  /** How each of the room's things turns and scales about, by its spot. */
  readonly pivots: Record<SpotId, Pivot>;
  /** The fur's charge. */
  charge: number;
  /** The look a new dye or pattern soaks up the fur as, and the height below which it shows, or none. */
  soak: MomentFrame["soak"];
  /** How far the sparks about Frizzy fur are turned, in degrees. */
  sparksTurn: number;
  palette: ArtPalette;
  pictures: StagePictures;
  feel: FeelTuning;
  /** How many device pixels a unit of the stage is, which the backdrop and a room's things are painted at. */
  stageScale: number;
  /** How many device pixels a unit of the fuzzball is, which it and what it wears are painted at. */
  dollScale: number;
}

/** Each slot whose thing is drawn in the body, in the order its layers lie. */
const BODY_SLOTS = [
  "neck",
  "face",
  "glasses",
  "hat",
] as const satisfies readonly string[];

/** A slot whose thing is drawn in the body, such as "hat". */
type BodySlot = (typeof BODY_SLOTS)[number];

/** The pose of a part laid as it is drawn, at the origin. */
export const AS_DRAWN: Readonly<PartPose> = poseRecord();

/** Returns a thing's drawing in the wardrobe's pictures. */
function drawingOf(pictures: StagePictures, thing: Worn): ThingDrawing {
  return pictures.things[thing.id];
}

/** Shows a thing worn in a slot: its part over the fur, and its part behind where it has one. */
class WornParts {
  readonly front: Part;
  readonly behind: Part | null;

  /** Makes the thing's parts, hidden, the one behind first, so it lies under the one over it where both share a layer. */
  constructor(
    scene: Scene,
    front: GameObjects.Container,
    behind: GameObjects.Container | null,
  ) {
    this.behind = behind === null ? null : new Part(scene, behind);
    this.front = new Part(scene, front);
  }

  /** Shows a thing, or hides both parts for none, its point the middle of its drawing's view, moved down by some units, where a frame shifts it. */
  draw(
    thing: Worn | undefined,
    shift: Readonly<PartFrame>,
    down: number,
    shown: Readonly<PartsShown>,
    textures: PartTextures,
    pose: PartPose,
  ): void {
    if (thing === undefined) {
      this.front.hide();
      this.behind?.hide();
      return;
    }
    const drawing = drawingOf(shown.pictures, thing);
    const [x, y] = drawing.view;
    shiftedPose(x, y + down, shift, pose);
    const scale = shown.dollScale;
    showThing(this.front, thing, "draw", drawing.draw, shown, textures, scale);
    this.front.show(x, y, pose);
    if (this.behind === null) return;
    if (drawing.behind === undefined) {
      this.behind.hide();
      return;
    }
    showThing(
      this.behind,
      thing,
      "behind",
      drawing.behind,
      shown,
      textures,
      scale,
    );
    this.behind.show(x, y, pose);
  }
}

/** Paints a part of a thing worn, where it must be, in its dye, at a scale: as many device pixels a unit as it is shown at at rest. */
function showThing(
  part: Part,
  thing: Worn,
  which: "draw" | "behind",
  draw: ThingDrawing["draw"],
  shown: Readonly<PartsShown>,
  textures: PartTextures,
  scale: number,
): void {
  const { palette } = shown;
  if (!part.needs(thing, palette, scale, textures)) return;
  const dye = dyeOf(thing, WARDROBE);
  part.paintedAs(
    textures.paint(`${thing.id}:${dye}:${which}`, palette, scale, () =>
      draw(palette.dyes[dye], palette),
    ),
    thing,
    palette,
    scale,
  );
}

/** Shows a clinger about its place in the fur, as a frame shifts it, at the size the feel draws clingers, painted at that size. */
function showClung(
  part: Part,
  clung: Clung,
  shift: Readonly<PartFrame>,
  shown: Readonly<PartsShown>,
  textures: PartTextures,
  pose: PartPose,
): void {
  const { pictures, feel, dollScale } = shown;
  const size = feel.clingerSize;
  showThing(
    part,
    clung,
    "draw",
    drawingOf(pictures, clung).draw,
    shown,
    textures,
    dollScale * size,
  );
  part.show(0, 0, clungPose(clung, shift, size, pose));
}

/**
 * Draws the look's parts in their layers each frame, from the records the
 * scene writes over: what it shows, and where the moment's records lay
 * each part. Its images are made as it is, one for each part a look can
 * show at once.
 */
export class LookParts {
  /** The backdrop of the wardrobe's. */
  readonly backdrop: Part;
  /** The fuzzball's shadow. */
  readonly shadow: Part;
  /** The seat's parts. */
  readonly seat: WornParts;
  /** The parts of the things worn in the body. */
  readonly worn: Readonly<Record<BodySlot, WornParts>>;
  /** A part for each place a clinger sticks, in the order they fill. */
  readonly clingers: readonly Part[];
  /** The parts of each thing that can be in the air at once. */
  readonly flying: readonly WornParts[];
  /** Each spark about Frizzy fur. */
  readonly sparks: readonly Part[];
  /** A pose written for each part as it is laid. */
  private readonly pose = poseRecord();

  /** Makes every part's image, hidden, in its layer. */
  constructor(scene: Scene, layers: StageLayers) {
    this.backdrop = new Part(scene, layers.behind);
    this.shadow = new Part(scene, layers.shadow);
    this.seat = new WornParts(scene, layers.seat, layers.seatBehind);
    this.worn = {
      neck: new WornParts(scene, layers.neck, layers.neckBehind),
      face: new WornParts(scene, layers.face, null),
      glasses: new WornParts(scene, layers.glasses, null),
      hat: new WornParts(scene, layers.hat, null),
    };
    this.clingers = CLING_SPOTS.map(() => new Part(scene, layers.clingers));
    this.sparks = SPARK_PLACES.map(() => new Part(scene, layers.sparks));
    this.flying = Array.from(
      { length: IN_THE_AIR },
      () => new WornParts(scene, layers.flying, layers.flying),
    );
  }

  /** Draws each part of the look the stage shows, where the frame lays it. */
  draw(
    shown: Readonly<PartsShown>,
    frame: Readonly<MomentFrame>,
    textures: PartTextures,
  ): void {
    const { look, palette, dollScale } = shown;
    const { pose } = this;
    this.drawBehind(shown, textures);
    const seated = look.seat !== undefined;
    if (this.shadow.needs(look, palette, dollScale, textures)) {
      this.shadow.paintedAs(
        textures.paint(`shadow:${String(seated)}`, palette, dollScale, () =>
          shadowArt(seated, palette.mode),
        ),
        look,
        palette,
        dollScale,
      );
    }
    this.shadow.show(0, 0, shadowPose(frame.body, seated, pose));
    this.seat.draw(
      look.seat,
      frame.worn.seat,
      SEAT_DROP,
      shown,
      textures,
      pose,
    );
    for (const slot of BODY_SLOTS) {
      this.worn[slot].draw(
        look[slot],
        frame.worn[slot],
        0,
        shown,
        textures,
        pose,
      );
    }
    this.drawClingers(shown, frame, textures);
    this.drawSparks(shown, textures);
    this.drawFlying(shown, frame, textures);
  }

  /** Draws the backdrop of the wardrobe's behind the fur's dye, as `backdropBehind()` has it, or hides it where a room stands behind the fuzzball. */
  private drawBehind(
    shown: Readonly<PartsShown>,
    textures: PartTextures,
  ): void {
    const { look, behind, palette, stageScale } = shown;
    if (typeof behind !== "string") {
      this.backdrop.hide();
      return;
    }
    if (this.backdrop.needs(look, palette, stageScale, textures)) {
      this.backdrop.paintedAs(
        textures.paint(
          `backdrop:${behind}:${look.dye}`,
          palette,
          stageScale,
          () => backdropBehind(behind, palette, palette.dyes[look.dye].main),
        ),
        look,
        palette,
        stageScale,
      );
    }
    this.backdrop.show(0, 0, AS_DRAWN);
  }

  /** Draws each clinger in its place in the fur, as the frame shifts it, and hides each place empty. */
  private drawClingers(
    shown: Readonly<PartsShown>,
    frame: Readonly<MomentFrame>,
    textures: PartTextures,
  ): void {
    const { look } = shown;
    for (let index = 0; index < this.clingers.length; index++) {
      const part = itemAt(this.clingers, index);
      const clung = look.clingers[index];
      if (clung === undefined) {
        part.hide();
        continue;
      }
      showClung(
        part,
        clung,
        itemAt(frame.clingers, index),
        shown,
        textures,
        this.pose,
      );
    }
  }

  /** Draws each thing in the air where the frame has it fly, a clinger about its place in the fur and anything else about the middle of its drawing's view, or hides it where none is. */
  private drawFlying(
    shown: Readonly<PartsShown>,
    frame: Readonly<MomentFrame>,
    textures: PartTextures,
  ): void {
    for (let index = 0; index < this.flying.length; index++) {
      const parts = itemAt(this.flying, index);
      const flying = itemAt(frame.flying, index);
      const { thing } = flying;
      if (thing === undefined || !isClung(thing)) {
        parts.draw(thing, flying, 0, shown, textures, this.pose);
        continue;
      }
      parts.behind?.hide();
      showClung(parts.front, thing, flying, shown, textures, this.pose);
    }
  }

  /**
   * Draws the sparks about the fur, as strong as its charge shows them,
   * each moved round the fuzzball's middle as far as they are turned to
   * flicker but never turned itself, as the design's sparks() lays them; or
   * hides them below that charge.
   */
  private drawSparks(
    shown: Readonly<PartsShown>,
    textures: PartTextures,
  ): void {
    const { palette, dollScale, charge, sparksTurn } = shown;
    const strength = sparkStrength(charge);
    for (let index = 0; index < this.sparks.length; index++) {
      const part = itemAt(this.sparks, index);
      if (strength <= 0) {
        part.hide();
        continue;
      }
      if (part.needs(palette, palette, dollScale, textures)) {
        part.paintedAs(
          textures.paint(`spark:${String(index)}`, palette, dollScale, () => [
            itemAt(sparks(palette), index),
          ]),
          palette,
          palette,
          dollScale,
        );
      }
      const [x, y] = itemAt(SPARK_PLACES, index);
      part.show(x, y, sparkPose(index, sparksTurn, strength, this.pose));
    }
  }
}
