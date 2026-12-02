import { Component, computed, input, output } from "@angular/core";
import { IconComponent } from "@fz/ui/icon";
import { RadioGroupDirective } from "@fz/ui/radio_group";

/** Describes a dye as its swatch offers it: its id, its name and its color. */
export interface Swatch<D extends string> {
  readonly id: D;
  /** The word a player reads for it, such as "Lint gray", which names its swatch. */
  readonly name: string;
  /** The color its swatch is filled with, as CSS writes one. */
  readonly color: string;
}

/** Describes a swatch as it is shown, checked where its dye is in use. */
interface ShownSwatch<D extends string> extends Swatch<D> {
  readonly checked: boolean;
}

/**
 * Shows a dress-up game's swatches: its dyes as radios, one tab stop, each
 * a disc of its color named by its dye, the one in use checked, ringed and
 * ticked, laid in at most as many rows as the game asks for, such as 2 on a
 * phone, where 1 would leave each too narrow for a finger.
 *
 * It holds no dye of its own: the game hands it the dye in use and hears
 * through `chosen` each swatch pressed, the one in use too, and dyes with
 * it. A dye's name is a swatch's tooltip, which a touch screen never shows,
 * so the game shows the name of the dye in use beside the swatches, and
 * a color is never told by itself.
 */
@Component({
  selector: "fz-swatches",
  imports: [IconComponent, RadioGroupDirective],
  templateUrl: "./swatches.component.html",
  styleUrl: "./swatches.component.scss",
})
export class SwatchesComponent<D extends string> {
  /** The dyes offered, in the order their swatches stand. */
  readonly swatches = input.required<readonly Swatch<D>[]>();

  /** The dye in use, whose swatch is checked. */
  readonly value = input.required<D>();

  /** What names the swatches, such as what they dye. */
  readonly label = input.required<string>();

  /** The most rows the swatches are laid in, as few to a row as that allows, the last row left short. */
  readonly rows = input(1);

  /** Emits the dye of each swatch pressed, whether or not it is in use. */
  readonly chosen = output<D>();

  protected readonly shown = computed<readonly ShownSwatch<D>[]>(() =>
    this.swatches().map((swatch) => ({
      ...swatch,
      checked: swatch.id === this.value(),
    })),
  );

  /** How many swatches stand across a row: as many as fill the rows asked for. */
  protected readonly columns = computed(() =>
    Math.ceil(this.swatches().length / Math.max(1, this.rows())),
  );
}
