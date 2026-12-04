/**
 * The dressing room's whole screen as one drawing, for a phone held upright
 * and for a wide window, with the places a tap can land. The page shows it,
 * and the mocks are pictures of it, so they cannot differ.
 */

import { BACKDROPS } from "../../art/backdrops.mjs";
import { CHARGES, CUTS, PATTERNS, body, eyes } from "../../art/doll.mjs";
import {
  bow,
  box,
  disc,
  group,
  mix,
  r1,
  shape,
  stroke,
  svg,
  text,
} from "../../art/kit.mjs";
import { lianaDye, lianaMark } from "../../art/liana.mjs";
import { CLING_SPOTS, ON_STAGE, lookWords, stageSvg } from "../../art/look.mjs";
import { dyeOf } from "../../art/palette.mjs";
import {
  ROOM,
  ROOMS,
  ROOM_THING,
  decorAlone,
  decorWords,
  plateOf,
  roomSvg,
  thingsIn,
} from "../../art/room.mjs";
import { ANSWERS, SPOTS, SPOT_ORDER } from "../../art/room-plan.mjs";
import { ITEM, STYLES, itemsOf } from "../../art/wardrobe.mjs";
import { GUESTS } from "../../requests/guests.mjs";
import { LIANA_SAYS } from "../../requests/liana.mjs";
import { REQUESTS, SETS } from "../../requests/requests.mjs";
import { ALBUM, dyeWord, giftOf, wishWords } from "../rules.mjs";
import { icon } from "./icons.mjs";
import { dyedFx, idle } from "./motion.mjs";
import { cloth, lip, lipOf, patch, stitchRing, threadOf } from "./trim.mjs";

/** @import { Look } from "../../art/look.mjs" */
/** @import { Decor, Spot } from "../../art/room-plan.mjs" */
/** @import { Guest } from "../../requests/guests.mjs" */
/** @import { Palette } from "../../art/palette.mjs" */
/** @import { Request } from "../rules.mjs" */
/** @import { Wardrobe } from "../solve.mjs" */
/** @import { Frame } from "./motion.mjs" */
/** @import { Thread, Trim } from "./trim.mjs" */

/** The game's name, as the bar shows it. */
export const TITLE = "Liana's House of Loom";

/**
 * Returns how strongly a room's screen is decorated.
 *
 * @param {Room} room
 * @returns {Trim}
 */
const trimOf = (room) => room.trim ?? "stitched";

/**
 * Returns the thread a room's panels are sewn in: the color of the fur of
 * the fuzzball on its stage.
 *
 * @param {Room} room
 * @returns {Thread}
 */
const furThread = (room) =>
  threadOf(room.palette, dyeOf(room.palette, room.look.dye));

/** The two shapes the sketch draws, in CSS pixels. */
export const SHAPES = { phone: { w: 390, h: 844 }, wide: { w: 1280, h: 720 } };

/** The shelves, in the order their tabs stand, each with its parts. */
export const TABS = [
  {
    id: "fur",
    name: "Fur",
    parts: [
      { id: "cut", name: "Cut" },
      { id: "color", name: "Color" },
      { id: "pattern", name: "Pattern" },
      { id: "static", name: "Static" },
    ],
  },
  { id: "face", name: "Face", parts: [{ id: "face", name: "Face" }] },
  { id: "hat", name: "Hats", parts: [{ id: "hat", name: "Hats" }] },
  {
    id: "glasses",
    name: "Glasses",
    parts: [{ id: "glasses", name: "Glasses" }],
  },
  { id: "neck", name: "Neck", parts: [{ id: "neck", name: "Neck" }] },
  {
    id: "clinger",
    name: "Clingers",
    parts: [{ id: "clinger", name: "Clingers" }],
  },
  {
    id: "scene",
    name: "Scene",
    parts: [
      { id: "seat", name: "Seat" },
      { id: "backdrop", name: "Backdrop" },
    ],
  },
];

/** The shelves of a room being decorated, one for each spot or pair of spots. */
export const DEN_TABS = [
  {
    id: "walls",
    name: "Walls",
    parts: [
      { id: "walls", name: "Walls" },
      { id: "floor", name: "Floor" },
    ],
  },
  { id: "rug", name: "Rug", parts: [{ id: "rug", name: "Rug" }] },
  { id: "window", name: "Window", parts: [{ id: "window", name: "Window" }] },
  { id: "hanging", name: "Wall", parts: [{ id: "hanging", name: "Wall" }] },
  { id: "big", name: "Furniture", parts: [{ id: "big", name: "Furniture" }] },
  { id: "corner", name: "Corner", parts: [{ id: "corner", name: "Corner" }] },
  { id: "above", name: "Above", parts: [{ id: "above", name: "Above" }] },
];

/**
 * Returns the shelves a screen shows: the fuzzball's, or a room's while one
 * is decorated.
 *
 * @param {{den?: string | undefined}} room
 * @returns {{id: string, name: string, parts: {id: string, name: string}[]}[]}
 */
export function tabsOf(room) {
  return room.den ? DEN_TABS : TABS;
}

/**
 * @typedef {object} Tile One thing on a shelf.
 * @property {"none" | "item" | "cut" | "dye" | "pattern" | "charge" | "backdrop" | "decor"} kind
 * @property {string} id
 * @property {string} name
 * @property {boolean} have Whether the wardrobe holds it yet.
 * @property {boolean} on Whether the look wears it.
 * @property {readonly string[]} styles
 */

/**
 * @typedef {object} Visit A request being played, or a guest being put up.
 * @property {string} [label] What the visit is called where not "Request".
 * @property {number} number
 * @property {Request | Guest} request
 * @property {boolean[]} granted
 */

/**
 * @typedef {{kind: "arrives"}
 *   | {kind: "done", stars: number, lit?: number, gift?: string}
 *   | {kind: "requests", stars: number[], open: number, guests?: number[], guestOpen?: number}
 *   | {kind: "house", stars?: number, says?: string}
 *   | {kind: "looks", looks: Look[]}
 *   | {kind: "picture"}} Card
 */

/**
 * @typedef {object} Room Everything one frame of the screen is drawn from.
 * @property {Palette} palette
 * @property {"phone" | "wide"} shape
 * @property {Look} look
 * @property {string} tab
 * @property {string} part
 * @property {number} page
 * @property {Wardrobe} wardrobe
 * @property {number} clock The room's clock, in ms, which a fuzzball at rest breathes by.
 * @property {Visit} [visit]
 * @property {Frame} [frame] The moment playing, where one is.
 * @property {number} [pressed] The shelf's tile being pressed.
 * @property {Card} [card]
 * @property {boolean} [canUndo]
 * @property {boolean} [lessMotion]
 * @property {Record<string, Decor>} [house] Every room of the house as it is decorated.
 * @property {string} [den] The room of the house being decorated, where one is.
 * @property {Set<string>} [decorHave] The room things a game has.
 * @property {Trim} [trim] How strongly the screen is decorated: stitched,
 *   where it is not said.
 */

/**
 * @typedef {object} Hit A place a tap can land, and what it does.
 * @property {number} x
 * @property {number} y
 * @property {number} w
 * @property {number} h
 * @property {string} act
 * @property {string} name What a screen reader calls it.
 * @property {boolean} [on] Whether it is the chosen one of its row, where a
 *   row has one: a thing worn, the dye in use, the open tab, the page shown,
 *   the room you are in.
 */

/**
 * Returns the things on the open shelf, the worn slots' first being nothing
 * at all.
 *
 * @param {Room} room
 * @returns {Tile[]}
 */
export function shelfOf(room) {
  if (room.den) {
    const spot = /** @type {Spot} */ (room.part);
    const placed = (room.house?.[room.den] ?? ROOM[room.den].decor)[spot];
    /** @type {Tile[]} */
    const things = thingsIn(spot).map((thing) => ({
      kind: "decor",
      id: thing.id,
      name: thing.name,
      have: room.decorHave?.has(thing.id) ?? true,
      on: placed?.id === thing.id,
      styles: thing.styles,
    }));
    return SPOTS[spot].must
      ? things
      : [
          {
            kind: "none",
            id: "none",
            name: "Nothing",
            have: true,
            on: placed === undefined,
            styles: [],
          },
          ...things,
        ];
  }
  const { look, wardrobe, part } = room;
  /** @type {Tile[]} */
  const none = [
    {
      kind: "none",
      id: "none",
      name: "Nothing",
      have: true,
      on: false,
      styles: [],
    },
  ];
  switch (part) {
    case "cut":
      return Object.values(CUTS).map((cut) => ({
        kind: "cut",
        id: cut.id,
        name: cut.name,
        have: wardrobe.cuts.includes(cut.id),
        on: look.cut === cut.id,
        styles: [],
      }));
    case "color":
      return room.palette.dyeOrder.map((id) => ({
        kind: "dye",
        id,
        name: dyeWord(id),
        have: true,
        on: look.dye === id,
        styles: [],
      }));
    case "pattern":
      return PATTERNS.map((pattern) => ({
        kind: "pattern",
        id: pattern.id,
        name: pattern.name,
        have: wardrobe.patterns.includes(pattern.id),
        on: (look.pattern ?? "plain") === pattern.id,
        styles: [],
      }));
    case "static":
      return CHARGES.map((charge, i) => ({
        kind: "charge",
        id: String(i),
        name: charge.name,
        have: true,
        on: look.charge === i,
        styles: [],
      }));
    case "backdrop":
      return [
        ...Object.values(BACKDROPS).map((backdrop) => ({
          kind: /** @type {const} */ ("backdrop"),
          id: backdrop.id,
          name: backdrop.name,
          have: wardrobe.backdrops.includes(backdrop.id),
          on: (look.backdrop ?? "plain") === backdrop.id,
          styles: backdrop.styles,
        })),
        ...ROOMS.map((den) => ({
          kind: /** @type {const} */ ("backdrop"),
          id: `room:${den.id}`,
          name: den.name,
          have: true,
          on: look.backdrop === `room:${den.id}`,
          styles: [],
        })),
      ];
    case "clinger":
      return itemsOf("clinger").map((item) => ({
        kind: "item",
        id: item.id,
        name: item.name,
        have: wardrobe.items.clinger.includes(item.id),
        on: (look.clingers ?? []).some((clinger) => clinger.id === item.id),
        styles: item.styles,
      }));
    default: {
      const slot = /** @type {"hat" | "glasses" | "neck" | "face" | "seat"} */ (
        part
      );
      none[0].on = look[slot] === undefined;
      return [
        ...none,
        ...itemsOf(slot).map((item) => ({
          kind: /** @type {const} */ ("item"),
          id: item.id,
          name: item.name,
          have: wardrobe.items[slot].includes(item.id),
          on: look[slot]?.id === item.id,
          styles: item.styles,
        })),
      ];
    }
  }
}

/**
 * Returns where everything on the screen lies, for a shape.
 *
 * @param {"phone" | "wide"} shape
 * @returns {{bar: number, strip: {x: number, y: number, w: number, h: number}, stage: {x: number, y: number, size: number}, tabs: {x: number, y: number, w: number, h: number}, sub: {x: number, y: number, w: number, h: number}, grid: {x: number, y: number, cols: number, rows: number, tile: number, gap: number}, dots: number}}
 */
export function layoutOf(shape) {
  if (shape === "phone") {
    return {
      bar: 52,
      strip: { x: 12, y: 58, w: 366, h: 124 },
      stage: { x: 30, y: 190, size: 330 },
      tabs: { x: 13, y: 525, w: 52, h: 52 },
      sub: { x: 15, y: 581, w: 360, h: 52 },
      grid: { x: 15, y: 636, cols: 4, rows: 2, tile: 84, gap: 8 },
      dots: 831,
    };
  }
  return {
    bar: 56,
    strip: { x: 24, y: 76, w: 308, h: 620 },
    stage: { x: 352, y: 76, size: 576 },
    tabs: { x: 948, y: 76, w: 44, h: 52 },
    sub: { x: 948, y: 136, w: 308, h: 52 },
    grid: { x: 948, y: 196, cols: 3, rows: 4, tile: 97, gap: 8.5 },
    dots: 628,
  };
}

/**
 * Returns the middle of the nth tile of the open page, on the screen.
 *
 * @param {"phone" | "wide"} shape
 * @param {number} index The tile's place on its page.
 * @returns {[number, number]}
 */
export function tilePlace(shape, index) {
  const { grid } = layoutOf(shape);
  const col = index % grid.cols;
  const row = Math.floor(index / grid.cols);
  return [
    grid.x + col * (grid.tile + grid.gap) + grid.tile / 2,
    grid.y + row * (grid.tile + grid.gap) + grid.tile / 2,
  ];
}

/**
 * Turns a place on the screen into the doll's own units.
 *
 * @param {"phone" | "wide"} shape
 * @param {Look} look
 * @param {number} px
 * @param {number} py
 * @returns {[number, number]}
 */
export function toDoll(shape, look, px, py) {
  const { stage } = layoutOf(shape);
  const k = stage.size / 400;
  const off = look.seat ? ON_STAGE.seated : ON_STAGE.standing;
  const x = (px - stage.x - stage.size / 2) / k;
  const y = (py - stage.y - stage.size / 2) / k;
  return [
    x / ON_STAGE.scale,
    (y - ON_STAGE.ground) / ON_STAGE.scale + ON_STAGE.ground - off,
  ];
}

/**
 * Splits words into lines that fit a width, by a rough measure of the face.
 *
 * @param {string} words
 * @param {number} size The type's size.
 * @param {number} width
 * @returns {string[]}
 */
export function linesOf(words, size, width) {
  const most = Math.floor(width / (size * 0.52));
  /** @type {string[]} */
  const lines = [];
  let line = "";
  for (const word of words.split(" ")) {
    if (line && (line + " " + word).length > most) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + " " + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Splits a line of thanks as the result card's gift shows it, which has room
 * for 2 lines.
 *
 * @param {string} thanks
 * @returns {string[]}
 */
export function thanksLines(thanks) {
  return linesOf(thanks, 11.5, 218);
}

/**
 * Draws a small fuzzball, as a tile and the bar's mark show one.
 *
 * @param {Palette} palette
 * @param {number} cx
 * @param {number} cy
 * @param {number} half
 * @param {{cut?: string, dye?: string, charge?: number, pattern?: string, second?: string}} [coat]
 * @returns {string}
 */
function miniFuzz(palette, cx, cy, half, coat = {}) {
  return group(
    `translate(${r1(cx)} ${r1(cy)}) scale(${r1((half / 150) * 1000) / 1000})`,
    body({
      cut: coat.cut ?? "round",
      charge: coat.charge ?? 1,
      dye: dyeOf(palette, coat.dye ?? "blue"),
      pattern: coat.pattern ?? "plain",
      second: dyeOf(palette, coat.second ?? "cotton"),
    }) + eyes("rest", palette),
  );
}

/**
 * Draws a thing by itself, as its tile and a gift show it.
 *
 * @param {string} id
 * @param {Palette} palette
 * @param {number} cx
 * @param {number} cy
 * @param {number} half
 * @param {string} [dye]
 * @returns {string}
 */
export function thingAlone(id, palette, cx, cy, half, dye) {
  const item = ITEM[id];
  const [vx, vy, vh] = item.view;
  const ink = dyeOf(palette, dye ?? item.dye);
  return group(
    `translate(${r1(cx)} ${r1(cy)}) scale(${r1((half / vh) * 1000) / 1000}) translate(${r1(-vx)} ${r1(-vy)})`,
    (item.behind ? item.behind(ink, palette) : "") + item.draw(ink, palette),
  );
}

let tiles = 0;

/**
 * Draws a shelf's tile.
 *
 * @param {Room} room
 * @param {Tile} tile
 * @param {number} x
 * @param {number} y
 * @param {number} size
 * @param {number} [scale]
 * @returns {string}
 */
function drawTile(room, tile, x, y, size, scale = 1) {
  const p = room.palette;
  const { look } = room;
  const cx = x + size / 2;
  const cy = y + size / 2 - 7;
  const half = size * 0.3;
  let picture = "";
  switch (tile.kind) {
    case "none":
      picture = icon("cross", cx - 13, cy - 13, 26, p.dim);
      break;
    case "item":
      picture = thingAlone(
        tile.id,
        p,
        cx,
        cy,
        ITEM[tile.id].slot === "clinger" ? half * 0.72 : half,
        look[/** @type {"hat"} */ (ITEM[tile.id].slot)]?.id === tile.id
          ? look[/** @type {"hat"} */ (ITEM[tile.id].slot)]?.dye
          : undefined,
      );
      break;
    case "cut":
      picture = miniFuzz(p, cx, cy, half * 1.08, {
        cut: tile.id,
        dye: look.dye,
      });
      break;
    case "dye":
      picture = miniFuzz(p, cx, cy, half * 1.08, {
        cut: "smooth",
        dye: tile.id,
      });
      break;
    case "pattern":
      picture = miniFuzz(p, cx, cy, half * 1.08, {
        cut: look.cut,
        dye: look.dye,
        pattern: tile.id,
        second: look.second ?? "cotton",
      });
      break;
    case "charge":
      picture = miniFuzz(p, cx, cy, half * 0.98, {
        cut: look.cut,
        dye: look.dye,
        charge: Number(tile.id),
      });
      break;
    case "backdrop": {
      const id = `fz-tile-${++tiles}`;
      picture =
        `<clipPath id="${id}"><rect x="${r1(cx - half * 1.2)}" y="${r1(cy - half * 1.02)}" width="${r1(half * 2.4)}" height="${r1(half * 2.04)}" rx="8"/></clipPath>` +
        group(
          "",
          group(
            `translate(${r1(cx)} ${r1(cy - half * 0.2)}) scale(${r1(((half * 1.2) / 200) * 1000) / 1000})`,
            tile.id.startsWith("room:")
              ? roomSvg(
                  room.house?.[tile.id.slice(5)] ??
                    ROOM[tile.id.slice(5)].decor,
                  p,
                )
              : BACKDROPS[tile.id].draw(p),
          ),
          `clip-path="url(#${id})"`,
        );
      break;
    }
    case "decor": {
      const id = `fz-tile-${++tiles}`;
      const thing = ROOM_THING[tile.id];
      const placed = room.den
        ? (room.house?.[room.den] ?? ROOM[room.den].decor)[thing.spot]
        : undefined;
      const dye = placed?.id === tile.id ? placed.dye : undefined;
      const plate = plateOf(tile.id, p, dye);
      picture =
        `<clipPath id="${id}"><rect x="${r1(cx - half * 1.25)}" y="${r1(cy - half * 1.08)}" width="${r1(half * 2.5)}" height="${r1(half * 2.16)}" rx="8"/></clipPath>` +
        group(
          "",
          (plate === p.well
            ? ""
            : box(
                cx - half * 1.25,
                cy - half * 1.08,
                half * 2.5,
                half * 2.16,
                8,
                plate,
              )) + decorAlone(tile.id, p, cx, cy, half * 1.08, dye),
          `clip-path="url(#${id})"`,
        );
      break;
    }
  }
  const styles =
    room.visit && tile.have
      ? tile.styles
          .slice(0, 2)
          .map((style, i) => icon(style, x + 6 + i * 15, y + 6, 13, p.dim))
          .join("")
      : "";
  const count =
    room.part === "clinger"
      ? (look.clingers ?? []).filter((clinger) => clinger.id === tile.id).length
      : 0;
  const badge = tile.on
    ? disc(x + size - 13, y + 13, 9, p.accent) +
      (count > 1
        ? text(x + size - 13, y + 16.6, String(count), 10.5, p.onAccent, {
            weight: 700,
            anchor: "middle",
          })
        : icon("check", x + size - 19, y + 7, 12, p.onAccent))
    : "";
  const locked = tile.have
    ? ""
    : box(x, y, size, size, 16, p.page, 0, 'opacity="0.62"') +
      icon("gift", cx - 10, cy - 10, 20, p.dim);
  return group(
    scale === 1
      ? ""
      : `translate(${r1(cx)} ${r1(y + size / 2)}) scale(${r1(scale * 1000) / 1000}) translate(${r1(-cx)} ${r1(-(y + size / 2))})`,
    (trimOf(room) === "plain" ? "" : lip(p, x, y, size, size, 16, p.well)) +
      box(
        x,
        y,
        size,
        size,
        16,
        p.well,
        0,
        tile.on
          ? `stroke="${p.accent}" stroke-width="2.5"`
          : `stroke="${p.edge}" stroke-width="1"`,
      ) +
      picture +
      styles +
      text(
        cx,
        y + size - 9,
        tile.name,
        size > 90 ? 11 : 10,
        tile.have ? p.text : p.dim,
        {
          anchor: "middle",
          weight: tile.on ? 600 : 500,
        },
      ) +
      locked +
      badge,
  );
}

/**
 * Draws a pill button.
 *
 * @param {Palette} p
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} label
 * @param {{primary?: boolean, icon?: string, dim?: boolean, trim?: Trim}} [options]
 * @returns {string}
 */
function pill(p, x, y, w, h, label, options = {}) {
  const fill = options.primary ? p.accent : p.raised;
  const ink = options.primary ? p.onAccent : options.dim ? p.dim : p.text;
  const mark = options.icon;
  const textX = x + w / 2 + (mark ? 10 : 0);
  const trim = options.trim ?? "plain";
  return (
    (trim === "plain" ? "" : lip(p, x, y, w, h, h / 2, fill, 2.5)) +
    box(
      x,
      y,
      w,
      h,
      h / 2,
      fill,
      0,
      options.primary ? "" : `stroke="${p.edge}" stroke-width="1"`,
    ) +
    (trim === "fancy" && options.primary
      ? stitchRing(x, y, w, h, h / 2, ink, 3.5, 'opacity="0.4"')
      : "") +
    (mark
      ? icon(mark, textX - label.length * 3.7 - 24, y + h / 2 - 9, 18, ink)
      : "") +
    text(textX, y + h / 2 + 4.6, label, 13.5, ink, {
      anchor: "middle",
      weight: 600,
    })
  );
}

/**
 * Draws a round button holding an icon.
 *
 * @param {Palette} p
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {string} mark
 * @param {boolean} [dim]
 * @param {boolean} [padded] Whether it has a padded edge under it.
 * @returns {string}
 */
function roundButton(p, cx, cy, radius, mark, dim = false, padded = false) {
  return (
    (padded ? disc(cx, cy + 2.5, radius, lipOf(p, p.raised)) : "") +
    disc(cx, cy, radius, p.raised, `stroke="${p.edge}" stroke-width="1"`) +
    icon(
      mark,
      cx - radius * 0.55,
      cy - radius * 0.55,
      radius * 1.1,
      dim ? mix(p.dim, p.raised, 0.5) : p.text,
    )
  );
}

/**
 * Draws a wish's line: its mark, then its words.
 *
 * @param {Palette} p
 * @param {Request["wishes"][number]} wish
 * @param {boolean} granted
 * @param {number} x
 * @param {number} y
 * @param {number} [scale]
 * @param {number} [size]
 * @returns {string}
 */
function wishLine(p, wish, granted, x, y, scale = 1, size = 13) {
  const r = size * 0.62;
  const mark = granted
    ? disc(x + 9, y, r, p.good) +
      icon(
        "check",
        x + 9 - r * 0.66,
        y - r * 0.66,
        r * 1.32,
        p.onAccent === "#ffffff" ? "#ffffff" : p.page,
      )
    : disc(x + 9, y, r - 0.8, "none", `stroke="${p.dim}" stroke-width="1.6"`) +
      (wish.kind === "secret"
        ? text(x + 9, y + r * 0.46, "?", r * 1.3, p.dim, {
            anchor: "middle",
            weight: 700,
          })
        : "");
  return group(
    scale === 1
      ? ""
      : `translate(${r1(x + 9)} ${r1(y)}) scale(${r1(scale * 1000) / 1000}) translate(${r1(-x - 9)} ${r1(-y)})`,
    mark +
      text(
        x + 26,
        y + size * 0.36,
        wishWords(wish, granted),
        size,
        granted ? p.text : p.text,
        {
          weight: granted ? 600 : 500,
        },
      ),
  );
}

/**
 * Draws stars in a row, lit up to a count that may end part-way through one.
 *
 * @param {Palette} p
 * @param {number} cx
 * @param {number} y
 * @param {number} size
 * @param {number} lit
 * @returns {string}
 */
function starRow(p, cx, y, size, lit) {
  let out = "";
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * size * 1.25 - size / 2;
    const share = Math.max(0, Math.min(1, lit - i));
    out += icon("starOff", x, y, size, p.dim);
    if (share > 0) {
      const grow =
        0.6 + 0.4 * share + (share < 1 ? 0.25 * Math.sin(share * Math.PI) : 0);
      out += group(
        `translate(${r1(x + size / 2)} ${r1(y + size / 2)}) scale(${r1(grow * 100) / 100}) translate(${r1(-x - size / 2)} ${r1(-y - size / 2)})`,
        icon("star", x, y, size, p.warning),
      );
    }
  }
  return out;
}

/**
 * Draws the open shelf: its parts or dyes, its tiles and its pages' dots.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawShelf(room, hits) {
  const p = room.palette;
  const layout = layoutOf(room.shape);
  const { sub, grid } = layout;
  const tabs = tabsOf(room);
  const tab = tabs.find((t) => t.id === room.tab) ?? tabs[0];
  const shelf = shelfOf(room);
  const perPage = grid.cols * grid.rows;
  const pages = Math.max(1, Math.ceil(shelf.length / perPage));
  const page = Math.min(room.page, pages - 1);
  let out = "";
  let line = "";
  /** @type {string | undefined} */
  let dyed;
  /** @type {string | undefined} */
  let dyeNow;
  if (tab.parts.length > 1) {
    const w = sub.w / tab.parts.length;
    out += box(
      sub.x,
      sub.y,
      sub.w,
      28,
      14,
      p.well,
      0,
      `stroke="${p.edge}" stroke-width="1"`,
    );
    tab.parts.forEach((part, i) => {
      const on = part.id === room.part;
      if (on)
        out += box(
          sub.x + i * w + 2,
          sub.y + 2,
          w - 4,
          24,
          12,
          p.raised,
          0,
          `stroke="${p.accent}" stroke-width="1.5"`,
        );
      out += text(
        sub.x + i * w + w / 2,
        sub.y + 18.4,
        part.name,
        12,
        on ? p.text : p.dim,
        {
          anchor: "middle",
          weight: on ? 700 : 500,
        },
      );
      hits.push({
        x: sub.x + i * w,
        y: sub.y,
        w,
        h: 28,
        act: `part:${part.id}`,
        name: part.name,
      });
    });
  }
  const { look } = room;
  const placed = room.den
    ? (room.house?.[room.den] ?? ROOM[room.den].decor)[
        /** @type {Spot} */ (room.part)
      ]
    : undefined;
  if (room.den && placed) {
    const thing = ROOM_THING[placed.id];
    if (tab.parts.length === 1) {
      out +=
        text(sub.x, sub.y + 17, thing.name, 13, p.text, { weight: 700 }) +
        text(
          sub.x + thing.name.length * 7.8 + 12,
          sub.y + 17,
          thing.styles.map((style) => STYLES[style].name).join(", "),
          12,
          p.dim,
        );
    }
    dyed = thing.spot;
    dyeNow = placed.dye ?? thing.dye;
  } else if (room.den) {
    out += text(sub.x, sub.y + 17, "Nothing here", 13, p.dim, { weight: 600 });
  }
  switch (room.den ? "" : room.part) {
    case "":
      break;
    case "cut":
      line = CUTS[look.cut].line;
      break;
    case "color":
      line = `${dyeOf(p, look.dye).name} fur.`;
      break;
    case "static":
      line = CHARGES[look.charge].line + " Or hold the fuzzball.";
      break;
    case "pattern":
      if ((look.pattern ?? "plain") !== "plain") {
        dyed = "second";
        dyeNow = look.second ?? "cotton";
      } else {
        line = "One color all over.";
      }
      break;
    case "backdrop":
      line =
        BACKDROPS[look.backdrop ?? "plain"]?.name ??
        `The ${ROOM[(look.backdrop ?? "").slice(5)]?.name.toLowerCase()}, as you decorated it.`;
      break;
    case "clinger": {
      const clingers = look.clingers ?? [];
      const last = clingers[clingers.length - 1];
      out += text(
        sub.x,
        sub.y + 17,
        `${clingers.length} of ${CLING_SPOTS.length} in the fur`,
        12.5,
        p.text,
        { weight: 600 },
      );
      if (clingers.length) {
        out += pill(p, sub.x + sub.w - 92, sub.y, 92, 26, "Shake off", {
          trim: trimOf(room),
        });
        hits.push({
          x: sub.x + sub.w - 92,
          y: sub.y,
          w: 92,
          h: 26,
          act: "shake",
          name: "Shake off",
        });
      }
      if (last) {
        dyed = "clinger";
        dyeNow = last.dye ?? ITEM[last.id].dye;
      }
      break;
    }
    default: {
      const slot = /** @type {"hat" | "glasses" | "neck" | "face" | "seat"} */ (
        room.part
      );
      const worn = look[slot];
      if (worn) {
        const item = ITEM[worn.id];
        if (tab.parts.length === 1) {
          out +=
            text(sub.x, sub.y + 17, item.name, 13, p.text, { weight: 700 }) +
            text(
              sub.x + item.name.length * 7.4 + 10,
              sub.y + 17,
              item.styles.map((style) => STYLES[style].name).join(", "),
              12,
              p.dim,
            );
        }
        dyed = slot;
        dyeNow = worn.dye ?? item.dye;
      } else if (tab.parts.length === 1) {
        out += text(sub.x, sub.y + 17, "Nothing on", 13, p.dim, {
          weight: 600,
        });
      }
    }
  }
  if (line) out += text(sub.x + 2, sub.y + 46, line, 12, p.dim);
  if (dyed) {
    const order = p.dyeOrder;
    const step = sub.w / order.length;
    order.forEach((id, i) => {
      const cx = sub.x + step * i + step / 2;
      const cy = sub.y + 40;
      const on = id === dyeNow;
      out +=
        disc(
          cx,
          cy,
          on ? 11 : 9.5,
          p.dyes[id].main,
          on
            ? `stroke="${p.text}" stroke-width="2.5"`
            : `stroke="${p.edge}" stroke-width="1"`,
        ) +
        (on
          ? icon(
              "check",
              cx - 5.5,
              cy - 5.5,
              11,
              p.mode === "dark" ? p.page : "#ffffff",
            )
          : "");
      hits.push({
        x: cx - step / 2,
        y: cy - 13,
        w: step,
        h: 26,
        act: `swatch:${id}`,
        name: p.dyes[id].name,
        on,
      });
    });
  }
  shelf.slice(page * perPage, (page + 1) * perPage).forEach((tile, i) => {
    const [cx, cy] = tilePlace(room.shape, i);
    const x = cx - grid.tile / 2;
    const y = cy - grid.tile / 2;
    const pressed = room.pressed === page * perPage + i;
    out += drawTile(
      room,
      tile,
      x,
      y,
      grid.tile,
      pressed ? (room.frame?.tile ?? 0.94) : 1,
    );
    hits.push({
      x,
      y,
      w: grid.tile,
      h: grid.tile,
      act: `tile:${page * perPage + i}`,
      name: tile.have ? tile.name : `${tile.name}, not yet given`,
      on: tile.on,
    });
  });
  if (pages > 1) {
    const mid =
      grid.x + (grid.cols * grid.tile + (grid.cols - 1) * grid.gap) / 2;
    for (let i = 0; i < pages; i++) {
      const cx = mid + (i - (pages - 1) / 2) * 22;
      out += disc(
        cx,
        layout.dots,
        i === page ? 4.5 : 3.5,
        i === page ? p.accent : p.edge,
      );
      hits.push({
        x: cx - 11,
        y: layout.dots - 12,
        w: 22,
        h: 24,
        act: `page:${i}`,
        name: `Page ${i + 1} of ${pages}`,
        on: i === page,
      });
    }
  }
  return out;
}

/**
 * Draws the tabs, one a shelf.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawTabs(room, hits) {
  const p = room.palette;
  const { tabs } = layoutOf(room.shape);
  const kept = room.visit?.request.keeps ?? [];
  const all = tabsOf(room);
  let out =
    trimOf(room) === "fancy"
      ? box(
          tabs.x - 4,
          tabs.y - 3,
          tabs.w * all.length + 8,
          tabs.h + 6,
          16,
          p.well,
        ) +
        stitchRing(
          tabs.x - 4,
          tabs.y - 3,
          tabs.w * all.length + 8,
          tabs.h + 6,
          16,
          p.edge,
          3,
        )
      : "";
  all.forEach((tab, i) => {
    const x = tabs.x + i * tabs.w;
    const on = tab.id === room.tab;
    const locked = kept.includes(/** @type {never} */ (tab.id));
    if (on)
      out +=
        (trimOf(room) === "plain"
          ? ""
          : lip(p, x + 2, tabs.y, tabs.w - 4, tabs.h, 14, p.raised, 2.5)) +
        box(
          x + 2,
          tabs.y,
          tabs.w - 4,
          tabs.h,
          14,
          p.raised,
          0,
          `stroke="${p.accent}" stroke-width="1.5"`,
        );
    out +=
      icon(
        tab.id,
        x + tabs.w / 2 - 12,
        tabs.y + 7,
        24,
        on ? p.accent : locked ? p.edge : p.dim,
      ) +
      text(
        x + tabs.w / 2,
        tabs.y + tabs.h - 8,
        tab.name,
        room.shape === "phone" ? 10 : 8.4,
        on ? p.text : p.dim,
        {
          anchor: "middle",
          weight: on ? 700 : 500,
        },
      ) +
      (locked ? icon("lock", x + tabs.w - 18, tabs.y + 3, 12, p.dim) : "");
    hits.push({
      x,
      y: tabs.y,
      w: tabs.w,
      h: tabs.h,
      act: `tab:${tab.id}`,
      name: locked ? `${tab.name}, locked` : tab.name,
      on,
    });
  });
  return out;
}

/**
 * Draws the strip that says what is asked: a request's wishes and Done, or
 * the dressing room's own buttons.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawStrip(room, hits) {
  const p = room.palette;
  const { strip } = layoutOf(room.shape);
  const wide = room.shape === "wide";
  const { visit } = room;
  const trim = trimOf(room);
  let out = patch(
    p,
    strip.x,
    strip.y,
    strip.w,
    strip.h,
    18,
    trim,
    furThread(room),
    "strip",
  );
  const x = strip.x + 16;
  if (visit) {
    const { request } = visit;
    out +=
      text(
        x,
        strip.y + (wide ? 32 : 24),
        `${visit.label ?? "Request"} ${visit.number}`,
        11.5,
        p.dim,
        { weight: 600 },
      ) +
      text(
        x,
        strip.y + (wide ? 58 : 44),
        request.name,
        wide ? 22 : 17,
        p.text,
        { weight: 700 },
      );
    let y = strip.y + (wide ? 84 : 0);
    if (wide) {
      for (const line of linesOf(request.says, 14, strip.w - 32)) {
        out += text(x, y, line, 14, p.dim);
        y += 20;
      }
      y += 16;
    } else {
      y = strip.y + 64;
    }
    request.wishes.forEach((wish, i) => {
      const scale = room.frame?.chip?.[0] === i ? room.frame.chip[1] : 1;
      out += wishLine(
        p,
        wish,
        visit.granted[i],
        x,
        y + i * (wide ? 30 : 19.5),
        scale,
        wide ? 14 : 12.5,
      );
    });
    const done = wide
      ? { x: strip.x + 16, y: strip.y + strip.h - 76, w: strip.w - 32, h: 44 }
      : { x: strip.x + strip.w - 84, y: strip.y + 12, w: 72, h: 34 };
    out += pill(p, done.x, done.y, done.w, done.h, "Done", {
      primary: true,
      trim,
    });
    hits.push({ ...done, act: "done", name: "Done" });
    if (request.keeps) {
      const kept = `Keeps its ${request.keeps.join(" and ")}`;
      out += wide
        ? icon("lock", x, y + 98, 14, p.dim) +
          text(x + 20, y + 109, kept, 12.5, p.dim)
        : icon("lock", strip.x + strip.w - 112, strip.y + 56, 12, p.dim) +
          text(strip.x + strip.w - 96, strip.y + 66, kept, 10.5, p.dim);
    }
    if (request.photo && wide) {
      out += group(
        `translate(${r1(strip.x + strip.w / 2)} ${r1(strip.y + 400)}) rotate(-3) scale(0.36)`,
        box(-214, -214, 428, 468, 10, "#ffffff") +
          stageSvg(request.photo, p, {}, { corner: 4 }),
      );
    }
  } else {
    const den = room.den ? ROOM[room.den] : undefined;
    const words = den ? den.line : lookWords(room.look, p);
    out +=
      text(
        x,
        strip.y + (wide ? 32 : 24),
        den ? "The house" : "Dressing room",
        11.5,
        p.dim,
        {
          weight: 600,
        },
      ) +
      text(
        x,
        strip.y + (wide ? 58 : 44),
        den ? den.name : "Anything goes",
        wide ? 22 : 17,
        p.text,
        { weight: 700 },
      );
    let y = strip.y + (wide ? 86 : 68);
    for (const line of linesOf(
      words,
      wide ? 14 : 12,
      strip.w - (wide ? 32 : 30),
    ).slice(0, wide ? 6 : 2)) {
      out += text(x, y, line, wide ? 14 : 12, p.dim);
      y += wide ? 20 : 16;
    }
    const buttons = wide
      ? [
          {
            x: strip.x + 16,
            y: strip.y + strip.h - 180,
            w: strip.w - 32,
            h: 44,
            act: "house",
            label: "House",
            mark: "house",
            primary: true,
          },
          {
            x: strip.x + 16,
            y: strip.y + strip.h - 128,
            w: strip.w - 32,
            h: 44,
            act: den ? "dress" : "looks",
            label: den ? "Dress up" : "Looks",
            mark: den ? "fur" : "album",
            primary: false,
          },
          {
            x: strip.x + 16,
            y: strip.y + strip.h - 76,
            w: strip.w - 32,
            h: 44,
            act: "picture",
            label: "Picture",
            mark: "camera",
            primary: false,
          },
        ]
      : [
          {
            x: strip.x + strip.w - (den ? 218 : 196),
            y: strip.y + 12,
            w: den ? 110 : 88,
            h: 34,
            act: den ? "dress" : "looks",
            label: den ? "Dress up" : "Looks",
            mark: den ? "fur" : "album",
            primary: false,
          },
          {
            x: strip.x + strip.w - 102,
            y: strip.y + 12,
            w: 90,
            h: 34,
            act: "picture",
            label: "Picture",
            mark: "camera",
            primary: true,
          },
        ];
    for (const b of buttons) {
      out += pill(p, b.x, b.y, b.w, b.h, b.label, {
        primary: b.primary,
        icon: b.mark,
        trim,
      });
      hits.push({ x: b.x, y: b.y, w: b.w, h: b.h, act: b.act, name: b.label });
    }
  }
  return out;
}

/**
 * Returns the room of the house a look stands in, or none where it stands
 * on a backdrop.
 *
 * @param {Look} look
 * @returns {string | undefined}
 */
export function roomStood(look) {
  return look.backdrop?.startsWith("room:")
    ? look.backdrop.slice(5)
    : undefined;
}

/**
 * Draws the stage and the buttons at its corners.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawStage(room, hits) {
  const p = room.palette;
  const { stage } = layoutOf(room.shape);
  const k = stage.size / 400;
  const frame = room.frame;
  const look = frame?.look ?? room.look;
  const pose = frame ? frame.pose : room.lessMotion ? {} : idle(room.clock);
  const fur = dyeOf(p, look.dye).main;
  const cx = stage.x + stage.size / 2;
  const cy = stage.y + stage.size / 2;
  let out = group(
    `translate(${r1(cx)} ${r1(cy)}) scale(${r1(k * 1000) / 1000})`,
    stageSvg(look, p, pose, {
      corner: 30 / Math.max(1, k * 0.9),
      fx: dyedFx(frame?.fx ?? "", fur),
      ...(frame?.wipe ? { wipe: frame.wipe } : {}),
      ...(room.house ? { house: room.house } : {}),
      ...(frame?.shifts ? { shifts: frame.shifts } : {}),
      ...(frame?.roomFx ? { roomFx: frame.roomFx } : {}),
      ...(room.den
        ? { room: room.house?.[room.den] ?? ROOM[room.den].decor, small: true }
        : {}),
    }),
  );
  /**
   * Adds a button over each of a room's spots, or those whose thing
   * answers a tap.
   *
   * @param {Decor} decor
   * @param {boolean} answering Whether only spots whose thing answers get one.
   * @returns {void}
   */
  const spotHits = (decor, answering) => {
    for (const spot of SPOT_ORDER) {
      const [left, top, width, height] = SPOTS[spot].box;
      const placed = decor[spot];
      const thing = placed ? ROOM_THING[placed.id] : undefined;
      if (answering && !(placed && ANSWERS[placed.id])) continue;
      hits.push({
        x: cx + left * k,
        y: cy + top * k,
        w: width * k,
        h: height * k,
        act: `spot:${spot}`,
        name: thing
          ? `${SPOTS[spot].name}: ${thing.name}, ${dyeOf(p, placed?.dye ?? thing.dye).name}${placed?.lit ? ", lit" : ""}`
          : `${SPOTS[spot].name}: nothing`,
      });
    }
  };
  if (room.den) spotHits(room.house?.[room.den] ?? ROOM[room.den].decor, false);
  hits.push(
    room.den
      ? {
          x: cx - stage.size * 0.15,
          y: cy + stage.size * 0.13,
          w: stage.size * 0.3,
          h: stage.size * 0.3,
          act: "doll",
          name: `The fuzzball. ${decorWords(ROOM[room.den].name, room.house?.[room.den] ?? ROOM[room.den].decor)}`,
        }
      : {
          x: cx - stage.size * 0.24,
          y: cy - stage.size * 0.14,
          w: stage.size * 0.48,
          h: stage.size * 0.48,
          act: "doll",
          name: "The fuzzball. Hold it, or press Enter, to charge its fur.",
        },
  );
  // In the dressing room, the things of the room the look stands in that
  // answer a tap, under the fuzzball.
  const stood = room.den ? undefined : roomStood(look);
  if (stood) spotHits(room.house?.[stood] ?? ROOM[stood].decor, true);
  if (frame?.flash) {
    out += box(
      stage.x,
      stage.y,
      stage.size,
      stage.size,
      24,
      "#ffffff",
      0,
      `opacity="${r1(frame.flash * 85) / 100}"`,
    );
  }
  const r = room.shape === "wide" ? 24 : 20;
  const inset = r + 12;
  const corners = [
    {
      x: stage.x + inset,
      y: stage.y + inset,
      mark: "undo",
      act: "undo",
      name: "Undo",
      dim: !room.canUndo,
    },
    {
      x: stage.x + stage.size - inset,
      y: stage.y + inset,
      mark: "dice",
      act: "surprise",
      name: "Surprise me",
      dim: false,
    },
    {
      x: stage.x + inset,
      y: stage.y + stage.size - inset,
      mark: "restart",
      act: "restart",
      name: "Restart",
      dim: false,
    },
  ];
  for (const corner of corners) {
    out += roundButton(
      p,
      corner.x,
      corner.y,
      r,
      corner.mark,
      corner.dim,
      trimOf(room) !== "plain",
    );
    hits.push({
      x: corner.x - 22,
      y: corner.y - 22,
      w: 44,
      h: 44,
      act: corner.act,
      name: corner.name,
    });
  }
  if (frame?.flying) {
    const fly = frame.flying;
    const item = ITEM[fly.id];
    const off = look.seat ? ON_STAGE.seated : ON_STAGE.standing;
    const [vx, vy] =
      item.slot === "clinger" ? [0, 0] : [item.view[0], item.view[1]];
    const sx = cx + k * ON_STAGE.scale * (fly.x + vx);
    const sy =
      cy +
      k *
        (ON_STAGE.ground +
          ON_STAGE.scale * (fly.y + vy + off - ON_STAGE.ground));
    out += group(
      `translate(${r1(sx)} ${r1(sy)}) rotate(${r1(fly.turn)}) scale(${r1(k * ON_STAGE.scale * fly.scale * 1000) / 1000}) translate(${r1(-vx)} ${r1(-vy)})`,
      (item.behind ? item.behind(dyeOf(p, fly.dye ?? item.dye), p) : "") +
        item.draw(dyeOf(p, fly.dye ?? item.dye), p),
      fly.alpha < 1 ? `opacity="${r1(fly.alpha * 100) / 100}"` : "",
    );
  }
  return out;
}

/**
 * Draws the bar across the top, as the house's game bar stands in the build.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawBar(room, hits) {
  const p = room.palette;
  const { w } = SHAPES[room.shape];
  const { bar } = layoutOf(room.shape);
  let out =
    box(0, 0, w, bar, 0, mix(p.page, p.panel, 0.35)) +
    box(0, bar - 1, w, 1, 0, p.edge) +
    lianaMark(p, 28, bar / 2, 17) +
    text(50, bar / 2 + 5.5, TITLE, room.shape === "wide" ? 20 : 15.5, p.text, {
      weight: 700,
    });
  const buttons = [
    { mark: "sound", act: "sound", name: "Sound" },
    { mark: "house", act: "house", name: "House" },
    { mark: "help", act: "help", name: "How to play" },
    { mark: "gear", act: "settings", name: "Settings" },
  ].slice(0, room.shape === "wide" ? 4 : 3);
  buttons.reverse().forEach((button, i) => {
    const cx = w - 30 - i * 44;
    out += roundButton(p, cx, bar / 2, 17, button.mark);
    hits.push({
      x: cx - 22,
      y: bar / 2 - 22,
      w: 44,
      h: 44,
      act: button.act,
      name: button.name,
    });
  });
  return out;
}

/**
 * Draws the house's front door, where requests and guests arrive, as a
 * picture 400 units a side with its middle at the origin.
 *
 * @param {Palette} p
 * @param {number} [stars] The stars a game has earned, shown on the mat.
 * @returns {string}
 */
function doorSvg(p, stars) {
  const door = dyeOf(p, "teal");
  const brass = dyeOf(p, "gold");
  const mat = dyeOf(p, "coral");
  return (
    box(-200, -200, 400, 400, 0, mix(p.well, p.raised, 0.5)) +
    box(-200, 120, 400, 80, 0, mix(p.well, p.page, 0.6)) +
    box(-92, -150, 184, 276, 14, door.dark) +
    shape(
      "M-80 120V-70A80 80 0 0 1 80 -70V120Z",
      door.main,
      `stroke="${door.dark}" stroke-width="5"`,
    ) +
    disc(
      0,
      -74,
      34,
      mix(p.page, door.light, 0.35),
      `stroke="${door.dark}" stroke-width="5"`,
    ) +
    stroke("M0 -108V-40M-34 -74H34", door.dark, 4) +
    disc(52, 26, 10, brass.main, `stroke="${brass.dark}" stroke-width="3"`) +
    stroke("M132 -112q0 -22 18 -22", brass.dark, 5) +
    shape(
      "M126 -66q0 -44 24 -44q24 0 24 44l8 14h-64Z",
      brass.main,
      `stroke="${brass.dark}" stroke-width="3" stroke-linejoin="round"`,
    ) +
    disc(150, -46, 7, brass.dark) +
    box(
      -96,
      130,
      192,
      44,
      10,
      mat.main,
      0,
      `stroke="${mat.dark}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"`,
    ) +
    (stars === undefined
      ? ""
      : icon("star", -44, 136, 32, p.warning) +
        text(-6, 163, String(stars), 30, "#ffffff", { weight: 700 }))
  );
}

/**
 * Draws the card over the room, where one is open.
 *
 * @param {Room} room
 * @param {Hit[]} hits
 * @returns {string}
 */
function drawCard(room, hits) {
  const { card, palette: p, visit } = room;
  if (!card) return "";
  const { w, h } = SHAPES[room.shape];
  const rise = room.frame?.card ?? 1;
  if (rise <= 0) return "";
  const sheet = card.kind === "arrives" || card.kind === "done";
  const cw =
    card.kind === "house" && room.shape === "wide"
      ? 446
      : Math.min(350, w - 32);
  const x = sheet && room.shape === "wide" ? w - cw - 20 : (w - cw) / 2;
  const veil = box(
    0,
    0,
    w,
    h,
    0,
    "#02060d",
    0,
    `opacity="${r1((sheet ? 0.28 : 0.55) * rise * 100) / 100}"`,
  );
  const trim = trimOf(room);
  const thread =
    card.kind === "house"
      ? threadOf(p, lianaDye(p))
      : card.kind === "requests"
        ? threadOf(p, dyeOf(p, "teal"))
        : furThread(room);
  let inner = "";
  let ch = 0;
  /** @type {{label: string, act: string, primary?: boolean}[]} */
  let buttons = [];
  const head = (/** @type {string} */ small, /** @type {string} */ big) =>
    text(x + cw / 2, 34, small, 12, p.dim, { anchor: "middle", weight: 600 }) +
    text(x + cw / 2, 62, big, 21, p.text, { anchor: "middle", weight: 700 });
  if (card.kind === "arrives" && visit) {
    const { request } = visit;
    inner += head(`${visit.label ?? "Request"} ${visit.number}`, request.name);
    let y = 92;
    const room4 = request.photo ? cw - 48 - 118 : cw - 48;
    for (const line of linesOf(request.says, 14, room4)) {
      inner += text(x + 24, y, line, 14, p.text);
      y += 20;
    }
    if (request.photo) {
      inner += group(
        `translate(${r1(x + cw - 76)} ${r1(134)}) rotate(4) scale(0.25)`,
        box(-214, -214, 428, 468, 10, "#ffffff") +
          stageSvg(request.photo, p, {}, { corner: 4 }),
      );
      y = Math.max(y, 196);
    }
    y += 8;
    request.wishes.forEach((wish, i) => {
      inner += wishLine(
        p,
        wish,
        visit.granted[i],
        x + 24,
        y + 8 + i * 25,
        1,
        14,
      );
    });
    y += 3 * 25 + 4;
    if (request.keeps) {
      inner +=
        icon("lock", x + 24, y - 2, 14, p.dim) +
        text(
          x + 44,
          y + 9,
          `Keeps its ${request.keeps.join(" and ")}.`,
          12.5,
          p.dim,
        );
      y += 24;
    }
    ch = y + 66;
    buttons = [{ label: "Start", act: "card:start", primary: true }];
  } else if (card.kind === "done" && visit) {
    const { request } = visit;
    const title =
      card.stars === 3
        ? "3 wishes granted!"
        : card.stars === 0
          ? "No wishes granted"
          : `${card.stars} ${card.stars === 1 ? "wish" : "wishes"} granted`;
    inner += head(
      `${visit.label ?? "Request"} ${visit.number}: ${request.name}`,
      title,
    );
    inner += starRow(
      p,
      x + cw / 2,
      74,
      34,
      card.lit ?? room.frame?.stars ?? card.stars,
    );
    let y = 132;
    request.wishes.forEach((wish, i) => {
      inner += wishLine(p, wish, visit.granted[i], x + 24, y + i * 24, 1, 13.5);
    });
    y += 3 * 24 - 4;
    const untold = request.wishes.find(
      (wish, i) => wish.kind === "secret" && !visit.granted[i],
    );
    if (untold && untold.kind === "secret") {
      inner += text(x + 24, y + 12, `A hint: "${untold.hint}"`, 12, p.dim, {
        more: 'font-style="italic"',
      });
      y += 24;
    }
    // A gift shows when it is new, and again as yours whenever all 3 wishes
    // are granted, since the visitor's thanks is said over it.
    const given = card.gift ?? (card.stars === 3 ? request.gift : undefined);
    if (given) {
      const gift = giftOf(given);
      y += 6;
      inner += box(
        x + 20,
        y,
        cw - 40,
        66,
        16,
        p.well,
        0,
        `stroke="${p.edge}" stroke-width="1"`,
      );
      inner +=
        gift.kind === "item"
          ? thingAlone(gift.id, p, x + 56, y + 33, 23)
          : gift.kind === "room"
            ? decorAlone(gift.id, p, x + 56, y + 33, 24)
            : gift.kind === "cut"
              ? miniFuzz(p, x + 56, y + 33, 27, {
                  cut: gift.id,
                  dye: request.arrives.dye,
                })
              : gift.kind === "pattern"
                ? miniFuzz(p, x + 56, y + 33, 27, {
                    pattern: gift.id,
                    dye: request.arrives.dye,
                  })
                : icon("scene", x + 41, y + 18, 30, p.dim);
      inner += text(
        x + 96,
        y + 23,
        `${card.gift ? "New" : "Yours"}: ${gift.name}`,
        13.5,
        p.text,
        { weight: 700 },
      );
      if (trim !== "plain")
        inner += stitchRing(
          x + 20,
          y,
          cw - 40,
          66,
          16,
          threadOf(p, lianaDye(p)).stitch,
          4,
        );
      inner += lianaMark(p, x + cw - 40, y + 2, 15, "happy");
      thanksLines(
        card.stars === 3 ? request.thanks : "Thank you! Liana wove you this.",
      )
        .slice(0, 2)
        .forEach((line, i) => {
          inner += text(x + 96, y + 40 + i * 14.5, line, 11.5, p.dim);
        });
      y += 66;
    }
    ch = y + 72;
    const keep = visit.label ? "Keep decorating" : "Keep dressing";
    const last = visit.number >= (visit.label ? GUESTS : REQUESTS).length;
    buttons =
      card.stars > 0 && !last
        ? [
            {
              label: visit.label
                ? `Next ${visit.label.toLowerCase()}`
                : "Next request",
              act: "card:next",
              primary: true,
            },
            { label: keep, act: "card:back" },
          ]
        : [
            { label: keep, act: "card:back", primary: true },
            {
              label: visit.label ? "Choose a guest" : "Choose a request",
              act: "requests",
            },
          ];
  } else if (card.kind === "house") {
    const says = linesOf(card.says ?? LIANA_SAYS.waiting, 14.5, cw - 110);
    const down = says.length > 1 ? 0 : 9;
    inner +=
      lianaMark(p, x + 50, 50, 30, "happy") +
      text(x + 90, 36 + down, "Liana", 12, p.dim, { weight: 600 }) +
      says
        .slice(0, 2)
        .map((line, i) =>
          text(x + 90, 56 + down + i * 19, line, 14.5, p.text, {
            weight: 600,
          }),
        )
        .join("");
    const gap = 8;
    const size = (cw - 40 - 2 * gap) / 3;
    const rowH = size + 24;
    const top = 120;
    const left = x + 20;
    const mid = x + cw / 2;
    const right = left + 3 * size + 2 * gap;
    const eave = top + size + 6;
    const here = room.den ?? (visit ? "door" : "dress");
    const roof = dyeOf(p, "coral");
    inner +=
      box(right - size * 0.5, top - 30, 20, 44, 3, roof.dark) +
      shape(
        `M${r1(left - 14)} ${r1(eave)}L${r1(mid - size - gap / 2 - 10)} ${r1(top - 10)}L${r1(mid)} ${r1(top - 34)}L${r1(mid + size + gap / 2 + 10)} ${r1(top - 10)}L${r1(right + 14)} ${r1(eave)}Z`,
        roof.main,
        `stroke="${roof.dark}" stroke-width="3" stroke-linejoin="round"`,
      ) +
      box(
        left - 8,
        eave,
        right - left + 16,
        2 * rowH + 32,
        10,
        p.well,
        0,
        `stroke="${p.edge}" stroke-width="1.5"`,
      );
    /** @type {{id: string, name: string, act: string}[][]} */
    const floors = [
      [
        { id: "loomRoom", name: "Loom room", act: "room:loomRoom" },
        { id: "guestRoom", name: "Guest room", act: "room:guestRoom" },
      ],
      [
        { id: "bedroom", name: "Bedroom", act: "room:bedroom" },
        { id: "dress", name: "Dressing room", act: "card:dress" },
        { id: "bath", name: "Bath", act: "room:bath" },
      ],
      [
        { id: "parlor", name: "Parlor", act: "room:parlor" },
        { id: "door", name: "Front door", act: "requests" },
        { id: "kitchen", name: "Kitchen", act: "room:kitchen" },
      ],
    ];
    floors.forEach((floor, row) => {
      const width = floor.length * size + (floor.length - 1) * gap;
      floor.forEach((place, col) => {
        const tx = mid - width / 2 + col * (size + gap);
        const ty = row ? top + size + 32 + (row - 1) * rowH : top;
        const clip = `fz-tile-${++tiles}`;
        const on = place.id === here;
        const k = r1((size / 400) * 1000) / 1000;
        const picture =
          place.id === "door"
            ? doorSvg(p, card.stars)
            : place.id === "dress"
              ? stageSvg(
                  room.look,
                  p,
                  {},
                  {
                    corner: 0,
                    ...(room.house ? { house: room.house } : {}),
                  },
                )
              : roomSvg(room.house?.[place.id] ?? ROOM[place.id].decor, p);
        inner +=
          (trim === "plain" ? "" : lip(p, tx, ty, size, size, 10, p.well)) +
          `<clipPath id="${clip}"><rect x="${r1(tx)}" y="${r1(ty)}" width="${r1(size)}" height="${r1(size)}" rx="10"/></clipPath>` +
          group(
            "",
            group(
              `translate(${r1(tx + size / 2)} ${r1(ty + size / 2)}) scale(${k})`,
              picture,
            ),
            `clip-path="url(#${clip})"`,
          ) +
          box(
            tx,
            ty,
            size,
            size,
            10,
            "none",
            0,
            `stroke="${on ? p.accent : p.edge}" stroke-width="${on ? 3 : 1}"`,
          ) +
          text(
            tx + size / 2,
            ty + size + (row ? 15 : 21),
            place.name,
            11.5,
            on ? p.text : p.dim,
            {
              anchor: "middle",
              weight: on ? 700 : 600,
            },
          );
        hits.push({
          x: tx,
          y: ty,
          w: size,
          h: rowH - 4,
          act: place.act,
          name:
            place.id === "door"
              ? "Front door: requests and guests"
              : place.name,
          on,
        });
      });
    });
    ch = top + size + 32 + 2 * rowH + 8 + 62;
    buttons = [{ label: "Close", act: "card:close", primary: true }];
  } else if (card.kind === "requests") {
    inner += head(
      `${REQUESTS.length} requests and ${GUESTS.length} guests`,
      "At the front door",
    );
    let y = 92;
    const guests = card.guests ?? [];
    let next = 1;
    /** @type {{name: string, count: number, first: number, guest: boolean}[]} */
    const rows = [
      ...SETS.map((set) => {
        const first = next;
        next += set.requests.length;
        return {
          name: set.name,
          count: set.requests.length,
          first,
          guest: false,
        };
      }),
      { name: "House guests", count: GUESTS.length, first: 1, guest: true },
    ];
    const longest = Math.max(...rows.map((row) => row.count));
    rows.forEach(({ name, count, first, guest }) => {
      const given = guest ? guests : card.stars;
      const earned = given
        .slice(first - 1, first - 1 + count)
        .reduce((a, b) => a + Math.max(0, b), 0);
      inner +=
        text(x + 20, y + 4, name, 14, p.text, { weight: 700 }) +
        text(x + cw - 20, y + 4, `${earned} of ${count * 3} stars`, 12, p.dim, {
          anchor: "end",
        });
      for (let i = 0; i < count; i++) {
        const number = first + i;
        const stars = given[number - 1] ?? -1;
        const open = number <= (guest ? (card.guestOpen ?? 0) : card.open);
        const tx = x + 20 + i * ((cw - 40 - 30) / (longest - 1));
        const now =
          visit?.number === number && (visit.label === "Guest") === guest;
        inner +=
          (open && trim !== "plain"
            ? lip(p, tx, y + 14, 30, 44, 9, p.well, 2)
            : "") +
          box(
            tx,
            y + 14,
            30,
            44,
            9,
            open ? p.well : p.page,
            0,
            `stroke="${now ? p.accent : p.edge}" stroke-width="${now ? 2.2 : 1}"`,
          ) +
          (open
            ? text(tx + 15, y + 34, String(number), 13, p.text, {
                anchor: "middle",
                weight: 700,
              }) +
              [0, 1, 2]
                .map((s) =>
                  icon(
                    s < stars ? "star" : "starOff",
                    tx + 3 + s * 8.4,
                    y + 42,
                    7.6,
                    s < stars ? p.warning : p.dim,
                  ),
                )
                .join("")
            : icon("lock", tx + 8, y + 28, 14, p.edge));
        if (open)
          hits.push({
            x: tx,
            y: y + 14,
            w: 30,
            h: 44,
            act: `${guest ? "guest" : "request"}:${number}`,
            name: `${guest ? "Guest" : "Request"} ${number}, ${Math.max(0, stars)} of 3 stars`,
            on: now,
          });
      }
      y += 80;
    });
    ch = y + 56;
    buttons = [
      { label: "Dressing room", act: "card:room" },
      { label: "Close", act: "card:close", primary: true },
    ];
  } else if (card.kind === "looks") {
    inner += head(`${card.looks.length} of ${ALBUM} kept`, "Looks");
    const size = (cw - 40 - 16) / 3;
    const cells = [undefined, ...card.looks];
    cells.forEach((look, i) => {
      const tx = x + 20 + (i % 3) * (size + 8);
      const ty = 84 + Math.floor(i / 3) * (size + 8);
      if (look) {
        inner += group(
          `translate(${r1(tx + size / 2)} ${r1(ty + size / 2)}) scale(${r1((size / 400) * 1000) / 1000})`,
          stageSvg(
            look,
            p,
            {},
            { corner: 44, ...(room.house ? { house: room.house } : {}) },
          ),
        );
        hits.push({
          x: tx,
          y: ty,
          w: size,
          h: size,
          act: `look:${i - 1}`,
          name: lookWords(look, p),
        });
      } else {
        inner +=
          box(
            tx,
            ty,
            size,
            size,
            16,
            p.well,
            0,
            `stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="5 5"`,
          ) +
          text(tx + size / 2, ty + size / 2 - 2, "+", 30, p.accent, {
            anchor: "middle",
            weight: 500,
          }) +
          text(
            tx + size / 2,
            ty + size / 2 + 22,
            "Keep this look",
            11,
            p.text,
            { anchor: "middle", weight: 600 },
          );
        hits.push({
          x: tx,
          y: ty,
          w: size,
          h: size,
          act: "look:keep",
          name: "Keep this look",
        });
      }
    });
    ch = 84 + Math.ceil(cells.length / 3) * (size + 8) + 62;
    buttons = [{ label: "Close", act: "card:close", primary: true }];
  } else if (card.kind === "picture") {
    inner += head("600 by 600, made on this device", "Your picture");
    const size = cw - 96;
    inner += group(
      `translate(${r1(x + cw / 2)} ${r1(86 + (size + 44) / 2)}) rotate(${r1(-3 * rise)})`,
      box(-size / 2 - 12, -size / 2 - 12, size + 24, size + 58, 8, "#ffffff") +
        group(
          `scale(${r1((size / 400) * 1000) / 1000})`,
          stageSvg(
            room.look,
            p,
            { face: "happy" },
            {
              corner: 6,
              ...(room.house ? { house: room.house } : {}),
              ...(room.den
                ? {
                    room: room.house?.[room.den] ?? ROOM[room.den].decor,
                    small: true,
                  }
                : {}),
            },
          ),
        ) +
        text(0, size / 2 + 30, TITLE, 15, "#3a4658", {
          anchor: "middle",
          weight: 700,
        }),
    );
    ch = 86 + size + 84 + 64;
    buttons = [
      { label: "Save picture", act: "card:save", primary: true },
      { label: "Share", act: "card:share" },
      { label: "Close", act: "card:close" },
    ];
  }
  const y0 =
    (sheet && room.shape === "phone"
      ? h - ch - 10
      : Math.max(16, (h - ch) / 2)) +
    (1 - rise) * 60;
  const bw = (cw - 40 - (buttons.length - 1) * 8) / buttons.length;
  let foot = "";
  buttons.forEach((button, i) => {
    const bx = x + 20 + i * (bw + 8);
    foot += pill(p, bx, ch - 58, bw, 40, button.label, {
      trim,
      ...(button.primary ? { primary: true } : {}),
    });
    hits.push({
      x: bx,
      y: y0 + ch - 58,
      w: bw,
      h: 40,
      act: button.act,
      name: button.label,
    });
  });
  for (const hit of hits.slice(0, hits.length - buttons.length)) hit.y += y0;
  return (
    veil +
    group(
      `translate(0 ${r1(y0)})`,
      patch(p, x, 0, cw, ch, 22, trim, thread, "card") +
        (trim === "fancy"
          ? bow(x + cw / 2, 1, 40, thread.felt, mix(thread.felt, p.page, 0.4))
          : "") +
        inner +
        foot,
      `opacity="${r1(Math.min(1, rise * 1.4) * 100) / 100}"`,
    )
  );
}

/**
 * Draws the whole screen.
 *
 * @param {Room} room
 * @returns {{svg: string, hits: Hit[], width: number, height: number}} The
 *   drawing, and the places a tap can land, the last drawn first.
 */
export function drawScreen(room) {
  const { w, h } = SHAPES[room.shape];
  /** @type {Hit[]} */
  const under = [];
  /** @type {Hit[]} */
  const over = [];
  const inner =
    cloth(room.palette, w, h, trimOf(room)) +
    drawBar(room, under) +
    drawStrip(room, under) +
    drawTabs(room, under) +
    drawShelf(room, under) +
    drawStage(room, under) +
    drawCard(room, over);
  return {
    svg: svg(w, h, inner),
    hits: room.card ? over.reverse() : under.reverse(),
    width: w,
    height: h,
  };
}
