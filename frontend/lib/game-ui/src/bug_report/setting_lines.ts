/** Returns a setting that is on or off as a report lists it: "Play sounds: On". */
export function onOrOff(name: string, on: boolean): string {
  return `${name}: ${on ? "On" : "Off"}`;
}

/**
 * Returns Less motion as a report lists it, saying where it follows the
 * device's setting: "Less motion: On (device setting)".
 *
 * @param chosen What the player chose, or null until they do.
 * @param on Whether it is on, chosen or not, as `lessMotionOf()` works out.
 */
export function lessMotionLine(chosen: boolean | null, on: boolean): string {
  const line = onOrOff("Less motion", on);
  return chosen === null ? `${line} (device setting)` : line;
}
