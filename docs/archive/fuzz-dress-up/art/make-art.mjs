/**
 * Draws the art from scratch: a sheet for the fur, the faces, every shelf of
 * the wardrobe, the backdrops, the styles, some finished looks, the rooms of
 * the house, the things that go in them and the guests, each in both
 * palettes, and every thing as an SVG file of its own.
 *
 * Run it as `node docs/archive/fuzz-dress-up/art/make-art.mjs`.
 */

/**
 * @import { Look } from "./look.mjs"
 * @import { Palette } from "./palette.mjs"
 * @import { Decor, Spot } from "./room-plan.mjs"
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { GUESTS } from "../requests/guests.mjs";
import { lookOf } from "../requests/requests.mjs";
import { decorHave, judgeRoom } from "../sketch/house.mjs";
import { ICON_NAMES, icon } from "../sketch/room/icons.mjs";
import { BACKDROPS } from "./backdrops.mjs";
import { CHARGES, CUTS, FACES, PATTERNS, body, eyes, sparks } from "./doll.mjs";
import { box, group, svg, text } from "./kit.mjs";
import { LIANA, lianaMark, lianaSvg } from "./liana.mjs";
import { BARE, CLING_SPOTS, dollSvg, stageSvg } from "./look.mjs";
import { PALETTES, dyeOf } from "./palette.mjs";
import {
  ROOMS,
  ROOM_THINGS,
  decorAlone,
  plateOf,
  roomSvg,
  thingsIn,
} from "./room.mjs";
import { SPOTS, SPOT_ORDER } from "./room-plan.mjs";
import { ITEMS, SLOTS, STYLES, itemsOf } from "./wardrobe.mjs";

const sharp = createRequire(new URL("../../../../frontend/", import.meta.url))(
  "sharp",
);
const HERE = fileURLToPath(new URL(".", import.meta.url));

/**
 * @typedef {object} Cell One picture on a sheet, drawn in a square 400 units
 *   a side with its middle at the origin.
 * @property {string} name
 * @property {string} [note] A dimmer line under the name.
 * @property {string} drawing
 */

/**
 * Writes a sheet of pictures in rows, each with its name under it.
 *
 * @param {string} name The file's name, less its palette.
 * @param {Palette} p
 * @param {string} title
 * @param {Cell[]} cells
 * @param {{cols: number, cell?: number}} grid
 * @returns {Promise<string>} What was written.
 */
async function sheet(name, p, title, cells, { cols, cell = 200 }) {
  const gap = 14;
  const label = 40;
  const top = 56;
  const rows = Math.ceil(cells.length / cols);
  const width = gap + cols * (cell + gap);
  const height = top + rows * (cell + label + gap);
  let inner =
    box(0, 0, width, height, 0, p.page) +
    text(gap, 36, title, 22, p.text, { weight: 700 });
  cells.forEach((one, i) => {
    const x = gap + (i % cols) * (cell + gap) + cell / 2;
    const y = top + Math.floor(i / cols) * (cell + label + gap) + cell / 2;
    inner +=
      group(`translate(${x} ${y}) scale(${cell / 400})`, one.drawing) +
      text(x, y + cell / 2 + 19, one.name, 13.5, p.text, {
        anchor: "middle",
        weight: 600,
      }) +
      (one.note
        ? text(x, y + cell / 2 + 35, one.note, 11.5, p.dim, {
            anchor: "middle",
          })
        : "");
  });
  const file = `sheets/${name}-${p.id}.webp`;
  await sharp(Buffer.from(svg(width, height, inner)), { density: 108 })
    .webp({ quality: 84 })
    .toFile(HERE + file);
  return file;
}

/**
 * Draws a fuzzball on a plain tile, larger than it stands on a stage.
 *
 * @param {Palette} p
 * @param {string} doll
 * @param {number} [scale]
 * @returns {string}
 */
function onTile(p, doll, scale = 1.05) {
  return (
    box(-200, -200, 400, 400, 44, p.well) +
    group(`translate(0 14) scale(${scale})`, doll)
  );
}

/**
 * Says a thing's styles in words.
 *
 * @param {readonly string[]} styles
 * @returns {string}
 */
function stylesOf(styles) {
  return styles
    .map((style) => STYLES[/** @type {keyof typeof STYLES} */ (style)].name)
    .join(", ");
}

const FURS = [
  "blue",
  "coral",
  "gold",
  "green",
  "violet",
  "pink",
  "teal",
  "orange",
];
const SOME_CUTS = ["round", "curly", "tufts", "fringe", "topknot", "spiky"];

/**
 * Returns the looks the sheets show off, a few from each style.
 *
 * @returns {{name: string, look: Look}[]}
 */
function finishedLooks() {
  return [
    [
      "Beach day",
      {
        cut: "curly",
        dye: "coral",
        charge: 1,
        hat: "sunHat",
        glasses: "shades",
        neck: "garland",
        seat: "swimRing",
        backdrop: "beach",
      },
    ],
    [
      "Snow day",
      {
        cut: "topknot",
        dye: "violet",
        charge: 2,
        hat: "beanie",
        neck: "scarf",
        face: "cheeks",
        clingers: ["snowflake", "pompom"],
        backdrop: "snow",
      },
    ],
    [
      "Opening night",
      {
        cut: "smooth",
        dye: "cotton",
        charge: 0,
        hat: "topHat",
        glasses: "monocle",
        neck: "bowTie",
        face: "mustache",
        seat: "stool",
        backdrop: "stage",
      },
    ],
    [
      "Midnight",
      {
        cut: "spiky",
        dye: "lint",
        charge: 3,
        hat: "witchHat",
        neck: "cape",
        face: "fangs",
        clingers: ["spider", "moon"],
        seat: "cauldron",
        backdrop: "moonlit",
      },
    ],
    [
      "Game day",
      {
        cut: "mohawk",
        dye: "green",
        charge: 1,
        pattern: "stripes",
        second: "cotton",
        hat: "sweatband",
        glasses: "goggles",
        neck: "medal",
        seat: "skateboard",
        backdrop: "field",
      },
    ],
    [
      "Birthday",
      {
        cut: "bunches",
        dye: "gold",
        charge: 2,
        pattern: "spots",
        second: "pink",
        hat: "partyHat",
        glasses: "starSpecs",
        neck: "ruff",
        clingers: ["bow", "feather", "pompom"],
        seat: "giftBox",
        backdrop: "party",
      },
    ],
    [
      "Stargazer",
      {
        cut: "star",
        dye: "blue",
        charge: 1,
        pattern: "tips",
        second: "gold",
        hat: "antennae",
        glasses: "visor",
        neck: "starChain",
        clingers: ["star", "moon", "bolt"],
        seat: "cloud",
        backdrop: "space",
      },
    ],
    [
      "In the garden",
      {
        cut: "shaggy",
        dye: "lime",
        charge: 1,
        hat: "flowerCrown",
        face: "freckles",
        neck: "garland",
        clingers: ["daisy", "leaf", "ladybug"],
        seat: "flowerpot",
        backdrop: "meadow",
      },
    ],
    [
      "Royal",
      {
        cut: "swirl",
        dye: "pink",
        charge: 1,
        pattern: "dipped",
        second: "violet",
        hat: "crown",
        neck: "pearls",
        face: "lashes",
        clingers: ["heart"],
        seat: "cushion",
        backdrop: "stage",
      },
    ],
    [
      "Pirate",
      {
        cut: "fringe",
        dye: "teal",
        charge: 2,
        hat: "beret",
        glasses: "eyePatch",
        neck: "bandana",
        face: "brows",
        clingers: ["shell"],
        backdrop: "beach",
      },
    ],
    [
      "Sprout",
      {
        cut: "tufts",
        dye: "cocoa",
        charge: 1,
        pattern: "patch",
        second: "cotton",
        hat: "sprout",
        glasses: "roundSpecs",
        clingers: ["burr", "leaf"],
        seat: "flowerpot",
        backdrop: "meadow",
      },
    ],
    [
      "Bedtime",
      {
        cut: "round",
        dye: "orange",
        charge: 2,
        hat: "nightcap",
        face: "cheeks",
        neck: "scarf",
        clingers: ["moon", "button"],
        seat: "cloud",
        backdrop: "moonlit",
      },
    ],
  ].map(([name, short]) => ({
    name: /** @type {string} */ (name),
    look: lookOf(/** @type {Parameters<typeof lookOf>[0]} */ (short)),
  }));
}

/**
 * A guest room that grants each guest's 3 wishes, to show the guests by.
 *
 * @type {Decor[]}
 */
const GUEST_ROOMS = [
  {
    walls: { id: "paint" },
    floor: { id: "boards" },
    big: { id: "bed" },
    rug: { id: "roundRug" },
    window: { id: "squareWindow" },
    above: { id: "pendant" },
  },
  {
    walls: { id: "dots", dye: "lime" },
    floor: { id: "mat" },
    big: { id: "teaTable" },
    window: { id: "windowBox" },
    hanging: { id: "clock" },
    corner: { id: "plant" },
  },
  {
    walls: { id: "paint" },
    floor: { id: "boards" },
    rug: { id: "runner" },
    hanging: { id: "pennant" },
    big: { id: "toyChest" },
    corner: { id: "ballBin" },
    above: { id: "flags" },
  },
  {
    walls: { id: "starsWall" },
    floor: { id: "carpet", dye: "blue" },
    rug: { id: "starRug", dye: "violet" },
    window: { id: "moonWindow" },
    hanging: { id: "starMap" },
    big: { id: "bed" },
    above: { id: "starMobile" },
  },
  {
    walls: { id: "panels" },
    floor: { id: "boards" },
    rug: { id: "shag" },
    window: { id: "moonWindow" },
    hanging: { id: "cobweb" },
    big: { id: "bed" },
    corner: { id: "jackLantern" },
  },
  {
    walls: { id: "stripes" },
    floor: { id: "checkers" },
    rug: { id: "patchwork" },
    window: { id: "archedWindow" },
    hanging: { id: "mirror" },
    big: { id: "loom" },
    corner: { id: "floorLamp" },
    above: { id: "pendant" },
  },
];

/**
 * Draws the sheets of the house: its rooms, the things that go in them and
 * the guests who come to stay.
 *
 * @param {Palette} p
 * @returns {Promise<string>[]} What is being written.
 */
function houseSheets(p) {
  const standing = lookOf({ cut: "curly", dye: "teal", charge: 1 });
  /** @type {(decor: Decor, look: Look) => string} */
  const lived = (decor, look) =>
    stageSvg(look, p, {}, { corner: 44, room: decor, small: true });
  /** @type {(spots: Spot[]) => Cell[]} */
  const thingsOf = (spots) =>
    spots.flatMap((spot) =>
      thingsIn(spot).map((thing) => ({
        name: thing.name,
        note: [SPOTS[spot].name, ...thing.styles].join(", "),
        drawing:
          box(-200, -200, 400, 400, 44, plateOf(thing.id, p)) +
          decorAlone(thing.id, p, 0, 0, 172),
      })),
    );
  const have = decorHave(GUESTS.map(() => 0));
  const steps = SPOT_ORDER.map((spot, i) => ({
    name: `${i + 1}. ${SPOTS[spot].name}`,
    note: SPOTS[spot].must ? "Always filled" : "May be bare",
    drawing: group(
      "",
      roomSvg(
        /** @type {Decor} */ (
          Object.fromEntries(
            SPOT_ORDER.slice(0, i + 1).map((one) => [one, GUEST_ROOMS[5][one]]),
          )
        ),
        p,
      ),
    ),
  }));
  return [
    sheet(
      "rooms",
      p,
      "The 6 rooms, as the house has them at the start",
      ROOMS.map((room) => ({
        name: room.name,
        note: `${Object.keys(room.decor).length} of 8 spots filled`,
        drawing: lived(room.decor, standing),
      })),
      { cols: 3, cell: 320 },
    ),
    sheet(
      "room-walls-floors-windows",
      p,
      "Room things: 7 walls, 4 floors, 6 windows",
      thingsOf(["walls", "floor", "window"]),
      { cols: 6, cell: 190 },
    ),
    sheet(
      "room-wall-and-above",
      p,
      "Room things: 9 for the wall, 7 for above",
      thingsOf(["hanging", "above"]),
      { cols: 8, cell: 170 },
    ),
    sheet(
      "room-rugs-furniture-corners",
      p,
      "Room things: 7 rugs, 11 pieces of furniture, 9 for the corner",
      thingsOf(["rug", "big", "corner"]),
      { cols: 9, cell: 170 },
    ),
    sheet(
      "room-dyes",
      p,
      "Any room thing takes any of the 12 dyes",
      ["sofa", "stripes", "roundRug"].flatMap((id) =>
        p.dyeOrder.map((dye) => ({
          name: id === "sofa" ? dyeOf(p, dye).name : "",
          drawing:
            box(-200, -200, 400, 400, 44, plateOf(id, p, dye)) +
            decorAlone(id, p, 0, 0, 172, dye),
        })),
      ),
      { cols: 12, cell: 132 },
    ),
    sheet(
      "room-layers",
      p,
      "How a room is built up, back to front, then the fuzzball",
      [
        ...steps,
        {
          name: "9. The fuzzball",
          note: "Stands in the middle of the floor",
          drawing: lived(GUEST_ROOMS[5], standing),
        },
      ],
      { cols: 9, cell: 190 },
    ),
    sheet(
      "guests",
      p,
      "The 6 guests, each in a guest room that grants its 3 wishes",
      GUESTS.map((guest, i) => {
        const decor = GUEST_ROOMS[i];
        const missing = SPOT_ORDER.map((spot) => decor[spot]?.id).filter(
          (id) => id && !have.has(id),
        );
        if (judgeRoom(guest, decor).stars < 3 || missing.length) {
          throw new Error(
            `The room shown for ${guest.name} does not please it`,
          );
        }
        return {
          name: `${i + 1}. ${guest.name}`,
          note: guest.wishes.map((wish) => wish.words).join("; "),
          drawing: lived(decor, guest.arrives),
        };
      }),
      { cols: 3, cell: 340 },
    ),
  ];
}

/**
 * Draws the sheet of Liana, the fuzzball who keeps the house.
 *
 * @param {Palette} p
 * @returns {Promise<string>} What was written.
 */
function lianaSheet(p) {
  const customer =
    body({ cut: "round", charge: 1, dye: dyeOf(p, "blue") }) + eyes("rest", p);
  const plate = box(-200, -200, 400, 400, 44, p.well);
  return sheet(
    "liana",
    p,
    "Liana, who keeps the house and weaves its gifts",
    [
      {
        name: "Liana",
        note: "Berry fur, a fringe, 2 plaits, 3 ribbons",
        drawing: onTile(p, lianaSvg(p), 0.92),
      },
      {
        name: "Glad",
        note: "As she greets you",
        drawing: onTile(p, lianaSvg(p, { face: "happy" }), 0.92),
      },
      {
        name: "A wink",
        drawing: onTile(p, lianaSvg(p, { face: "wink", tilt: 4 }), 0.92),
      },
      {
        name: "A blink",
        drawing: onTile(p, lianaSvg(p, { face: "blink" }), 0.92),
      },
      {
        name: "Her plaits swing",
        note: "They follow her a beat late",
        drawing: onTile(p, lianaSvg(p, { sway: 11, tilt: -5 }), 0.92),
      },
      {
        name: "A hop",
        note: "When she has woven a gift",
        drawing: onTile(
          p,
          lianaSvg(p, { face: "happy", lift: 34, squash: 1.06, sway: -6 }),
          0.92,
        ),
      },
      {
        name: "Beside a customer",
        note: `${LIANA.scale * 100}% of a customer's size`,
        drawing:
          plate +
          group("translate(-82 34) scale(0.7)", customer) +
          group(
            `translate(96 ${34 + 70 * (1 - LIANA.scale)}) scale(${0.7 * LIANA.scale})`,
            lianaSvg(p),
          ),
      },
      {
        name: "Her mark",
        note: "On the bar, the house card and a gift",
        drawing:
          plate +
          lianaMark(p, -154, 112, 28) +
          lianaMark(p, -72, 84, 52, "happy") +
          lianaMark(p, 86, -10, 104),
      },
    ],
    { cols: 4, cell: 250 },
  );
}

/**
 * Draws every sheet in a palette.
 *
 * @param {Palette} p
 * @returns {Promise<string[]>} What was written.
 */
async function sheetsIn(p) {
  /** @type {Promise<string>[]} */
  const written = [lianaSheet(p)];

  const cuts = Object.values(CUTS);
  written.push(
    sheet(
      "cuts-and-static",
      p,
      "The 12 cuts, each at the 4 levels of static: Sleek, Soft, Fluffy, Frizzy",
      CHARGES.flatMap((charge, level) =>
        cuts.map((cut, i) => ({
          name: level === 0 ? cut.name : "",
          note: level === 0 ? "" : i === 0 ? charge.name : "",
          drawing: onTile(
            p,
            body({ cut: cut.id, charge: level, dye: dyeOf(p, p.dyeOrder[i]) }) +
              eyes(level === 3 ? "wide" : "rest", p) +
              (level === 3 ? sparks(p) : ""),
            0.98,
          ),
        })),
      ),
      { cols: 12, cell: 132 },
    ),
  );

  written.push(
    sheet(
      "dyes-and-patterns",
      p,
      "The 12 dyes and the 6 patterns",
      [
        ...p.dyeOrder.map((id, i) => ({
          name: dyeOf(p, id).name,
          note: dyeOf(p, id).main,
          drawing: onTile(
            p,
            body({
              cut: SOME_CUTS[i % SOME_CUTS.length],
              charge: 1,
              dye: dyeOf(p, id),
            }) + eyes("rest", p),
          ),
        })),
        ...PATTERNS.map((pattern, i) => ({
          name: pattern.name,
          note: pattern.line ?? "",
          drawing: onTile(
            p,
            body({
              cut: "round",
              charge: 1,
              dye: dyeOf(p, FURS[i]),
              pattern: pattern.id,
              second: dyeOf(p, FURS[(i + 4) % FURS.length]),
            }) + eyes("rest", p),
          ),
        })),
      ],
      { cols: 6, cell: 170 },
    ),
  );

  written.push(
    sheet(
      "faces",
      p,
      "The eyes do all the talking: 7 faces, no mouth",
      FACES.map((face, i) => ({
        name: face[0].toUpperCase() + face.slice(1),
        note: {
          rest: "At rest",
          blink: "As a thing lands",
          wide: "Watching a thing fly in",
          happy: "A wish granted",
          cross: "A thing it won't wear",
          sleepy: "Left alone a long while",
          wink: "A secret wish guessed",
        }[face],
        drawing: onTile(
          p,
          body({ cut: "round", charge: 1, dye: dyeOf(p, FURS[i]) }) +
            eyes(face, p),
        ),
      })),
      { cols: 7, cell: 190 },
    ),
  );

  for (const slot of SLOTS) {
    const things = itemsOf(slot);
    const title = {
      hat: "Hats",
      glasses: "Glasses",
      neck: "Neck",
      face: "Face",
      clinger: "Clingers, which stick in the fur by static",
      seat: "Seats",
    }[slot];
    written.push(
      sheet(
        `wardrobe-${slot}`,
        p,
        `${title}: ${things.length} things`,
        things.map((item, i) => {
          /** @type {Look} */
          const look = {
            ...BARE,
            dye: FURS[(i + (slot === "clinger" ? 2 : 0)) % FURS.length],
            cut: SOME_CUTS[i % 3],
            charge: 1,
            ...(slot === "clinger"
              ? {
                  clingers: CLING_SPOTS.slice(0, 1 + (i % 4)).map((s) => ({
                    id: item.id,
                    ...s,
                  })),
                }
              : { [slot]: { id: item.id } }),
          };
          return {
            name: item.name,
            note: stylesOf(item.styles),
            drawing: stageSvg(look, p, {}, { corner: 44 }),
          };
        }),
        {
          cols:
            slot === "hat" || slot === "seat" ? 8 : slot === "clinger" ? 8 : 7,
          cell: 190,
        },
      ),
    );
  }

  written.push(
    sheet(
      "backdrops",
      p,
      "The 9 backdrops",
      Object.values(BACKDROPS).map((backdrop, i) => ({
        name: backdrop.name,
        note: stylesOf(backdrop.styles) || "No style",
        drawing: stageSvg(
          {
            ...BARE,
            cut: SOME_CUTS[i % SOME_CUTS.length],
            dye: FURS[(i + 3) % FURS.length],
            charge: 1,
            backdrop: backdrop.id,
          },
          p,
          {},
          { corner: 44 },
        ),
      })),
      { cols: 5, cell: 250 },
    ),
  );

  const looks = finishedLooks();
  written.push(
    sheet(
      "looks",
      p,
      "12 finished looks",
      looks.map(({ name, look }) => ({
        name,
        drawing: stageSvg(look, p, { face: "rest" }, { corner: 44 }),
      })),
      { cols: 4, cell: 330 },
    ),
  );

  written.push(
    sheet(
      "styles",
      p,
      "The 8 styles, and the mark each thing of a style carries on its tile",
      Object.entries(STYLES).map(([id, style]) => {
        const things = ITEMS.filter((item) =>
          /** @type {readonly string[]} */ (item.styles).includes(id),
        );
        return {
          name: style.name,
          note: `${style.line} ${things.length} things.`,
          drawing:
            box(-200, -200, 400, 400, 44, p.well) +
            icon(id, -110, -110, 220, p.accent),
        };
      }),
      { cols: 4, cell: 260 },
    ),
  );

  written.push(
    sheet(
      "icons",
      p,
      "The sketch's icons",
      ICON_NAMES.map((name) => ({
        name,
        drawing:
          box(-200, -200, 400, 400, 60, p.well) +
          icon(name, -120, -120, 240, p.text),
      })),
      { cols: 12, cell: 88 },
    ),
  );

  const layers = lookOf({
    cut: "tufts",
    dye: "violet",
    charge: 2,
    hat: "crown",
    glasses: "roundSpecs",
    neck: "cape",
    face: "cheeks",
    seat: "cushion",
    clingers: ["star", "heart"],
  });
  /** @type {[string, string, Look][]} */
  const steps = [
    [
      "1. Fur",
      "A disc and its tufts, one flat color",
      { ...BARE, cut: layers.cut, dye: layers.dye, charge: 2 },
    ],
    [
      "2. Eyes",
      "2 dark ovals, each with a glint",
      { ...BARE, cut: layers.cut, dye: layers.dye, charge: 2 },
    ],
    [
      "3. Seat",
      "Behind and in front of the fur",
      {
        ...BARE,
        cut: layers.cut,
        dye: layers.dye,
        charge: 2,
        seat: layers.seat,
      },
    ],
    [
      "4. Neck and face",
      "A cape shows behind the fur too",
      {
        ...BARE,
        cut: layers.cut,
        dye: layers.dye,
        charge: 2,
        seat: layers.seat,
        neck: layers.neck,
        face: layers.face,
      },
    ],
    [
      "5. Glasses and hat",
      "A hat presses the fur under it flat",
      { ...layers, clingers: [] },
    ],
    ["6. Clingers", "Last, so they sit on top of the fur", layers],
  ];
  written.push(
    sheet(
      "layers",
      p,
      "How a look is built up, back to front",
      steps.map(([name, note, look], i) => ({
        name,
        note,
        drawing:
          i === 0
            ? onTile(
                p,
                body({ cut: look.cut, charge: 2, dye: dyeOf(p, look.dye) }),
                0.8,
              )
            : onTile(p, dollSvg(look, p), 0.8),
      })),
      { cols: 6, cell: 230 },
    ),
  );

  written.push(...houseSheets(p));
  return Promise.all(written);
}

/**
 * Writes every thing, cut and backdrop as an SVG file of its own, in the dark
 * palette's colors.
 *
 * @returns {Promise<string[]>} What was written.
 */
async function svgFiles() {
  const p = PALETTES.midnight;
  /** @type {[string, string][]} */
  const files = [];
  for (const item of ITEMS) {
    const [cx, cy, half] = item.view;
    const ink = dyeOf(p, item.dye);
    files.push([
      `${item.slot}-${item.id}`,
      svg(
        256,
        256,
        (item.behind ? item.behind(ink, p) : "") + item.draw(ink, p),
        `${cx - half} ${cy - half} ${half * 2} ${half * 2}`,
      ),
    ]);
  }
  for (const cut of Object.values(CUTS)) {
    files.push([
      `cut-${cut.id}`,
      svg(
        256,
        256,
        body({ cut: cut.id, charge: 1, dye: dyeOf(p, "blue") }) +
          eyes("rest", p),
        "-180 -180 360 360",
      ),
    ]);
  }
  for (const backdrop of Object.values(BACKDROPS)) {
    files.push([
      `backdrop-${backdrop.id}`,
      svg(400, 400, backdrop.draw(p), "-200 -200 400 400"),
    ]);
  }
  for (const thing of ROOM_THINGS) {
    const [cx, cy, half] = thing.view;
    files.push([
      `room-${thing.spot}-${thing.id}`,
      svg(
        256,
        256,
        thing.draw(dyeOf(p, thing.dye), p),
        `${cx - half} ${cy - half} ${half * 2} ${half * 2}`,
      ),
    ]);
  }
  for (const room of ROOMS) {
    files.push([
      `house-${room.id}`,
      svg(400, 400, roomSvg(room.decor, p), "-200 -200 400 400"),
    ]);
  }
  files.push(
    ["liana", svg(256, 256, lianaSvg(p), "-190 -196 380 380")],
    ["liana-mark", svg(256, 256, lianaMark(p, 0, 0, 128), "-128 -128 256 256")],
  );
  await Promise.all(
    files.map(([name, file]) =>
      writeFile(`${HERE}svg/${name}.svg`, file + "\n"),
    ),
  );
  return files.map(([name]) => `svg/${name}.svg`);
}

await rm(`${HERE}sheets`, { recursive: true, force: true });
await rm(`${HERE}svg`, { recursive: true, force: true });
await mkdir(`${HERE}sheets`);
await mkdir(`${HERE}svg`);
const written = [
  ...(await sheetsIn(PALETTES.midnight)),
  ...(await sheetsIn(PALETTES.felt)),
  ...(await svgFiles()),
];
console.log(
  `Wrote ${written.length} files, ${written.filter((f) => f.endsWith(".webp")).length} of them sheets.`,
);
