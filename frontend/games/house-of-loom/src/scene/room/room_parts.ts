// A room on the stage, as the design's roomSvg() draws one, the fuzzball
// standing small in it or dressed before it: its things in their spots
// back to front, each painted into a texture of its own at the stage's
// scale in the inks the view gives it, so its walls and its floor deepen
// behind a pale thing or pale fur, and each laid about the point its
// moment turns and scales it about; and a lit lamp's light behind it, over
// every thing behind that, painted as the view's lightOf() casts it, which
// stays where it falls as the lamp swings, as the design draws it. Every
// texture of a room's is let go as the stage leaves the room, so a room
// left holds none of the stage's budget.

import { recordOf } from "@fz/core/records";
import type { Scene } from "phaser";
import type { RoomId } from "../../rules/catalog/rooms";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import type { Decor, Placed } from "../../rules/house/decor";
import type { DyeInks } from "../../view/art/art_palette";
import { lightCast, lightOf } from "../../view/art/room/lights";
import type { MomentFrame, PartFrame } from "../../view/moment/moment";
import { pivotOf, poseRecord, shiftedPose } from "../../view/stage/poses";
import { type RoomInking, inksOf } from "../../view/stage/room_inks";
import type { StageLayers } from "../layers";
import { Part } from "../part";
import { AS_DRAWN, type PartsShown, type RoomPictures } from "../parts";
import type { PartTextures } from "../textures";

/** How the name of every texture of a room's starts. */
export const ROOM_TEXTURES = "room:";

/** Describes a thing in a spot as it is painted: what it is, the inks it is drawn in, and the name its painting is kept by in the cache. */
interface Inked {
  readonly placed: Placed;
  readonly inks: DyeInks;
  readonly name: string;
}

/**
 * Draws the room that stands behind the fuzzball each frame, in the stage's
 * layer behind it, from the records the scene writes over: what the room
 * holds, and where the moment's records lay each of its things.
 *
 * Its images are made as it is, two for each spot: the light its thing
 * casts, then the thing.
 */
export class RoomParts {
  /** Each spot's thing, back to front. */
  readonly things: Readonly<Record<SpotId, Part>>;
  /** The light each spot's thing casts behind it while it is lit. */
  readonly lights: Readonly<Record<SpotId, Part>>;
  /** Each spot's thing as it is painted, written again as the room, its palette or the fur before it changes, or none where the spot holds nothing. */
  private readonly inked: Record<SpotId, Inked | undefined> = recordOf(
    SPOT_IDS,
    () => undefined,
  );
  /** What the room's things were last inked for, or null before they first were. */
  private inkedFor: RoomInking | null = null;
  /** A pose written for each thing as it is laid. */
  private readonly pose = poseRecord();
  /** The room of the house the stage last stood before, or null where it stood before none. */
  private room: RoomId | null = null;

  /** Makes each spot's images, hidden, in the layer behind the fuzzball, back to front: its light, then its thing over it. */
  constructor(scene: Scene, layers: StageLayers) {
    const parts = recordOf(SPOT_IDS, () => ({
      light: new Part(scene, layers.behind),
      thing: new Part(scene, layers.behind),
    }));
    this.lights = recordOf(SPOT_IDS, (spot) => parts[spot].light);
    this.things = recordOf(SPOT_IDS, (spot) => parts[spot].thing);
  }

  /** Draws the room standing behind the fuzzball, each thing where the frame lays it and each lit one's light, or hides it where a backdrop stands there or the house's drawings haven't loaded, having let go of the textures of a room the stage left. */
  draw(
    shown: Readonly<PartsShown>,
    frame: Readonly<MomentFrame>,
    textures: PartTextures,
  ): void {
    this.leave(shown.room, textures);
    const { behind } = shown;
    const { rooms } = shown.pictures;
    if (typeof behind === "string" || rooms === undefined) {
      for (const spot of SPOT_IDS) {
        this.lights[spot].hide();
        this.things[spot].hide();
      }
      return;
    }
    this.inkFor(behind, shown, rooms);
    for (const spot of SPOT_IDS) {
      this.drawLight(spot, behind[spot], shown, rooms, textures);
      this.drawThing(spot, shown, frame.spots[spot], rooms, textures);
    }
  }

  /** Lets go of every texture of a room's, what flies from its things too, where the stage has left the room it last stood before. */
  private leave(room: RoomId | null, textures: PartTextures): void {
    if (this.room !== null && room !== this.room) {
      textures.letGoOf(ROOM_TEXTURES);
    }
    this.room = room;
  }

  /** Works out the inks each of a room's things is drawn in, where the room, its palette, its things' dyes or the fur before it changed since they last were. */
  private inkFor(
    decor: Decor,
    shown: Readonly<PartsShown>,
    rooms: RoomPictures,
  ): void {
    const { palette, look } = shown;
    const dyes = rooms.catalog;
    const fur = palette.dyes[look.dye].main;
    const last = this.inkedFor;
    if (
      last?.decor === decor &&
      last.palette === palette &&
      last.dyes === dyes &&
      last.fur === fur
    ) {
      return;
    }
    const room: RoomInking = { decor, palette, dyes, fur };
    this.inkedFor = room;
    for (const spot of SPOT_IDS) {
      const placed = decor[spot];
      if (placed === undefined) {
        this.inked[spot] = undefined;
        continue;
      }
      const inks = inksOf(placed, spot, room);
      const { main, dark, light } = inks;
      this.inked[spot] = {
        placed,
        inks,
        name: `${ROOM_TEXTURES}${placed.id}:${String(main)}:${String(dark)}:${String(light)}`,
      };
    }
  }

  /** Draws the light a thing placed in a spot casts behind it while it is lit and has a light to cast, never moved as the thing is, or hides it. */
  private drawLight(
    spot: SpotId,
    placed: Placed | undefined,
    shown: Readonly<PartsShown>,
    rooms: RoomPictures,
    textures: PartTextures,
  ): void {
    const part = this.lights[spot];
    const light =
      placed === undefined ? undefined : lightCast(placed, rooms.catalog);
    if (placed === undefined || light === undefined) {
      part.hide();
      return;
    }
    const { palette, stageScale } = shown;
    const drawing = rooms.drawings[placed.id];
    if (part.needs(drawing, palette, stageScale, textures)) {
      part.paintedAs(
        textures.paint(
          `${ROOM_TEXTURES}light:${placed.id}`,
          palette,
          stageScale,
          () => lightOf(drawing.view, light, palette),
        ),
        drawing,
        palette,
        stageScale,
      );
    }
    part.show(0, 0, AS_DRAWN);
  }

  /** Draws a spot's thing about its pivot as a frame moves it, or hides the spot where it holds nothing. */
  private drawThing(
    spot: SpotId,
    shown: Readonly<PartsShown>,
    shift: Readonly<PartFrame>,
    rooms: RoomPictures,
    textures: PartTextures,
  ): void {
    const part = this.things[spot];
    const inked = this.inked[spot];
    if (inked === undefined) {
      part.hide();
      return;
    }
    const { palette, stageScale } = shown;
    const drawing = rooms.drawings[inked.placed.id];
    if (part.needs(inked, palette, stageScale, textures)) {
      part.paintedAs(
        textures.paint(inked.name, palette, stageScale, () =>
          drawing.draw(inked.inks, palette),
        ),
        inked,
        palette,
        stageScale,
      );
    }
    const [x] = drawing.view;
    const y = pivotOf(spot, shown.pivots[spot], drawing.view);
    part.show(x, y, shiftedPose(x, y, shift, this.pose));
  }
}
