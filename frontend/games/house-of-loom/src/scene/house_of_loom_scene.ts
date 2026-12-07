import { recordOf } from "@fz/core/records";
import type { SceneSurroundings } from "@fz/phaser/host";
import { onFirstFrame, uniqueSceneKey } from "@fz/phaser/scene";
import { Scene } from "phaser";
import { SPOT_IDS } from "../rules/catalog/spots";
import { BARE } from "../rules/look/look";
import {
  type EffectsFrame,
  effectsAtRest,
  effectsFor,
  sampleEffects,
} from "../view/moment/effects";
import type { FeelTuning } from "../view/moment/feel";
import { idleAt } from "../view/moment/idle";
import type { Moment, MomentFrame } from "../view/moment/moment";
import { frameFor, sampleAt } from "../view/moment/sample";
import { behindOf, pivotIn, roomBehind } from "../view/stage/behind";
import {
  type PartPose,
  bodyPose,
  dollPose,
  poseRecord,
  stagePose,
} from "../view/stage/poses";
import type { StageView } from "../view/stage/stage_view";
import { StageEffects } from "./effects/stage_effects";
import { Eyes } from "./eyes";
import { FurTexture } from "./textures/fur_texture";
import {
  LAYER_FRAME_IDS,
  type LayerFrame,
  type StageLayers,
  layOut,
  makeLayers,
} from "./layers";
import { LookParts, type PartsShown, type StagePictures } from "./parts";
import { RoomEffects } from "./room/room_effects";
import { RoomParts } from "./room/room_parts";
import { StageSounds } from "./sounds/stage_sounds";
import { StageClip } from "./textures/stage_clip";
import { PartTextures, TEXTURE_BUDGET } from "./textures/textures";
import { Arrivals } from "./visits/arrivals";

/** What the scene asks of the shell, each a plain function it calls each frame. */
export interface HouseOfLoomSceneOptions {
  /** Returns what the stage shows at rest, its palette, whether the player asks for less motion, and where it lies on the canvas; the same value until any of it changes. */
  readonly view: () => StageView;
  /**
   * Returns the moment the stage plays, or null before the first: a new
   * value plays from the frame that meets it, a tap during a moment
   * playing the new one from there, and a value the frame has met plays on
   * until it is over, the stage then at rest.
   */
  readonly moment: () => Moment | null;
  /**
   * Returns the moment of a change that moved nothing on the stage, or null
   * before the first: a new value's sounds play from the frame that meets
   * it, beside the moment playing, which it leaves alone, and nothing of it
   * is drawn.
   */
  readonly aside: () => Moment | null;
  /** Returns the feel the moments were built at, which the fuzzball at rest and the effects are drawn by. */
  readonly feel: () => FeelTuning;
  /** Returns the drawings the stage shows: the wardrobe's, and the house's once they have loaded. */
  readonly pictures: () => StagePictures;
  /** Returns whether the player wants sound, as the Sound setting says. */
  readonly sound: () => boolean;
}

/**
 * Draws Liana's House of Loom's stage: keeps a clock, plays the moment the
 * shell hands it from the frame that meets it, sampling it at the clock
 * into the records it keeps, and, at rest, the fuzzball breathing, blinking
 * and glancing on the clock; plays the sounds of an aside the shell hands
 * it beside that moment, from the frame that meets it; draws what the
 * stage shows in its layers, back to front, each laid out where the
 * shell's layout puts the stage, each part painted into a texture of its
 * own and laid where the frame's records put it; and says it is ready once
 * it has drawn. It takes no input: every place a tap lands is a button of
 * the page's, laid over the canvas.
 */
export class HouseOfLoomScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;
  /** Where everything a moment moves stands at the frame: records made once, written over each frame. */
  readonly frame: MomentFrame = frameFor();
  /** The effects at the frame: records made once, written over each frame. */
  readonly effects: EffectsFrame = effectsFor();
  /** How long the scene has run, in milliseconds, by its frames. */
  private now = 0;
  /** The moment the stage plays, or null before the first. */
  private playing: Moment | null = null;
  /** When on the scene's clock the moment the stage plays started. */
  private startedMs = 0;
  /** The aside whose sounds play beside the moment, or null before the first. */
  private aside: Moment | null = null;
  /** When on the scene's clock the aside started. */
  private asideStartedMs = 0;
  /** Whether the frame's records stand where the moment playing left them, over, so they need no sampling again. */
  private sampledOver = false;
  /** Where each frame the layers lay their parts out in lies on the canvas. */
  private readonly frames: Readonly<Record<LayerFrame, PartPose>> = recordOf(
    LAYER_FRAME_IDS,
    poseRecord,
  );
  /** What the look's parts are drawn from: a record written over each frame. */
  private readonly shown: PartsShown;
  /** The stage's layers, back to front. */
  layers!: StageLayers;
  /** The textures the stage's parts are painted into. */
  partTextures!: PartTextures;
  /** Draws the look's parts. */
  parts!: LookParts;
  /** Draws the room that stands behind the fuzzball. */
  room!: RoomParts;
  /** Paints the fur and shows it. */
  fur!: FurTexture;
  /** Paints the eyes and shows them. */
  eyes!: Eyes;
  /** Draws the effects a moment spawns. */
  stageEffects!: StageEffects;
  /** Draws what flies from a room thing as it answers a tap. */
  roomEffects!: RoomEffects;
  /** Plays each moment's sounds. */
  sounds!: StageSounds;
  /** Keeps the stage inside its rounded square. */
  clip!: StageClip;
  /** Lets go of a fuzzball's textures as a visitor takes the stage from it. */
  private readonly arrivals = new Arrivals();

  constructor(
    private readonly options: HouseOfLoomSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("house-of-loom-scene");
    super(key);
    this.key = key;
    const view = options.view();
    this.shown = {
      look: BARE,
      behind: "plain",
      room: null,
      pivots: recordOf(SPOT_IDS, () => "middle" as const),
      charge: BARE.charge,
      soak: undefined,
      sparksTurn: 0,
      palette: view.palette,
      pictures: options.pictures(),
      feel: options.feel(),
      stageScale: 1,
      dollScale: 1,
    };
  }

  /** How far into the moment the stage plays the frame stands, in milliseconds. */
  get momentMs(): number {
    return this.now - this.startedMs;
  }

  /** How far into the aside the frame stands, in milliseconds. */
  get asideMs(): number {
    return this.now - this.asideStartedMs;
  }

  /** Whether the stage is at rest: no moment handed yet, or the last one over. */
  get resting(): boolean {
    return this.playing === null || this.frame.over;
  }

  /** Makes the stage's layers, its cache of textures and its parts, and says it is ready once it has drawn its first frame, which its first update samples and draws. */
  create(): void {
    this.layers = makeLayers(this);
    this.partTextures = new PartTextures(
      this,
      `${this.key}:part`,
      TEXTURE_BUDGET,
    );
    this.parts = new LookParts(this, this.layers);
    this.room = new RoomParts(this, this.layers);
    this.fur = new FurTexture(
      this,
      `${this.key}:fur`,
      this.layers.fur,
      this.partTextures,
    );
    this.eyes = new Eyes(
      this,
      `${this.key}:eyes`,
      this.layers.eyes,
      this.partTextures,
    );
    this.sounds = new StageSounds(this);
    this.stageEffects = new StageEffects(this, this.layers);
    this.roomEffects = new RoomEffects(this, this.layers);
    this.clip = new StageClip(
      this,
      `${this.key}:clip`,
      this.layers,
      this.partTextures,
    );
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /** Moves the clock on by the time the frame took, samples the frame from the moment the shell hands it, plays the sounds the moment and the aside cue by then, and draws it. */
  override update(_time: number, deltaMs: number): void {
    this.now += deltaMs;
    this.sample();
    this.meetAside();
    const { sounds, options, playing, aside } = this;
    sounds.play(options.sound(), playing, this.momentMs, aside, this.asideMs);
    this.draw();
  }

  /** Takes the aside the shell hands it, a new one from this frame. */
  private meetAside(): void {
    const aside = this.options.aside();
    if (aside === this.aside) return;
    this.aside = aside;
    this.asideStartedMs = this.now;
  }

  /**
   * Samples the moment the shell hands it at the clock into the frame's
   * records, a new one from this frame, until it is over; and at rest has
   * the fuzzball breathe, blink and glance, and the sparks about its fur
   * flicker, on the clock.
   */
  private sample(): void {
    const { options, frame, effects } = this;
    const moment = options.moment();
    const feel = options.feel();
    if (moment !== this.playing) {
      this.playing = moment;
      this.startedMs = this.now;
      this.sampledOver = false;
    }
    if (moment !== null && !this.sampledOver) {
      const ms = this.momentMs;
      sampleAt(moment, ms, frame);
      sampleEffects(moment, ms, feel, effects);
      this.sampledOver = frame.over;
    }
    if (this.resting) {
      const motion = options.view().lessMotion ? "less" : "full";
      idleAt(this.now, feel, motion, frame);
      effectsAtRest(this.now, feel, effects);
    }
  }

  /**
   * Draws what the stage shows, at rest the shell's view and in a moment
   * the moment's: clips the stage to where the shell's layout puts it,
   * lays each layer out in its frame, there and where the frame moves the
   * fuzzball's body, and has the look's parts and the room behind the
   * fuzzball drawn in them, painted at the layout's scale; and, as a
   * visitor takes the stage, lets go of what the one before it showed.
   */
  private draw(): void {
    const { options, frame, effects, shown, frames, playing } = this;
    const view = options.view();
    const { layout } = view;
    const resting = this.resting;
    const look = resting ? view.on.look : frame.look;
    shown.look = look;
    shown.behind = behindOf(view.on, look, resting ? undefined : frame.decor);
    shown.room = roomBehind(view.on, look);
    const moment = resting ? null : playing;
    for (const spot of SPOT_IDS) shown.pivots[spot] = pivotIn(moment, spot);
    shown.charge = resting ? look.charge : frame.charge;
    shown.soak = resting ? undefined : frame.soak;
    shown.sparksTurn = effects.sparksTurn;
    shown.palette = view.palette;
    shown.pictures = options.pictures();
    shown.feel = options.feel();
    shown.stageScale = layout.unit;
    shown.dollScale = layout.unit * layout.fuzzball.standing.scale;
    const seated = look.seat !== undefined;
    stagePose(layout, frames.stage);
    dollPose(layout, seated, frames.doll);
    bodyPose(layout, seated, frame.body, frames.body);
    this.clip.fit(layout);
    layOut(this.layers, frames);
    this.partTextures.nextFrame();
    this.parts.draw(shown, frame, this.partTextures);
    this.room.draw(shown, frame, this.partTextures);
    this.fur.draw(shown, frame);
    this.eyes.draw(shown, frame);
    this.stageEffects.draw(shown, effects, this.partTextures);
    this.roomEffects.draw(shown, effects, this.partTextures);
    this.arrivals.reach(playing, this.momentMs, this.partTextures);
  }
}

/** Returns what builds a House of Loom scene, for the canvas to show. */
export function makeHouseOfLoomScene(
  options: HouseOfLoomSceneOptions,
): (surroundings: SceneSurroundings) => HouseOfLoomScene {
  return (surroundings) => new HouseOfLoomScene(options, surroundings);
}
