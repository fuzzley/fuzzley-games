import { Directive, computed, inject } from "@angular/core";
import { ViewKitService } from "../play/view_kit.service";

/**
 * Prints its host with the faint weave the `felt-cloth` mixin lays behind
 * whatever it holds (C17): the view kit's mask of small crosses, which
 * repeats, shown once the kit has arrived (`.felt-woven`).
 */
@Directive({
  selector: "[appFeltCloth]",
  host: {
    "[class.felt-woven]": "woven()",
    "[style.--felt-weave]": "weave()",
  },
})
export class FeltClothDirective {
  private readonly views = inject(ViewKitService);

  /** The weave's mask, or null while the view's parts load. */
  protected readonly weave = computed(
    () => this.views.kit()?.FELT_MASKS.weave ?? null,
  );

  /** Whether the weave has arrived, so it shows. */
  protected readonly woven = computed(() => this.weave() !== null);
}
