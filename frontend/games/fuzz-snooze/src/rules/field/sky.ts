// The sky and what lies along its foot, in widths: 1 width is 1 fuzzball. A
// place's x is measured from the sky's left edge, and its y up from its
// foot.

/** How wide the sky is, in widths. */
export const SKY_WIDTH = 9;

/** How tall the sky is, in widths, the rug along its foot among them. */
export const SKY_HEIGHT = 14;

/** How tall the rug is, in widths, which is the height your sparks and your jolt leave you at. */
export const RUG_HEIGHT = 1;

/** The height of your middle and of every napper's, on the rug, which a tumbler falls to. */
export const RUG_MIDDLE = RUG_HEIGHT / 2;

/** How near a wall the middle of a fuzzball comes, in widths: half of it. */
export const NEAREST_WALL = 0.5;

/** How near each other the middles of two fuzzballs on the rug come, in widths: side by side. */
export const NEAREST_NEIGHBOR = 1;
