/** Describes a slider of a debug menu: the number it tunes, its name and its range. */
export interface TuningSlider<Id extends string = string> {
  readonly id: Id;
  readonly name: string;
  readonly least: number;
  readonly most: number;
  readonly step: number;
}
