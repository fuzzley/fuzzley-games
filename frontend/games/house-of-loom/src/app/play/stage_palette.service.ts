import { Injectable, type Signal, computed, inject } from "@angular/core";
import { cssHex } from "@fz/phaser/color";
import { ThemeService } from "@fz/ui/theme";
import type { ArtPalette } from "../../view/art/art_palette";
import { GameService } from "./game.service";
import type { ViewKit } from "./view_kit";
import { ViewKitService } from "./view_kit.service";

/** Describes the colors the felt is sewn and padded in, as CSS writes them. */
export interface FeltColors {
  /** The running stitch inside a patch's edge. */
  readonly thread: string;
  /** The trim of felt that hangs under a patch. */
  readonly threadFelt: string;
  /** The soft wave along the foot of a patch's background. */
  readonly threadTint: string;
  /** The padded edge under a raised thing. */
  readonly padded: string;
  /** The padded edge under a main button. */
  readonly paddedMain: string;
  /** The faint weave the page is printed with. */
  readonly weave: string;
}

/** Describes the colors House, the stage's corner button that opens the house card, is drawn in, as CSS writes them: its face, the padded edge under it, and its icon. */
export interface HouseButtonColors {
  readonly face: string;
  readonly edge: string;
  readonly icon: string;
}

/** Describes the colors a granted wish's mark is drawn in, as CSS writes them: its disc, and the check on it. */
export interface WishColors {
  readonly granted: string;
  readonly onGranted: string;
}

/**
 * Holds the stage's colors in the palette in use, read through the view's
 * parts, and the colors the felt is sewn in, its thread following the
 * fuzzball's dye (C17).
 */
@Injectable({ providedIn: "root" })
export class StagePaletteService {
  private readonly theme = inject(ThemeService);
  private readonly views = inject(ViewKitService);
  private readonly game = inject(GameService);
  private readonly palettes = new WeakMap<ViewKit, Signal<ArtPalette>>();

  /** The fuzzball's dye, which the thread follows, the same value from tap to tap until it changes. */
  private readonly dye = computed(() => this.game.game().look.dye);

  /** The colors the felt is sewn and padded in, or null while the view's parts load. */
  readonly felt = computed<FeltColors | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.paletteOf(kit)();
    const { stitch, felt, tint } = kit.threadOf(
      palette,
      palette.dyes[this.dye()],
    );
    const { raised, main } = kit.paddingOf(palette);
    return {
      thread: cssHex(stitch),
      threadFelt: cssHex(felt),
      threadTint: cssHex(tint),
      padded: cssHex(raised),
      paddedMain: cssHex(main),
      weave: cssHex(kit.weaveInkOf(palette)),
    };
  });

  /** The colors a granted wish's mark is drawn in, the design's green, or null while the view's parts load. */
  readonly wish = computed<WishColors | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const { granted, onGranted } = kit.wishInks(this.paletteOf(kit)());
    return { granted: cssHex(granted), onGranted: cssHex(onGranted) };
  });

  /** The colors House is drawn in, Liana's berry, or null while the view's parts load. */
  readonly houseButton = computed<HouseButtonColors | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const { face, edge, icon } = kit.houseButtonInks(this.theme.mode());
    return { face: cssHex(face), edge: cssHex(edge), icon: cssHex(icon) };
  });

  /** Returns the stage's colors in the palette in use, read through the view's parts, one signal for every caller. */
  paletteOf(kit: ViewKit): Signal<ArtPalette> {
    const made = this.palettes.get(kit);
    if (made !== undefined) return made;
    const roles = this.theme.roles(kit.STAGE_ROLES);
    const palette = computed(() =>
      kit.stagePalette(roles(), this.theme.mode()),
    );
    this.palettes.set(kit, palette);
    return palette;
  }
}
