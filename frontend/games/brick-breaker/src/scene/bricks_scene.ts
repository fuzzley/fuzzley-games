import { isShortcut } from "@fz/core/keys";
import { recordOf } from "@fz/core/records";
import type { SceneSurroundings } from "@fz/phaser/host";
import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import {
  canvasChanged,
  onFirstFrame,
  onKeyDown,
  onKeyUp,
  onPlayerAway,
  picturesWhenAsked,
  retakeFrames,
  uniqueSceneKey,
  viewportOf,
} from "@fz/phaser/scene";
import { SpritePlayer } from "@fz/phaser/sound";
import { type GameObjects, Input, Scene } from "phaser";
import { cellMiddleX, cellMiddleY } from "../rules/grid";
import type { Place } from "../rules/levels/levels";
import { PICTURE_FRAMES, type Pictures, ballFrame } from "../view/art/art";
import { brickColor } from "../view/colors/brick_colors";
import type { BricksPalette } from "../view/colors/palette";
import {
  CHIME,
  DelayedSound,
  type EventEffects,
  type Flourish,
  type SoundName,
  createFrameSounds,
  detuneOf,
  effectsOf,
  flourishesOf,
  soundDelayOf,
} from "../view/effects/effects";
import { flourishTime, isHolding } from "../view/effects/flourish";
import { type FieldMetrics, fieldMetrics } from "../view/field/field_metrics";
import type { FieldEvent, FieldFrame, FieldView } from "../view/field/frame";
import { LAYERS, type Layer } from "../view/field/layers";
import { type FieldCommand, commandOfKey } from "../view/steering/controls";
import {
  MOST_FINGERS,
  type PlayerSteer,
  Steering,
  waitingAim,
} from "../view/steering/steering";
import type { TouchSteering } from "../view/steering/touch_steering";
import { ATLAS, bakeBricksAtlas } from "./atlas";
import { BallPainter } from "./painters/ball_painter";
import { BoltPainter } from "./painters/bolt_painter";
import { BrickPainter } from "./painters/brick_painter";
import { CapsulePainter } from "./painters/capsule_painter";
import { EffectsPainter } from "./painters/effects_painter";
import { FieldPainter } from "./painters/field_painter";
import { GlowPainter } from "./painters/glow_painter";
import { GuidePainter } from "./painters/guide_painter";
import { PaddlePainter } from "./painters/paddle_painter";
import type { PaintContext, Painter } from "./painters/painter";
import { PlacePainter } from "./painters/place_painter";
import { StreakPainter } from "./painters/streak_painter";
import { TagPainter } from "./painters/tag_painter";
import { TailPainter } from "./painters/tail_painter";
import spritemap from "./sounds/sounds.json";
import spriteUrl from "./sounds/sounds.wav?url";

/** What the scene asks of the shell, and tells it. */
export interface BricksSceneOptions {
  /**
   * Moves the game on by the time a frame took, the paddle steered and the
   * serve aimed as the player steers and aims them, and whether the serve's
   * guide shows with them.
   */
  readonly tick: (deltaMs: number, steer: Readonly<PlayerSteer>) => void;
  /** Returns the field to draw, as the game now stands. */
  readonly frame: () => FieldFrame;
  /** Returns the colors to draw in; a new value repaints the field. */
  readonly palette: () => BricksPalette;
  /** Returns whether the player welcomes motion. */
  readonly motion: () => boolean;
  /** Returns how a finger steers: by dragging, or by following it. */
  readonly touch: () => TouchSteering;
  /** Returns whether the player wants sound. */
  readonly sound: () => boolean;
  /**
   * Returns how many times the game has called for its chime, for what
   * the run does rather than the field; the scene plays it each time the
   * count goes up.
   */
  readonly chimes: () => number;
  /** Returns the room to leave under the field for a finger, in CSS pixels. */
  readonly fingerRoom: () => number;
  /** Takes where the field, and the panels beside it, now lie on the canvas. */
  readonly onLayout: (metrics: FieldMetrics) => void;
  /** Takes what a key, a click or a tap asks of the game. */
  readonly command: (command: FieldCommand) => void;
  /**
   * Takes, each time the atlas is baked, what returns a picture of every
   * brick, ball and capsule as drawn in it, for How to play; it encodes them
   * only as it is first called after the bake, so call it only as How to
   * play shows them.
   */
  readonly onPictures: (pictures: () => Pictures) => void;
  /** Returns the place the level's set is in, which the field is tiled with. */
  readonly place: () => Place;
  /**
   * Returns whether the run lets a press aim the serve, rather than launch
   * at once, while a ball waits: as it is ready or playing and the board is
   * drawn. Left out, none may, and every press launches as it did before
   * the serve could be aimed.
   */
  readonly mayAim?: () => boolean;
}

/** The keys the browser would otherwise scroll the page by, in Phaser's names. */
const CAPTURED_KEYS = "LEFT,RIGHT,UP,SPACE";

/**
 * Draws a level of Brick Breaker, handing the shell each frame's time and
 * steering before pulling the field to draw and playing what happened on
 * it, and turns keys, clicks and taps into commands.
 */
export class BricksScene extends Scene {
  /** The key the scene is registered under, which no other shares. */
  readonly key: string;

  /** Draws the field, its wall and the net. */
  field!: FieldPainter;
  /** Tiles the field with the place its set is in. */
  place!: PlacePainter;
  /** Draws the bricks. */
  bricks!: BrickPainter;
  /** Frames the last bricks a level needs, once they glow. */
  glow!: GlowPainter;
  /** Draws the shards, the rings and the fades, and shakes the field. */
  effects!: EffectsPainter;
  /** Draws the serve's guide while it shows. */
  guide!: GuidePainter;
  /** Draws the capsules falling. */
  capsules!: CapsulePainter;
  /** Draws the laser's bolts. */
  bolts!: BoltPainter;
  /** Draws the paddle. */
  paddle!: PaddlePainter;
  /** Draws the tags of the effects in play. */
  tags!: TagPainter;
  /** Draws a tail behind each ball in a streak. */
  tails!: TailPainter;
  /** Draws a streak's step: a ring about the ball and the streak's count. */
  streak!: StreakPainter;
  /** Draws the balls. */
  balls!: BallPainter;
  /** Plays the sounds. */
  sounds!: SpritePlayer<SoundName>;
  /** Every painter, back to front, which each frame draws and each bake refreshes. */
  private painters: readonly Painter[] = [];
  /**
   * What the painters draw each frame from, which the scene writes over:
   * the frame's field, the layout and the palette as each frame finds them,
   * and the scene's time, whether motion is welcome and when the last brick
   * broke, which it keeps here alone.
   */
  private context!: PaintContext;

  /** Turns the keys and the pointer into each frame's steering. */
  private steering!: Steering;
  /** The canvas as the field was last laid out on it, the finger's room in its insets. */
  private viewport: Viewport | null = null;
  /** The chrome over the canvas as the field was last laid out, in CSS pixels. */
  private chrome: Insets = NO_INSETS;
  /** The finger's room under the field as it was last laid out, in CSS pixels. */
  private fingerRoom = 0;
  /** The field's height as it was last laid out, in field units. */
  private down = 0;
  private metrics!: FieldMetrics;
  /** The palette the atlas was last baked in. */
  private painted!: BricksPalette;
  /** The field the scene draws, which a new level replaces. */
  private shownField: FieldView | null = null;
  /** The serial of the last event of the field the scene played. */
  private played = 0;
  /** The sounds this frame's events call for, played once each after them. */
  private readonly frameSounds = createFrameSounds();
  /** How many chimes the game had called for as the scene last looked. */
  private chimed = 0;
  /** The scene's time as of this frame, in milliseconds. */
  private frameTime = 0;
  /** When the last brick's hit began to hold, in the scene's time, or Infinity while it hasn't. */
  private heldAt = Infinity;
  /** The clear's chord, as it waits out the last brick's hold. */
  private readonly delayed = new DelayedSound();

  constructor(
    private readonly options: BricksSceneOptions,
    private readonly surroundings: SceneSurroundings,
  ) {
    const key = uniqueSceneKey("bricks-scene");
    super(key);
    this.key = key;
  }

  /** Measures, bakes the atlas, builds the field in its layers, back to front, and starts listening. */
  create(): void {
    this.painted = this.options.palette();
    this.measure();
    this.bake();
    const layers = this.layers();
    this.field = new FieldPainter(this, layers.field);
    this.place = new PlacePainter(this, layers.place);
    this.bricks = new BrickPainter(this, layers.bricks);
    this.glow = new GlowPainter(this, layers.bursts, this.bricks);
    this.effects = new EffectsPainter(
      this,
      layers.bursts,
      layers.balls,
      this.painted,
    );
    this.guide = new GuidePainter(this, layers.guide, this.bricks);
    this.capsules = new CapsulePainter(this, layers.capsules);
    this.bolts = new BoltPainter(this, layers.bolts);
    this.paddle = new PaddlePainter(
      this,
      layers.paddle,
      this.metrics,
      this.painted,
    );
    this.tags = new TagPainter(this, layers.tags);
    this.tails = new TailPainter(this, layers.tails);
    this.streak = new StreakPainter(this, layers.streak, {
      metrics: this.metrics,
      palette: this.painted,
    });
    this.balls = new BallPainter(this, layers.balls);
    this.painters = [
      this.field,
      this.place,
      this.bricks,
      this.glow,
      this.effects,
      this.guide,
      this.capsules,
      this.bolts,
      this.paddle,
      this.tags,
      this.tails,
      this.streak,
      this.balls,
    ];
    const { field, alpha } = this.options.frame();
    this.context = {
      field,
      alpha,
      metrics: this.metrics,
      palette: this.painted,
      now: 0,
      motion: this.options.motion(),
      brokeAt: field.steps,
      place: this.options.place(),
      guide: null,
    };
    this.sounds = new SpritePlayer(this, {
      key: "bricks-sounds",
      spritemap,
      url: spriteUrl,
    });
    this.steering = new Steering(this.metrics);
    this.chimed = this.options.chimes();
    this.layOut();
    this.listen();
    onFirstFrame(this, () => {
      this.surroundings.ready();
    });
  }

  /**
   * Hands the shell the time the frame took and the steering, and the
   * launch of a serve let go of, then plays what happened on the field
   * since the last frame, once each, and draws it as it now stands.
   *
   * It allocates nothing of its own but on a new layout, a new palette or a
   * new level; Phaser makes a buffer source for each sound it plays, as Web
   * Audio starts each only once.
   */
  override update(time: number, delta: number): void {
    this.frameTime = time;
    this.context.now = flourishTime(time, this.heldAt);
    let stale = this.fit();
    const steer = this.steering.read(delta, this.serve());
    this.options.tick(delta, steer);
    // A serve let go of launches once the rules hold the aim it let go at.
    if (this.steering.launches()) this.options.command("launch");
    this.sounds.follow(this.options.sound());
    const frame = this.options.frame();
    const palette = this.options.palette();
    this.context.motion = this.options.motion();
    // The tick may have reshaped the field, as the level waits to serve.
    stale = this.fit() || stale;
    if (palette !== this.painted) {
      this.painted = palette;
      stale = true;
    }
    if (stale) this.rebake();
    if (frame.field !== this.shownField) this.startField(frame.field);
    frame.events.forEachSince(this.played, this.play);
    this.played = frame.events.latest;
    this.effects.hold(isHolding(time, this.heldAt));
    const chimes = this.options.chimes();
    if (chimes !== this.chimed) {
      this.chimed = chimes;
      // A chime called for as the clear's chord waits is that chord.
      if (!this.delayed.isWaiting(CHIME)) this.frameSounds.hear(CHIME, 0);
    }
    this.delayed.playDue(time, this.frameSounds);
    this.frameSounds.playEach(this.sounds.playRisen);
    this.draw(frame, steer.showsGuide);
  }

  /**
   * Has each painter draw the field as it stands, in its layer, and the
   * serve's guide the frame holds while the steering shows it, as a frame
   * the shell no longer moves on, as it pauses, still holds the last.
   */
  private draw({ field, alpha, guide }: FieldFrame, showsGuide: boolean): void {
    const context = this.context;
    context.field = field;
    context.alpha = alpha;
    context.guide = showsGuide ? guide : null;
    context.metrics = this.metrics;
    context.palette = this.painted;
    context.place = this.options.place();
    for (const painter of this.painters) painter.draw(context);
  }

  /**
   * Plays an event: notes a brick breaking, keeps the sound it calls for to
   * play with the frame's others, and plays the flourishes it calls for
   * where motion is welcome.
   *
   * Made once, as the event log takes it each frame.
   */
  private readonly play = (event: Readonly<FieldEvent>): void => {
    const field = this.shownField;
    if (!field) return;
    if (event.kind === "broken") this.context.brokeAt = field.steps;
    const effects = effectsOf(event, field);
    this.hear(effects, event);
    const flourishes = flourishesOf(effects, this.context.motion);
    for (const flourish of flourishes) this.flourish(flourish, event, field);
  };

  /** Has the frame hear the sound an event calls for, if any, or keeps it to play once its wait is over. */
  private hear(effects: EventEffects, event: Readonly<FieldEvent>): void {
    const { sound } = effects;
    if (sound === null) return;
    const detune = detuneOf(event);
    const delay = soundDelayOf(effects);
    if (delay === 0) {
      this.frameSounds.hear(sound, detune);
    } else {
      this.delayed.wait(sound, detune, this.frameTime + delay);
    }
  }

  /** Plays one of an event's flourishes. */
  private flourish(
    flourish: Flourish,
    event: Readonly<FieldEvent>,
    field: FieldView,
  ): void {
    switch (flourish) {
      case "pop":
        this.bricks.pop(event.cell, this.context.now);
        return;
      case "grow":
        this.bricks.grow(event.cell, this.context.now);
        return;
      case "shards": {
        const brick = field.bricks[event.cell];
        if (!brick) return;
        this.effects.shatter(
          cellMiddleX(event.cell),
          cellMiddleY(event.cell),
          brickColor(brick, this.painted),
          this.metrics,
        );
        return;
      }
      case "ring":
        this.effects.ring(event.x, event.y, this.context.now, this.metrics);
        return;
      case "shake":
        this.effects.shake();
        return;
      case "streak":
        this.streak.play(event, field, this.context.now);
        return;
      case "hold":
        this.heldAt = this.frameTime;
        return;
      case "squash":
        this.balls.squash(event, field, this.context.now);
        return;
      case "dip":
        this.paddle.dip(this.context.now);
        return;
      case "slide":
        this.bricks.slide(event.cell, event.way, this.context.now);
        return;
      case "fade":
        // The last ball's effect and the streak end as it is lost, so it
        // fades as it was drawn.
        this.effects.fade(
          event.x,
          event.y,
          ballFrame(this.balls.drawnKind, this.balls.drawnStreak, event.ink),
          this.context.now,
          this.metrics,
        );
        return;
      case "open":
        this.effects.open(field, this.metrics);
        return;
    }
  }

  /** Returns a layer for each entry of the view's list, made back to front. */
  private layers(): Readonly<Record<Layer, GameObjects.Layer>> {
    return recordOf(LAYERS, () => this.add.layer());
  }

  /**
   * Lays the field out again if it moved, and returns whether the art must
   * be drawn again.
   */
  private fit(): boolean {
    if (!this.moved()) return false;
    const stale = this.measure();
    this.layOut();
    return stale;
  }

  /**
   * Returns whether the canvas, its pixel ratio, the chrome over it, the
   * finger's room or the field's height changed.
   */
  private moved(): boolean {
    return (
      canvasChanged(this, this.viewport) ||
      this.chrome !== this.surroundings.insets() ||
      this.fingerRoom !== this.options.fingerRoom() ||
      this.down !== this.options.frame().field.height
    );
  }

  /**
   * Works out where the field lies on the canvas as it now is, and returns
   * whether the art must be drawn again: a unit of a new size, or a new
   * pixel ratio.
   */
  private measure(): boolean {
    this.chrome = this.surroundings.insets();
    this.fingerRoom = this.options.fingerRoom();
    const viewport = viewportOf(this, {
      ...this.chrome,
      bottom: this.chrome.bottom + this.fingerRoom,
    });
    const last = this.viewport ? this.metrics : null;
    this.viewport = viewport;
    this.down = this.options.frame().field.height;
    this.metrics = fieldMetrics(viewport, this.down);
    return (
      last?.unit !== this.metrics.unit ||
      last.pixelRatio !== this.metrics.pixelRatio
    );
  }

  /** Puts the field where it was measured, and tells the shell where. */
  private layOut(): void {
    this.bricks.layout();
    this.effects.layout(this.metrics);
    this.steering.measure(this.metrics);
    this.options.onLayout(this.metrics);
  }

  /**
   * Bakes the atlas at the field's scale, in the palette, and hands the
   * shell what pictures it for How to play.
   */
  private bake(): void {
    bakeBricksAtlas(this, this.painted, this.metrics);
    this.options.onPictures(picturesWhenAsked(this, ATLAS, PICTURE_FRAMES));
  }

  /**
   * Bakes the atlas again, has every image take up its frame anew, and every
   * painter match the rest of what it draws to the bake.
   */
  private rebake(): void {
    this.bake();
    retakeFrames(this, ATLAS);
    const baked = { metrics: this.metrics, palette: this.painted };
    for (const painter of this.painters) painter.refresh?.(baked);
  }

  /**
   * Starts drawing a new field, from its first event, stopping what the
   * last one set off, and drops its bricks in where motion is welcome, a
   * column after a column.
   */
  private startField(field: FieldView): void {
    this.shownField = field;
    this.played = 0;
    this.context.brokeAt = field.steps;
    this.bricks.still();
    this.effects.reset();
    this.balls.reset();
    this.paddle.reset();
    this.tails.reset();
    this.streak.reset(field);
    this.heldAt = Infinity;
    // The new field's flourishes run by the scene's time, as nothing holds.
    this.context.now = flourishTime(this.frameTime, this.heldAt);
    // A chord still waiting, as a level cleared without motion is gone on
    // from at once, plays now rather than go unheard.
    this.delayed.playDue(Infinity, this.frameSounds);
    this.bricks.show(field);
    if (this.context.motion) this.bricks.dropIn(this.context.now);
  }

  /**
   * Returns the aim a press would start the serve from, where the waiting
   * ball looks, or null where none may aim: no ball waits, or the shell
   * says the run lets none.
   */
  private serve(): number | null {
    if (!(this.options.mayAim?.() ?? false)) return null;
    return waitingAim(this.options.frame().field);
  }

  /**
   * Turns the keys and the pointer into steering, the serve's aim and
   * commands, a pointer let go past the canvas too, and lets go of every
   * key and finger, and the aim, as the player looks away, so none sticks.
   */
  private listen(): void {
    this.input.keyboard?.addCapture(CAPTURED_KEYS);
    // The game outlives the scene, so a scene built after another adds none.
    this.input.addPointer(
      Math.max(0, MOST_FINGERS - this.input.manager.pointersTotal),
    );
    onKeyDown(this, (event) => {
      this.press(event);
    });
    onKeyUp(this, (event) => {
      this.steering.keyUp(event.code);
    });
    this.input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
      const touch = this.options.touch();
      if (this.steering.pointerDown(pointer, touch, this.serve())) {
        this.options.command("launch");
      }
    });
    this.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
      this.steering.pointerMove(pointer);
    });
    const up = (pointer: Input.Pointer): void => {
      if (this.steering.pointerUp(pointer)) this.options.command("launch");
    };
    this.input.on(Input.Events.POINTER_UP, up);
    this.input.on(Input.Events.POINTER_UP_OUTSIDE, up);
    onPlayerAway(this, () => {
      this.steering.letGo();
    });
  }

  /**
   * Lands the bricks dropping in, hands the steering a key that steers or
   * holds the serve, and passes on what any other key asks, each once per
   * press, not at a held key's repeat, leaving the browser its shortcuts.
   */
  private press(event: KeyboardEvent): void {
    if (isShortcut(event)) return;
    if (!event.repeat) this.bricks.land();
    if (this.steering.keyDown(event, this.serve())) return;
    if (event.repeat) return;
    const command = commandOfKey(event.code);
    if (command) this.options.command(command);
  }
}

/** Returns what builds a Brick Breaker scene, for the canvas to show. */
export function makeBricksScene(
  options: BricksSceneOptions,
): (surroundings: SceneSurroundings) => BricksScene {
  return (surroundings) => new BricksScene(options, surroundings);
}
