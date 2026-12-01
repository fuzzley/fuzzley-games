/**
 * The rooms of the house: the 60 things that decorate them, the 6 rooms as
 * they stand before a player touches them, and the drawing of a room.
 */

/**
 * @import { Dye, Palette } from "./palette.mjs"
 * @import { Decor, Entry, RoomThing, Spot } from "./room-plan.mjs"
 */

import { DRAWINGS as FLOOR_DRAWINGS } from "./decor-floor.mjs";
import { DRAWINGS as SHELL_DRAWINGS, GROUND, WALL } from "./decor-shell.mjs";
import { box, deeperFor, disc, group, mix, r1 } from "./kit.mjs";
import { dyeOf } from "./palette.mjs";
import { ANSWERS, CATALOG, SPOTS, SPOT_ORDER } from "./room-plan.mjs";

/**
 * @typedef {object} Shift How far a moment has moved one spot's thing.
 * @property {number} [dx]
 * @property {number} [dy]
 * @property {number} [scale]
 * @property {number} [turn]
 * @property {number} [alpha]
 * @property {number} [sx] Its width, as a share.
 * @property {number} [sy] Its height, as a share.
 * @property {"top" | "bottom"} [pivot] The edge of its spot it turns and
 *   stretches about, where not its middle.
 */

/**
 * Returns a plain block for a thing whose drawing is not written yet.
 *
 * @param {Entry} entry
 * @returns {Pick<RoomThing, "view" | "draw">}
 */
function standIn(entry) {
  const [x, y, w, h] = SPOTS[entry.spot].box;
  return {
    view: [x + w / 2, y + h / 2, Math.max(w, h) / 2],
    draw: (c) =>
      box(
        x,
        y,
        w,
        h,
        entry.spot === "walls" || entry.spot === "floor" ? 0 : 14,
        c.main,
      ),
  };
}

/** Every thing a room can hold, each with its drawing. */
export const ROOM_THINGS = /** @type {RoomThing[]} */ (
  CATALOG.map((entry) => ({
    ...entry,
    ...(SHELL_DRAWINGS[entry.id] ?? FLOOR_DRAWINGS[entry.id] ?? standIn(entry)),
  }))
);

/** Every thing a room can hold, by its id. */
export const ROOM_THING = Object.fromEntries(
  ROOM_THINGS.map((thing) => [thing.id, thing]),
);

/**
 * Returns the things that go in one spot.
 *
 * @param {Spot} spot
 * @returns {RoomThing[]}
 */
export function thingsIn(spot) {
  return ROOM_THINGS.filter((thing) => thing.spot === spot);
}

/**
 * The 6 rooms a player decorates, as the house has them at the start.
 *
 * @type {{id: string, name: string, line: string, decor: Decor}[]}
 */
export const ROOMS = [
  {
    id: "loomRoom",
    name: "Loom room",
    line: "Up under the roof, where everything in the house is woven.",
    decor: {
      walls: { id: "woven" },
      floor: { id: "boards" },
      rug: { id: "runner", dye: "coral" },
      window: { id: "archedWindow", dye: "gold" },
      hanging: { id: "tapestry" },
      big: { id: "loom" },
      corner: { id: "yarnBasket" },
    },
  },
  {
    id: "bedroom",
    name: "Bedroom",
    line: "For a long sleep after a long day of looking good.",
    decor: {
      walls: { id: "starsWall" },
      floor: { id: "carpet", dye: "blue" },
      rug: { id: "roundRug", dye: "gold" },
      window: { id: "moonWindow" },
      hanging: { id: "yarnShelf" },
      big: { id: "bed" },
      above: { id: "starMobile" },
    },
  },
  {
    id: "bath",
    name: "Bath",
    line: "Fur takes a while to dry.",
    decor: {
      walls: { id: "tilesWall", dye: "teal" },
      floor: { id: "checkers" },
      rug: { id: "shag" },
      window: { id: "roundWindow" },
      hanging: { id: "mirror" },
      big: { id: "tub" },
      corner: { id: "cactus" },
    },
  },
  {
    id: "guestRoom",
    name: "Guest room",
    line: "Bare, until a guest says how they like it.",
    decor: { walls: { id: "paint" }, floor: { id: "boards" } },
  },
  {
    id: "parlor",
    name: "Parlor",
    line: "Where a guest waits to be dressed.",
    decor: {
      walls: { id: "stripes" },
      floor: { id: "boards" },
      rug: { id: "braided", dye: "coral" },
      window: { id: "squareWindow" },
      hanging: { id: "portrait" },
      big: { id: "sofa" },
      corner: { id: "floorLamp" },
      above: { id: "pendant" },
    },
  },
  {
    id: "kitchen",
    name: "Kitchen",
    line: "Tea at 4, and crumbs in the fur by 5.",
    decor: {
      walls: { id: "tilesWall", dye: "cotton" },
      floor: { id: "checkers", dye: "coral" },
      window: { id: "windowBox" },
      hanging: { id: "clock" },
      big: { id: "stove" },
      corner: { id: "plant" },
      above: { id: "hangingPlant" },
    },
  },
];

/** The rooms, by id. */
export const ROOM = Object.fromEntries(ROOMS.map((room) => [room.id, room]));

/**
 * The contrast a pale thing, or a fuzzball's pale fur, must reach against the
 * wall or floor behind it.
 */
export const THING_STANDS_OUT = 2;

/** The spots whose things stand against the walls, and against the floor. */
const BEFORE = /** @type {const} */ ({
  walls: ["window", "hanging", "above", "big", "corner"],
  floor: ["rug", "big", "corner"],
});

/**
 * Returns the dye a wall or a floor is drawn in: its own, or in a light
 * palette a tone deeper where a pale thing or pale fur would not stand out
 * from it.
 *
 * @param {Dye} dye
 * @param {"walls" | "floor"} spot
 * @param {Decor} decor
 * @param {Palette} palette
 * @param {string} [fur]
 * @returns {Dye}
 */
function behind(dye, spot, decor, palette, fur) {
  if (palette.mode !== "light") return dye;
  const quiet = spot === "walls" ? WALL : GROUND;
  const surface = (/** @type {number} */ deep) =>
    mix(mix(dye.main, palette.text, deep), palette.edge, quiet);
  const fronts = BEFORE[spot].flatMap((one) => {
    const placed = decor[one];
    return placed
      ? [dyeOf(palette, placed.dye ?? ROOM_THING[placed.id].dye).main]
      : [];
  });
  if (fur) fronts.push(fur);
  const deep = deeperFor(surface, fronts, THING_STANDS_OUT);
  return deep
    ? {
        ...dye,
        main: mix(dye.main, palette.text, deep),
        dark: mix(dye.dark, palette.text, deep),
        light: mix(dye.light, palette.text, deep),
      }
    : dye;
}

/**
 * Returns the color of the plate a thing is shown on by itself: the
 * palette's own, or a tone deeper where a pale thing would not show on it.
 *
 * @param {string} id
 * @param {Palette} palette
 * @param {string} [dye]
 * @returns {string}
 */
export function plateOf(id, palette, dye) {
  const main = dyeOf(palette, dye ?? ROOM_THING[id].dye).main;
  const plate = (/** @type {number} */ deep) =>
    mix(palette.well, palette.text, deep);
  return plate(deeperFor(plate, [main], THING_STANDS_OUT));
}

/**
 * Draws a room: a square 400 units a side with its middle at the origin, its
 * things back to front. A fuzzball is drawn over it by whoever asks.
 *
 * @param {Decor} decor
 * @param {Palette} palette
 * @param {Partial<Record<Spot, Shift>>} [shifts] How a moment has moved things.
 * @param {string} [fur] The fur color of a fuzzball standing in the room.
 * @returns {string}
 */
export function roomSvg(decor, palette, shifts = {}, fur) {
  let out = "";
  for (const spot of SPOT_ORDER) {
    const placed = decor[spot];
    if (!placed) continue;
    const thing = ROOM_THING[placed.id];
    const dye = dyeOf(palette, placed.dye ?? thing.dye);
    const drawn = thing.draw(
      spot === "walls" || spot === "floor"
        ? behind(dye, spot, decor, palette, fur)
        : dye,
      palette,
    );
    const shift = shifts[spot];
    const [cx, cy, half] = thing.view;
    const light = placed.lit ? ANSWERS[placed.id]?.light : undefined;
    if (light) {
      const glow = dyeOf(palette, "gold");
      const [lx, ly, wide] = light;
      const dark = palette.mode === "dark";
      out +=
        disc(
          cx + lx * half,
          cy + ly * half,
          wide * half,
          dark ? glow.light : glow.main,
          `opacity="${dark ? 0.2 : 0.24}"`,
        ) +
        disc(
          cx + lx * half,
          cy + ly * half,
          wide * half * 0.62,
          glow.light,
          `opacity="${dark ? 0.22 : 0.4}"`,
        );
    }
    if (!shift) {
      out += drawn;
      continue;
    }
    const [, top, , height] = SPOTS[spot].box;
    const py =
      shift.pivot === "top"
        ? top
        : shift.pivot === "bottom"
          ? top + height
          : cy;
    const { dx = 0, dy = 0, scale = 1, turn = 0, alpha = 1 } = shift;
    const { sx = 1, sy = 1 } = shift;
    out += group(
      `translate(${r1(cx + dx)} ${r1(py + dy)}) rotate(${r1(turn)}) scale(${r1(scale * sx * 1000) / 1000} ${r1(scale * sy * 1000) / 1000}) translate(${r1(-cx)} ${r1(-py)})`,
      drawn,
      alpha < 1 ? `opacity="${r1(alpha * 100) / 100}"` : "",
    );
  }
  return out;
}

/**
 * Draws one thing by itself, as its tile shows it.
 *
 * @param {string} id
 * @param {Palette} palette
 * @param {number} cx
 * @param {number} cy
 * @param {number} half Half the width of the picture.
 * @param {string} [dye]
 * @returns {string}
 */
export function decorAlone(id, palette, cx, cy, half, dye) {
  const thing = ROOM_THING[id];
  const [vx, vy, vh] = thing.view;
  return group(
    `translate(${r1(cx)} ${r1(cy)}) scale(${r1((half / vh) * 1000) / 1000}) translate(${r1(-vx)} ${r1(-vy)})`,
    thing.draw(dyeOf(palette, dye ?? thing.dye), palette),
  );
}

/**
 * Says in words what a room holds, for a screen reader.
 *
 * @param {string} name The room's name.
 * @param {Decor} decor
 * @returns {string}
 */
export function decorWords(name, decor) {
  const things = SPOT_ORDER.map((spot) => decor[spot])
    .filter((placed) => placed !== undefined)
    .map((placed) => ROOM_THING[placed.id].name.toLowerCase());
  return `The ${name.toLowerCase()}: ${things.join(", ")}.`;
}
