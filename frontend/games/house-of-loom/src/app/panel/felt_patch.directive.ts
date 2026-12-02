import {
  DestroyRef,
  Directive,
  ElementRef,
  computed,
  inject,
  signal,
} from "@angular/core";
import { watchDevicePixels } from "@fz/phaser/measure";
import { ViewKitService } from "../play/view_kit.service";

/** Describes a patch as laid out: its size in CSS pixels and the radius its corners are rounded to. */
interface PatchSize {
  readonly width: number;
  readonly height: number;
  readonly corner: number;
}

/** Returns a length in CSS pixels, as a style writes it. */
function px(length: number): string {
  return `${String(length)}px`;
}

/**
 * Cuts the felt patch the `felt-patch` mixin sews (C17) to its host's size:
 * the trim that hangs under it and the wave along the foot of its
 * background, the view kit's masks, cut again as the host's size changes,
 * and shown once both the kit and the size are known (`.felt-shaped`). Its
 * corners are read from the host's own rounding.
 */
@Directive({
  selector: "[appFeltPatch]",
  host: {
    "[class.felt-shaped]": "shaped()",
    "[style.--felt-trim]": "masks()?.trim",
    "[style.--felt-wave]": "masks()?.wave",
    "[style.--felt-drop]": "masks()?.drop",
    "[style.--felt-trim-height]": "masks()?.trimHeight",
  },
})
export class FeltPatchDirective {
  private readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly views = inject(ViewKitService);
  private readonly size = signal<PatchSize | null>(null);

  /** The trim's and the wave's masks, cut to the patch as last measured, and where the trim hangs, or null before the patch is measured or while the view's parts load. */
  protected readonly masks = computed(() => {
    const kit = this.views.kit();
    const size = this.size();
    if (kit === null || size === null) return null;
    const { trim, wave, drop, tuck } = kit.FELT_MASKS;
    const { width, height, corner } = size;
    return {
      trim: trim(width, corner),
      wave: wave(width, height, corner),
      drop: px(drop),
      trimHeight: px(tuck + drop),
    };
  });

  /** Whether the trim and the wave have been cut, so they show. */
  protected readonly shaped = computed(() => this.masks() !== null);

  constructor() {
    const stop = watchDevicePixels(this.element, () => {
      this.measure();
    });
    inject(DestroyRef).onDestroy(() => stop?.());
  }

  /** Measures the patch as the page lays it out. */
  private measure(): void {
    const { width, height } = this.element.getBoundingClientRect();
    const rounding = Number.parseFloat(
      getComputedStyle(this.element).borderTopLeftRadius,
    );
    this.size.set({
      width,
      height,
      corner: Number.isNaN(rounding) ? 0 : rounding,
    });
  }
}
