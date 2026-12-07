import { recordOf } from "@fz/core/records";
import type { LayerPlayer, SpritePlayer } from "@fz/phaser/sound";
import type { Cameras, GameObjects, Scene } from "phaser";
import type { BedName } from "../view/effects/audio/beds";
import type { SoundName, SoundSwitches } from "../view/effects/audio/sounds";
import { LAYERS, drawnBy } from "../view/field/layers";
import { BeltAudio, type BeltAudioSources } from "./belt_audio";
import { FieldCamera } from "./field_camera";
import { FlourishPlayer } from "./flourish_player";
import { keepJoinOrder } from "./layer_order";
import { HazardPainter } from "./painters/actors/hazard_painter";
import { PickupPainter } from "./painters/actors/pickup_painter";
import { RockPainter } from "./painters/actors/rock_painter";
import { SparkPainter } from "./painters/actors/spark_painter";
import { StrayPainter } from "./painters/actors/stray_painter";
import { TagPainter } from "./painters/actors/tag_painter";
import { DeckPainter } from "./painters/backdrop/deck_painter";
import { FieldPainter } from "./painters/backdrop/field_painter";
import { PlacePainter } from "./painters/backdrop/place_painter";
import { ArcPainter } from "./painters/flourishes/arc_painter";
import { BlastPainter } from "./painters/flourishes/blast_painter";
import { BoulderPainter } from "./painters/flourishes/boulder_painter";
import { DebrisPainter } from "./painters/flourishes/debris_painter";
import { PointsPainter } from "./painters/flourishes/points_painter";
import { RingPainter } from "./painters/flourishes/ring_painter";
import { HaloPainter } from "./painters/halo_painter";
import type { Painter } from "./painters/painter";
import { ExhaustPainter } from "./painters/ship/exhaust_painter";
import { MuzzlePainter } from "./painters/ship/muzzle_painter";
import { PodGlowPainter } from "./painters/ship/pod_glow_painter";
import { PodPainter } from "./painters/ship/pod_painter";
import { ShotPainter } from "./painters/ship/shot_painter";
import { TowPainter } from "./painters/ship/tow_painter";
import { TrailPainter } from "./painters/ship/trail_painter";

/** Holds what the scene draws and sounds with, each made once, as it is created. */
export interface BeltKit {
  /** Paints the place behind the field. */
  readonly place: PlacePainter;
  /** Draws the frame round the field. */
  readonly field: FieldPainter;
  /** Draws the halos of what gives off light, under all that glows. */
  readonly halos: HaloPainter;
  /** Draws the tags of the effects in play. */
  readonly tags: TagPainter;
  /** Draws the rocks. */
  readonly rocks: RockPainter;
  /** Draws the pickups. */
  readonly pickups: PickupPainter;
  /** Draws the sparks broken rocks shed, and their halos. */
  readonly sparks: SparkPainter;
  /** Draws static's arcs: the zap's, with the sparks where they land, and those crawling over the hull at full static. */
  readonly arcs: ArcPainter;
  /** Draws the stray adrift and a lost ship's pilot bailing out. */
  readonly strays: StrayPainter;
  /** Draws the comets and their warnings, and the burrs adrift and clinging to the pod. */
  readonly hazards: HazardPainter;
  /** Draws the shots. */
  readonly shots: ShotPainter;
  /** Draws the line in tow, those who ride it, and those knocked loose. */
  readonly tow: TowPainter;
  /** Draws the pod, its pilot, its flame and its rings. */
  readonly ship: PodPainter;
  /** Draws the muzzle's flash as a shot leaves. */
  readonly muzzle: MuzzlePainter;
  /** Draws the pod's flash as one is knocked loose, and its glow and light as it zaps. */
  readonly podGlow: PodGlowPainter;
  /** Draws a dash's trail. */
  readonly trail: TrailPainter;
  /** Streams the exhaust off the flame. */
  readonly exhaust: ExhaustPainter;
  /** Draws what flies off a rock or a ship as it is hit: shards, dust and sparks. */
  readonly debris: DebrisPainter;
  /** Draws a boulder's break in its beats: its cracks, its glow and the ring it throws. */
  readonly boulders: BoulderPainter;
  /** Draws the volatile rocks' blasts, and lights the rocks near them. */
  readonly blasts: BlastPainter;
  /** Draws the rings that sweep out. */
  readonly rings: RingPainter;
  /** Draws the points scored. */
  readonly points: PointsPainter;
  /** Draws the deck, over the whole canvas. */
  readonly deck: DeckPainter;
  /** Points the field's camera at the field, fills it, and kicks and shakes it. */
  readonly fieldCamera: FieldCamera;
  /** Draws the frame and the deck, over the whole canvas. */
  readonly deckCamera: Cameras.Scene2D.Camera;
  /** Plays the sounds, by the view's mix. */
  readonly sounds: SpritePlayer<SoundName>;
  /** Plays the beds and the layers over them, each while the scene holds it. */
  readonly beds: LayerPlayer<BedName>;
}

/** Holds every object `create()` builds once for a scene: its kit, draw order, flourishes, audio, layered objects and light. */
export interface BuiltBeltKit {
  readonly kit: BeltKit;
  readonly audio: BeltAudio;
  /** Every painter, back to front, and the field's camera, which each frame draws and each new field starts. */
  readonly painters: readonly Painter[];
  /** Plays each event's flourishes on the painters and the field's camera. */
  readonly flourishPlayer: FlourishPlayer;
  /**
   * Every game object the field's layers have held, in them or, hidden,
   * out of them, as each layer keeps them in the order they joined it.
   */
  readonly layered: ReadonlySet<GameObjects.GameObject>;
  /** The field's light, far off, which lights the rocks. */
  readonly sun: GameObjects.Light;
}

/**
 * Builds the scene's layers, painters, cameras, audio players, flourish
 * player and rock light in exact layer-join order: each object joins its
 * layer as it is made, so the effects layer's flourishes go in back to
 * front, as `layers.ts` lists them.
 */
export function createBeltKit(
  scene: Scene,
  switches: SoundSwitches,
  audioSources: BeltAudioSources,
): BuiltBeltKit {
  const layers = recordOf(LAYERS, () => scene.add.layer());
  const layered = keepJoinOrder(scene, Object.values(layers));
  const audio = new BeltAudio(scene, switches, audioSources);
  // Made first, so each painter that shows halos of its own is handed it.
  const halos = new HaloPainter(scene, layers.halos);
  const kit: BeltKit = {
    place: new PlacePainter(scene, layers.place),
    field: new FieldPainter(scene, layers),
    halos,
    tags: new TagPainter(scene, layers.tags),
    rocks: new RockPainter(scene, layers.rocks),
    pickups: new PickupPainter(scene, layers.pickups),
    sparks: new SparkPainter(scene, layers.sparks, halos),
    strays: new StrayPainter(scene, layers.strays),
    hazards: new HazardPainter(
      scene,
      layers.hazards,
      layers.lanes,
      layers.burrs,
    ),
    shots: new ShotPainter(scene, layers.shots),
    tow: new TowPainter(scene, layers.tow),
    ship: new PodPainter(scene, layers.ship),
    muzzle: new MuzzlePainter(scene, layers.flash, halos),
    podGlow: new PodGlowPainter(scene, layers.flash, halos),
    trail: new TrailPainter(scene, layers.effects),
    exhaust: new ExhaustPainter(scene, layers.effects),
    debris: new DebrisPainter(scene, layers.breaks, layers.effects),
    boulders: new BoulderPainter(scene, layers.effects, halos),
    blasts: new BlastPainter(scene, layers.effects, halos),
    rings: new RingPainter(scene, layers.effects),
    arcs: new ArcPainter(scene, layers.arcs, halos),
    points: new PointsPainter(scene, layers.points),
    deck: new DeckPainter(scene, layers.deck),
    fieldCamera: new FieldCamera(scene.cameras.main),
    // Over the whole canvas, which Phaser keeps it to as the canvas changes
    // size.
    deckCamera: scene.cameras.add(),
    sounds: audio.sounds,
    beds: audio.beds,
  };
  scene.cameras.main.ignore(drawnBy("deck").map((layer) => layers[layer]));
  kit.deckCamera.ignore(drawnBy("field").map((layer) => layers[layer]));
  const painters: readonly Painter[] = [
    kit.place,
    kit.field,
    kit.halos,
    kit.tags,
    kit.rocks,
    kit.pickups,
    kit.sparks,
    kit.strays,
    kit.hazards,
    kit.shots,
    kit.tow,
    kit.ship,
    kit.muzzle,
    kit.podGlow,
    kit.trail,
    kit.exhaust,
    kit.debris,
    kit.boulders,
    kit.blasts,
    kit.rings,
    kit.arcs,
    kit.points,
    kit.deck,
    kit.fieldCamera,
  ];
  const flourishPlayer = new FlourishPlayer({
    debris: kit.debris,
    boulders: kit.boulders,
    blasts: kit.blasts,
    rings: kit.rings,
    trail: kit.trail,
    rocks: kit.rocks,
    points: kit.points,
    strays: kit.strays,
    muzzle: kit.muzzle,
    podGlow: kit.podGlow,
    tow: kit.tow,
    camera: kit.fieldCamera,
  });
  scene.lights.enable();
  const sun = scene.lights.addLight(0, 0, 1, 0xffffff, 1);
  return { kit, audio, painters, flourishPlayer, layered, sun };
}
