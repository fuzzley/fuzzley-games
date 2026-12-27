/**
 * How much of a width the square the house draws its kinds on fills: the
 * most at which no sleeper at rest reaches more than about 0.04 widths into
 * the one beside it, or into the one over or under it while their rows are
 * in line.
 *
 * Rows that sway against each other may lap further where they pass. As
 * each sleeper lies asleep, its fur then touches a spark that passes beside
 * it just near enough to wake it, and reaches no further to its sides than
 * a spark wakes it from.
 */
export const FILL = 1.04;
