/**
 * Returns whether Less motion is on: as the player chose, or, until they
 * choose, where the system asks for less motion.
 *
 * @param chosen Whether the player turned it on, or null until they choose.
 * @param allowsMotion Whether the system allows motion, as
 *   `GameViewportService`'s `allowsMotion` says.
 */
export function lessMotionOf(
  chosen: boolean | null,
  allowsMotion: boolean,
): boolean {
  return chosen ?? !allowsMotion;
}
