/** Returns how far a thing that swings there and back has swung, from 0 as it starts to 1 one way and -1 the other, given how long it has swung and how long there and back takes. */
export function swungAt(sinceMs: number, periodMs: number): number {
  return Math.sin((2 * Math.PI * sinceMs) / periodMs);
}
