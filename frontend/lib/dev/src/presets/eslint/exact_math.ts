import { type Config, defineConfig } from "eslint/config";
import type { Files } from "./base.ts";

/**
 * `Math`'s functions whose every digit the standard fixes, so every engine
 * returns the same: the only ones exact arithmetic lets code call. A function
 * the language adds is refused until someone checks it joins them.
 */
export const EXACT_MATH = [
  "abs",
  "ceil",
  "floor",
  "fround",
  "max",
  "min",
  "round",
  "sign",
  "sqrt",
  "trunc",
] as const;

/** Describes one `no-restricted-syntax` refusal. */
export interface RestrictedSyntax {
  readonly selector: string;
  readonly message: string;
}

/**
 * Returns the `no-restricted-syntax` entries that keep code to arithmetic
 * every engine rounds alike: `+`, `-`, `*`, `/` and {@link EXACT_MATH}, each
 * called by its name.
 *
 * `skipMathProperties` names any `Math` properties another rule in the same
 * block already refuses, so they are reported once with their own reason.
 */
export function inexactMathSyntax(
  skipMathProperties: readonly string[] = [],
): readonly RestrictedSyntax[] {
  const exact = `Code held to exact arithmetic uses only + - * / and the functions of Math whose every digit the standard fixes (${EXACT_MATH.join(", ")}), each called by its name, so a run plays the same on every engine.`;
  const mathLetBy = [...EXACT_MATH, ...skipMathProperties].join("|");
  return [
    {
      selector: `MemberExpression[object.name="Math"][computed=false]:not([property.name=/^(${mathLetBy})$/])`,
      message: `Math's other functions leave their last digit to the engine, or are yet to be checked, and its constants, such as π, are written out. ${exact}`,
    },
    {
      selector: 'MemberExpression[object.name="Math"][computed=true]',
      message: `A member of Math reached by a value, not its name, may be any of them. ${exact}`,
    },
    {
      selector: 'VariableDeclarator[init.name="Math"]',
      message: `Math taken apart or named again hides which of its members are called. ${exact}`,
    },
    {
      selector: 'BinaryExpression[operator="**"]',
      message: `** leaves its last digit to the engine, as Math.pow() does. ${exact}`,
    },
    {
      selector: 'AssignmentExpression[operator="**="]',
      message: `**= leaves its last digit to the engine, as Math.pow() does. ${exact}`,
    },
  ];
}

/**
 * Returns the rules that hold files to arithmetic every engine rounds alike:
 * `+`, `-`, `*`, `/` and the functions of `Math` whose every digit the
 * standard fixes ({@link EXACT_MATH}), each called by its name.
 *
 * A game using `phaserGameLayers()` passes `{ exact: true }` instead of adding
 * this preset: ESLint takes `no-restricted-syntax` from the last block that
 * sets it for a file, so any other block setting it on these files — including
 * `phaserGameLayers()`, `gameRules()`, or a block of the workspace's own —
 * replaces or is replaced by these rules.
 */
export function exactMath({ files }: Files): Config[] {
  return defineConfig({
    files: [...files],
    rules: {
      "no-restricted-syntax": ["error", ...inexactMathSyntax()],
    },
  });
}
