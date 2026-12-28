// What the input's specs press: a key of the keyboard, and a finger over a
// sky.

import type { KeyPress } from "@fz/core/keys";
import { viewport } from "@fz/phaser/testing/pure";
import { acrossOf, layoutOf } from "../../board/layout";
import type { PointerView } from "../fingers";

/** A sky of 20 device pixels a width. */
export const SKY = layoutOf(viewport(300, 284, 1));

/** Returns a key pressed by its place on the keyboard, alone and for the first time unless given otherwise. */
export function key(code: string, otherwise: Partial<KeyPress> = {}): KeyPress {
  return {
    code,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...otherwise,
  };
}

/** Returns a finger where a layout draws a place on the sky, in widths. */
export function finger(id: number, skyX: number, sky = SKY): PointerView {
  return {
    id,
    x: acrossOf(sky, skyX),
    wasTouch: true,
    button: 0,
    wasCanceled: false,
  };
}
