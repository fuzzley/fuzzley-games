import type { SceneSurroundings } from "@fz/phaser/host";
import { onFirstFrame, uniqueSceneKey } from "@fz/phaser/scene";
import { Scene } from "phaser";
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
import type { StageView } from "../view/stage/stage_view";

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
  /** Returns the feel the moments were built at, which the fuzzball at rest and the effects are drawn by. */
  readonly feel: () => FeelTuning;
}

/**
 * Draws Liana's House of Loom's stage: keeps a clock, plays the moment the
 * shell hands it from the frame that meets it, sampling it at the clock
 * into the records it keeps, and, at rest, the fuzzball breathing, blinking
 * and glancing on the clock; and says it is ready once it has drawn. It
 * takes no input: every place a tap lands is a button of the page's, laid
 * over the canvas.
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
  /** Whether the frame's records stand where the moment playing left them, over, so they need no sampling again. */
  private sampledOver = false;

  constructor(
    private readonly options: HouseOfLoomSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("house-of-loom-scene");
    super(key);
    this.key = key;
  }

  /** How long the scene has run, in milliseconds, by its frames. */
  get nowMs(): number {
    return this.now;
  }

  /** How far into the moment the stage plays the frame stands, in milliseconds. */
  get momentMs(): number {
    return this.now - this.startedMs;
  }

  /** Whether the stage is at rest: no moment handed yet, or the last one over. */
  get resting(): boolean {
    return this.playing === null || this.frame.over;
  }

  /** Says it is ready once it has drawn its first frame, which its first update samples. */
  create(): void {
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /** Moves the clock on by the time the frame took, and samples the frame from the moment the shell hands it. */
  override update(_time: number, deltaMs: number): void {
    this.now += deltaMs;
    this.sample();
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
}

/** Returns what builds a House of Loom scene, for the canvas to show. */
export function makeHouseOfLoomScene(
  options: HouseOfLoomSceneOptions,
): (surroundings: SceneSurroundings) => HouseOfLoomScene {
  return (surroundings) => new HouseOfLoomScene(options, surroundings);
}
