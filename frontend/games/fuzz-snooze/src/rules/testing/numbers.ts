/** Returns what matches numbers within a rounding error of those given, each at its place in the list. */
export function closeTo(numbers: readonly number[]): readonly unknown[] {
  return numbers.map((number): unknown => expect.closeTo(number, 10));
}
