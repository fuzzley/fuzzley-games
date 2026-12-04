// What a visit's sheets share: where one stands at the foot of the window,
// and a picture handed in with what it shows.

/**
 * Names where a visit's sheet stands at the foot of the window: in the
 * middle, as on a phone, or at the end, beside a wide layout's stage, so
 * the stage stays in view.
 */
export type SheetSide = "middle" | "end";

/** Describes a picture a sheet shows, such as a visit's photo: the link it shows from, and what it shows, which its alt says. */
export interface VisitPicture {
  /** The link the picture shows from, such as a data URL of a canvas the game painted it on. */
  readonly picture: string;
  /** What it shows, such as "A coral fuzzball, wearing: sun hat." */
  readonly words: string;
}
