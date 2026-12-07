// Must come first so `@angular/compiler` loads before any export below
// triggers Angular's partial-compilation static initializers.
export {
  type AngularTestSetupOptions,
  setupAngularTests,
} from "./setup_angular_tests";
export { installDialogPolyfill } from "./dialog_polyfill";
export { FakeResizeObserver, watchResizes } from "./fake_resize_observer";
export { type FakeViewport, installFakeViewport } from "./fake_viewport";
export { figure, figureValue, figures } from "./figures";
export { type HeldLoad, OFFLINE, heldLoad } from "./held_load";
export { MemoryStorage, provideMemoryStorage } from "./memory_storage";
export { installObjectUrls } from "./object_urls";
export { setPageVisibility } from "./page_visibility";
export { renderOnceFirst } from "./render_once_first";
export { type Stabilizing, loadsSettled } from "./settled";
