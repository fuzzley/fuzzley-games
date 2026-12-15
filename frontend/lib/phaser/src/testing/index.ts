export { FakeResizeObserver, watchResizes } from "@fz/ui/testing";
export { collectErrors } from "./angular/collect_errors";
export {
  type FakeCanvasOptions,
  FakeCanvasHost,
  FakePhaserCanvas,
  type FakeShownScene,
  provideFakePhaserCanvas,
} from "./angular/fake_canvas";
export { resize } from "./angular/resize";
export { type HeldFaceLoads, holdFaceLoads } from "./headless/face_loads";
export { installHeadlessPhaser } from "./headless/headless";
export type { FileServer, ServedFile } from "./headless/served_files";
export {
  type Bake,
  type BakeCommand,
  drawsIn,
  fillsIn,
  recordBakes,
  stampsIn,
} from "./inspect/bakes";
export { canvasTexture } from "./inspect/canvas_textures";
export {
  type GraphicsCommand,
  type Stroke,
  colorsOf,
  commandsOf,
  strokesOf,
} from "./inspect/graphics_commands";
export { imagesIn, objectsIn } from "./inspect/scene_objects";
export { watchUploads } from "./inspect/uploads";
export { cacheSounds } from "./runner/cached_sounds";
export {
  type KeyedSceneRun,
  runKeyedScene,
  runShownScene,
} from "./runner/keyed_scene";
export {
  type KeyModifiers,
  type MouseButton,
  type PointerOptions,
  type SceneRun,
  type SceneRunOptions,
  browserKey,
  runBareScene,
  runScene,
} from "./runner/run_scene";
