/**
 * The small pictures the sketch's buttons, tabs and style chips carry, each
 * drawn in a box 24 units square. The build would draw them as the house's
 * own icons.
 */

import {
  disc,
  group,
  pts,
  r1,
  shape,
  starPath,
  stroke,
} from "../../art/kit.mjs";

/**
 * @typedef {(color: string) => string} IconDraw
 */

/** A line of an icon, 2 units wide with round ends. */
const line = (
  /** @type {string} */ d,
  /** @type {string} */ color,
  width = 2,
) => stroke(d, color, width);

/** @type {Record<string, IconDraw>} */
const ICONS = {
  fur: (c) => {
    let d = "";
    for (let i = 0; i < 10; i++) {
      const a = (i * 36 * Math.PI) / 180;
      d += `M${pts(12 + 7.4 * Math.sin(a), 12 - 7.4 * Math.cos(a))} l0.01 0 `;
    }
    return disc(12, 12, 7, c) + stroke(d.trim(), c, 5);
  },
  face: (c) =>
    line("M3.5,12 a8.5,8.5 0 1 0 17,0 a8.5,8.5 0 1 0 -17,0", c) +
    disc(9, 11, 1.7, c) +
    disc(15, 11, 1.7, c) +
    line("M8.5,15.5 Q12,18 15.5,15.5", c, 1.8),
  hat: (c) =>
    line("M3,17.5 Q12,21 21,17.5", c, 2.2) +
    shape("M7,17 L7.6,6.5 Q12,5 16.4,6.5 L17,17 Q12,19 7,17 Z", c),
  glasses: (c) =>
    line(
      "M2.5,13 a4,4 0 1 0 8,0 a4,4 0 1 0 -8,0 M13.5,13 a4,4 0 1 0 8,0 a4,4 0 1 0 -8,0 M10.5,12.4 Q12,11.2 13.5,12.4 M2.6,12 L1.5,9.5 M21.4,12 L22.5,9.5",
      c,
    ),
  neck: (c) =>
    shape(
      "M12,12 C8,6 3,7.5 3,12 C3,16.5 8,18 12,12 Z M12,12 C16,6 21,7.5 21,12 C21,16.5 16,18 12,12 Z",
      c,
      `stroke="${c}" stroke-width="1.4" stroke-linejoin="round"`,
    ),
  clinger: (c) =>
    shape(
      starPath(10.5, 13.5, 7.2),
      c,
      `stroke="${c}" stroke-width="2" stroke-linejoin="round"`,
    ) + line("M18,3 L18,7 M16,5 L20,5 M20.5,9.5 L21.5,10.5", c, 1.8),
  scene: (c) =>
    line(
      "M4,5 H20 a1.5,1.5 0 0 1 1.5,1.5 V17.5 a1.5,1.5 0 0 1 -1.5,1.5 H4 a1.5,1.5 0 0 1 -1.5,-1.5 V6.5 a1.5,1.5 0 0 1 1.5,-1.5 Z",
      c,
    ) +
    line("M3,16 L8.5,11 L12.5,14.5 L15.5,12 L21,16.5", c, 1.8) +
    disc(16, 8.8, 1.6, c),
  undo: (c) =>
    line("M8.5,5 L4,9.5 L8.5,14 M4.5,9.5 H14 a5.5,5.5 0 0 1 0,11 H9", c, 2.2),
  restart: (c) =>
    line("M19,12 a7,7 0 1 1 -2.4,-5.3 M19.5,3.8 V7.4 H15.9", c, 2.2),
  dice: (c) =>
    line(
      "M6,3.5 H18 a2.5,2.5 0 0 1 2.5,2.5 V18 a2.5,2.5 0 0 1 -2.5,2.5 H6 a2.5,2.5 0 0 1 -2.5,-2.5 V6 a2.5,2.5 0 0 1 2.5,-2.5 Z",
      c,
    ) +
    disc(8.4, 8.4, 1.5, c) +
    disc(15.6, 8.4, 1.5, c) +
    disc(12, 12, 1.5, c) +
    disc(8.4, 15.6, 1.5, c) +
    disc(15.6, 15.6, 1.5, c),
  camera: (c) =>
    line(
      "M4.5,7.5 H8 L9.5,5 H14.5 L16,7.5 H19.5 a2,2 0 0 1 2,2 V17 a2,2 0 0 1 -2,2 H4.5 a2,2 0 0 1 -2,-2 V9.5 a2,2 0 0 1 2,-2 Z",
      c,
    ) + line("M8.4,13 a3.6,3.6 0 1 0 7.2,0 a3.6,3.6 0 1 0 -7.2,0", c),
  album: (c) =>
    line(
      "M7,7.5 H19 a1.5,1.5 0 0 1 1.5,1.5 V19 a1.5,1.5 0 0 1 -1.5,1.5 H7 a1.5,1.5 0 0 1 -1.5,-1.5 V9 a1.5,1.5 0 0 1 1.5,-1.5 Z M3.5,16 V5.5 a1.5,1.5 0 0 1 1.5,-1.5 H16",
      c,
    ) + disc(13, 13, 2.2, c),
  check: (c) => line("M5,12.5 L10,17.5 L19,7", c, 2.8),
  cross: (c) => line("M6.5,6.5 L17.5,17.5 M17.5,6.5 L6.5,17.5", c, 2.4),
  star: (c) =>
    shape(
      starPath(12, 12.6, 9),
      c,
      `stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`,
    ),
  starOff: (c) =>
    shape(
      starPath(12, 12.6, 9),
      "none",
      `stroke="${c}" stroke-width="2" stroke-linejoin="round"`,
    ),
  lock: (c) =>
    line("M7.5,11 V8 a4.5,4.5 0 0 1 9,0 V11", c, 2.2) +
    shape(
      "M6,11 H18 a1.5,1.5 0 0 1 1.5,1.5 V19 a1.5,1.5 0 0 1 -1.5,1.5 H6 a1.5,1.5 0 0 1 -1.5,-1.5 V12.5 a1.5,1.5 0 0 1 1.5,-1.5 Z",
      c,
    ),
  gift: (c) =>
    line(
      "M4,10 H20 V20 H4 Z M3,6.5 H21 V10 H3 Z M12,6.5 V20 M12,6.5 C9,2 5.5,4 8,6.5 M12,6.5 C15,2 18.5,4 16,6.5",
      c,
      1.9,
    ),
  sound: (c) =>
    shape(
      "M4,9.5 H7.5 L12,6 V18 L7.5,14.5 H4 Z",
      c,
      `stroke="${c}" stroke-width="1.6" stroke-linejoin="round"`,
    ) + line("M15,9.5 Q17,12 15,14.5 M17.5,7 Q21,12 17.5,17", c),
  grid: (c) =>
    line(
      "M5,4.5 H9.5 V9 H5 Z M14.5,4.5 H19 V9 H14.5 Z M5,15 H9.5 V19.5 H5 Z M14.5,15 H19 V19.5 H14.5 Z",
      c,
    ),
  more: (c) =>
    disc(5.5, 12, 1.9, c) + disc(12, 12, 1.9, c) + disc(18.5, 12, 1.9, c),
  help: (c) =>
    line(
      "M3.5,12 a8.5,8.5 0 1 0 17,0 a8.5,8.5 0 1 0 -17,0 M9.6,9.6 a2.5,2.5 0 1 1 3.6,2.3 Q12,12.6 12,14",
      c,
    ) + disc(12, 16.9, 1.2, c),
  gear: (c) =>
    line("M9,12 a3,3 0 1 0 6,0 a3,3 0 1 0 -6,0", c) +
    line(
      [0, 45, 90, 135, 180, 225, 270, 315]
        .map((a) => {
          const r = (a * Math.PI) / 180;
          return `M${pts(12 + 6.2 * Math.sin(r), 12 - 6.2 * Math.cos(r))} L${pts(12 + 8.8 * Math.sin(r), 12 - 8.8 * Math.cos(r))}`;
        })
        .join(" "),
      c,
      2.6,
    ),
  share: (c) =>
    line("M12,15 V4 M7.5,8 L12,3.5 L16.5,8 M5,12.5 V19.5 H19 V12.5", c, 2.2),
  save: (c) => line("M12,4 V15 M7.5,11 L12,15.5 L16.5,11 M5,19.5 H19", c, 2.2),
  left: (c) => line("M14.5,5.5 L8,12 L14.5,18.5", c, 2.4),
  right: (c) => line("M9.5,5.5 L16,12 L9.5,18.5", c, 2.4),
  walls: (c) =>
    line(
      "M3.5,5 H20.5 V19 H3.5 Z M3.5,9.7 H20.5 M3.5,14.3 H20.5 M9,5 V9.7 M15,9.7 V14.3 M9,14.3 V19",
      c,
      1.8,
    ),
  rug: (c) =>
    line(
      "M4.5,8.5 H19.5 V16.5 H4.5 Z M4.5,8.5 L2.8,7 M4.5,12.5 H2.5 M4.5,16.5 L2.8,18 M19.5,8.5 L21.2,7 M19.5,12.5 H21.5 M19.5,16.5 L21.2,18 M8,12.5 H16",
      c,
      1.8,
    ),
  window: (c) => line("M5,4.5 H19 V19.5 H5 Z M12,4.5 V19.5 M5,12 H19", c),
  hanging: (c) =>
    line(
      "M4.5,7.5 H19.5 V19 H4.5 Z M12,3.5 L8.5,7.5 M12,3.5 L15.5,7.5",
      c,
      1.9,
    ) + disc(12, 13.2, 2.3, c),
  big: (c) =>
    line(
      "M5.5,11 V8 a2,2 0 0 1 2,-2 H16.5 a2,2 0 0 1 2,2 V11 M3,12 a2,2 0 0 1 4,0 V14.5 H17 V12 a2,2 0 0 1 4,0 V18 H3 Z M6,18 V20 M18,18 V20",
      c,
      1.9,
    ),
  corner: (c) => line("M8.5,4 H15.5 L18,11 H6 Z M12,11 V20 M8.5,20 H15.5", c),
  above: (c) =>
    line("M12,2.5 V8 M6,15 a6,6 0 0 1 12,0 Z", c) + disc(12, 18, 1.8, c),
  house: (c) =>
    line(
      "M3.5,11.5 L12,4 L20.5,11.5 M6,10 V19.5 H18 V10 M10.2,19.5 V14.5 H13.8 V19.5",
      c,
      2.1,
    ),
  sunny: (c) =>
    disc(12, 12, 4.4, c) +
    line(
      "M12,2.5 V5 M12,19 V21.5 M2.5,12 H5 M19,12 H21.5 M5.3,5.3 L7,7 M17,17 L18.7,18.7 M5.3,18.7 L7,17 M17,7 L18.7,5.3",
      c,
    ),
  cozy: (c) =>
    shape("M4.5,9 H16 V15.5 a4,4 0 0 1 -4,4 H8.5 a4,4 0 0 1 -4,-4 Z", c) +
    line(
      "M16,10.5 H18 a2.2,2.2 0 0 1 0,4.4 H16 M8,3 Q9.5,4.8 8,6.5 M12,3 Q13.5,4.8 12,6.5",
      c,
      1.8,
    ),
  fancy: (c) =>
    shape(
      "M7,4.5 H17 L21,9.5 L12,20 L3,9.5 Z",
      c,
      `stroke="${c}" stroke-width="1.6" stroke-linejoin="round"`,
    ),
  spooky: (c) =>
    shape(
      "M5,20 V11 a7,7 0 0 1 14,0 V20 L16.6,17.6 L14.3,20 L12,17.6 L9.7,20 L7.4,17.6 Z",
      c,
      `stroke="${c}" stroke-width="1.4" stroke-linejoin="round"`,
    ),
  sporty: (c) =>
    line(
      "M3.5,12 a8.5,8.5 0 1 0 17,0 a8.5,8.5 0 1 0 -17,0 M6.5,5.6 Q12,12 6.5,18.4 M17.5,5.6 Q12,12 17.5,18.4",
      c,
    ),
  silly: (c) =>
    shape(
      "M12,3 C16.4,3 19,6.2 19,9.6 C19,13.4 15.6,16 12,16 C8.4,16 5,13.4 5,9.6 C5,6.2 7.6,3 12,3 Z",
      c,
    ) + line("M12,16 Q10.5,18.5 12.5,21", c, 1.8),
  starry: (c) =>
    shape(
      starPath(12, 12.6, 8.4),
      c,
      `stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`,
    ),
  garden: (c) =>
    shape(
      "M4.5,19.5 C4,10 10,4.5 20,4.5 C20,14 14.5,20 4.5,19.5 Z",
      c,
      `stroke="${c}" stroke-width="1.6" stroke-linejoin="round"`,
    ),
};

/**
 * Draws an icon by its name, its box's top left at a place.
 *
 * @param {string} name
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {string} color
 * @returns {string}
 */
export function icon(name, x, y, size, color) {
  const draw = ICONS[name];
  if (!draw) throw new Error(`No icon called ${name}`);
  return group(
    `translate(${r1(x)} ${r1(y)}) scale(${r1((size / 24) * 1000) / 1000})`,
    draw(color),
  );
}

/** Every icon's name. */
export const ICON_NAMES = Object.keys(ICONS);
