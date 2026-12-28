// @vitest-environment jsdom
import { join } from "node:path";
import { DevToolsConnection } from "@fz/dev/chrome";
import {
  type BoardBox,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  SHAPES,
  SMALLEST,
  dispatchPhaserKey,
  inspectButtonSizes,
} from "@fz/dev/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../src/rules/field/sky";
import { STAGES } from "../src/testing/stages";
import { TOUCH_WAYS } from "../src/view/input/touch";
import {
  BOARD,
  LAYOUT_SCRIPT,
  BARE_BOARD,
  PASSES,
  type Press,
  SETTINGS,
  type Stand,
  askedOf,
  bringTo,
  checkEach,
  checkOf,
  inspectPage,
  inspectParts,
  inspectStand,
  storedFor,
} from "./check-layout.mjs";

const FAKE_DEVTOOLS = new DevToolsConnection({
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
});

/** Where the build is served, as the specs have it. */
const URL = "http://localhost:4173/";

/** A page as a pass brings it to stand: sliding by Drag, under no card, the line saying nothing. */
const STAND: Stand = { way: "drag", card: null, line: null };

/** The sky on an upright phone, 40 CSS px a width. */
const UPRIGHT: BoardBox = {
  left: 15,
  top: 66,
  width: 360,
  height: 560,
  unit: 40,
};

/** The sky on a roomy window, 48 CSS px a width. */
const WIDE: BoardBox = {
  left: 424,
  top: 100,
  width: 432,
  height: 672,
  unit: 48,
};

/** Where Chrome lays each part of a page, by its element, those it shows alone. */
type Laid = Readonly<Record<string, DOMRect>>;

/** The parts over and under the sky on an upright phone, each in its place, the strip and Jolt side by side, over the bar. */
const UPRIGHT_PARTS: Laid = {
  "app-readouts": new DOMRect(12, 12, 366, 44),
  "app-line": new DOMRect(12, 636, 366, 20),
  "app-strip": new DOMRect(12, 664, 239, 108),
  "app-jolt": new DOMRect(259, 664, 119, 108),
};

/** The parts on either side of the sky on a roomy window, each in its place. */
const WIDE_PARTS: Laid = {
  "app-readouts": new DOMRect(90, 98, 320, 620),
  "app-line": new DOMRect(90, 726, 320, 48),
  "app-jolt": new DOMRect(870, 98, 320, 64),
  "app-keys": new DOMRect(870, 170, 320, 167),
};

/** Measures an element as Chrome would. */
function measure(element: Element | null, rect: DOMRect): void {
  if (element) vi.spyOn(element, "getBoundingClientRect").mockReturnValue(rect);
}

/** Says how much an element holds, and how much of it shows, in CSS px, as Chrome would. */
function overflow(
  element: Element | null,
  sizes: Readonly<Record<string, number>>,
): void {
  for (const [name, value] of Object.entries(sizes)) {
    if (element) Object.defineProperty(element, name, { value });
  }
}

/** Sets the window's size, in CSS px. */
function sizeWindow(width: number, height: number): void {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
}

/** Lays an upright phone's page out, its parts in their places but for those a spec lays otherwise. */
function layUpright(moved: Laid = {}): void {
  sizeWindow(390, 844);
  layParts({ ...UPRIGHT_PARTS, ...moved }, new DOMRect(0, 784, 390, 60));
}

/** Lays a roomy window's page out, its parts in their places but for those a spec lays otherwise. */
function layWide(moved: Laid = {}): void {
  sizeWindow(1280, 800);
  layParts({ ...WIDE_PARTS, ...moved }, new DOMRect(0, 0, 1280, 73));
}

/** Lays parts out on the page, each holding one thing as large as it, with the bar. */
function layParts(parts: Laid, bar: DOMRect): void {
  document.body.innerHTML = `
    ${Object.keys(parts)
      .map((name) => `<${name}><p></p></${name}>`)
      .join("")}
    <fz-game-bar><header class="bar"></header></fz-game-bar>`;
  for (const [name, rect] of Object.entries(parts)) {
    measure(document.querySelector(name), rect);
    measure(document.querySelector(`${name} p`), rect);
  }
  measure(document.querySelector(".bar"), bar);
}

/** Lays out what a page says: its card over the sky by its title, its line and its strip's hint, none where null. */
function laySaying({
  title = null,
  line = null,
  hint = "Drag to slide",
}: {
  readonly title?: string | null;
  readonly line?: string | null;
  readonly hint?: string | null;
}): void {
  document.body.innerHTML = `
    <app-board>${title === null ? "" : `<app-board-card><div class="card"><p class="card-title"> ${title} </p></div></app-board-card>`}</app-board>
    <app-line>${line === null ? "" : `<p>${line}</p>`}</app-line>
    <app-strip>${hint === null ? "<button></button>" : `<p>${hint}</p>`}</app-strip>`;
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  localStorage.clear();
  Reflect.deleteProperty(window, "stand");
});

it("inspects the sky at the rules' size", () => {
  expect([BOARD.across, BOARD.down]).toEqual([SKY_WIDTH, SKY_HEIGHT]);
});

it("has a pass in each way to slide by touch", () => {
  const ways = PASSES.map(({ stand }) => stand.way);

  expect([...ways].sort()).toEqual([...TOUCH_WAYS].sort());
});

describe("askedOf()", () => {
  it("asks something of every window the check opens", () => {
    const unasked = [...SHAPES, SMALLEST].filter(
      ({ viewport: { width, height } }) => !askedOf(width, height),
    );

    expect(unasked).toEqual([]);
  });

  it.each(Object.values(STAGES))(
    "asks as much of a width as the layout is held to in a window $window",
    ({ window: [width, height], floor }) => {
      expect(askedOf(width, height)?.leastWidth).toBe(floor);
    },
  );

  it("asks nothing of any other", () => {
    expect(askedOf(500, 500)).toBeUndefined();
  });
});

describe("inspectParts()", () => {
  /** What an upright phone asks. */
  const upright = { leastWidth: 40, beside: false, keys: false };
  /** What a roomy window asks. */
  const wide = { leastWidth: 48, beside: true, keys: true };

  it("finds nothing wrong with each part in its place over the sky and under it", () => {
    layUpright();

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([]);
  });

  it("finds nothing wrong with each part in its place on either side of the sky", () => {
    layWide();

    expect(inspectParts(WIDE, wide, "drag")).toEqual([]);
  });

  it("finds nothing wrong with the slide buttons beside the sky", () => {
    layWide({
      "app-readouts": new DOMRect(90, 98, 320, 504),
      "app-line": new DOMRect(90, 610, 320, 48),
      "app-strip": new DOMRect(90, 666, 320, 108),
    });

    expect(inspectParts(WIDE, wide, "buttons")).toEqual([]);
  });

  it.each(Object.keys(WIDE_PARTS))("finds %s missing", (name) => {
    layWide();
    document.querySelector(name)?.remove();

    expect(inspectParts(WIDE, wide, "drag")).toEqual([`${name} is missing.`]);
  });

  it("finds a part missing that the page hides", () => {
    layWide({ "app-readouts": new DOMRect(0, 0, 0, 0) });

    expect(inspectParts(WIDE, wide, "drag")).toEqual([
      "app-readouts is missing.",
    ]);
  });

  it("finds nothing wrong with a part hidden where it has no place", () => {
    layUpright({ "app-keys": new DOMRect(0, 0, 0, 0) });

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([]);
  });

  it("finds the slide buttons missing beside the sky", () => {
    layWide();

    expect(inspectParts(WIDE, wide, "buttons")).toEqual([
      "app-strip is missing.",
    ]);
  });

  it("finds a strip shown where a finger slides you from anywhere", () => {
    layWide({ "app-strip": new DOMRect(90, 600, 320, 108) });

    expect(inspectParts(WIDE, wide, "tap")).toEqual([
      "app-strip shows, where it has no place.",
    ]);
  });

  it("finds the keys shown on a phone", () => {
    layUpright({ "app-keys": new DOMRect(300, 200, 80, 80) });

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      "app-keys shows, where it has no place.",
    ]);
  });

  it.each([
    ["app-readouts", "over", new DOMRect(12, 21, 366, 44)],
    ["app-line", "under", new DOMRect(12, 627, 366, 20)],
  ])("finds %s on the edge of the sky it lies %s", (name, side, at) => {
    layUpright({ [name]: at });

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      `${name} doesn't lie ${side} the sky.`,
    ]);
  });

  it.each([
    ["app-readouts", "left of", new DOMRect(103, 98, 320, 620)],
    ["app-jolt", "right of", new DOMRect(857, 98, 320, 64)],
  ])("finds %s on the edge of the sky it lies %s", (name, side, at) => {
    layWide({ [name]: at });

    expect(inspectParts(WIDE, wide, "drag")).toEqual([
      `${name} doesn't lie ${side} the sky.`,
    ]);
  });

  it("finds a part that runs out of the window", () => {
    layWide({ "app-jolt": new DOMRect(970, 98, 320, 64) });

    expect(inspectParts(WIDE, wide, "drag")).toEqual([
      "app-jolt runs out of the window.",
    ]);
  });

  it("finds a part over another", () => {
    layUpright({ "app-jolt": new DOMRect(240, 664, 138, 108) });

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      "app-jolt lies over app-strip.",
    ]);
  });

  it("finds a part under the bar", () => {
    layUpright({ "app-jolt": new DOMRect(259, 684, 119, 108) });

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      "The bar lies over app-jolt.",
    ]);
  });

  it.each([
    ["across", { scrollWidth: 380, clientWidth: 366 }],
    ["down", { scrollHeight: 60, clientHeight: 44 }],
  ])("finds a part whose words run out of it %s", (_, sizes) => {
    layUpright();
    overflow(document.querySelector("app-readouts"), sizes);

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      "app-readouts holds more than it has room for.",
    ]);
  });

  it("finds a part that something in it runs out of, over its top", () => {
    layUpright();
    measure(
      document.querySelector("app-line p"),
      new DOMRect(12, 620, 366, 36),
    );

    expect(inspectParts(UPRIGHT, upright, "drag")).toEqual([
      "app-line holds more than it has room for.",
    ]);
  });

  it("leaves out what a part holds for a screen reader alone", () => {
    layWide();
    const heading = document.createElement("h2");
    heading.className = "fz-visually-hidden";
    document.querySelector("app-keys")?.append(heading);
    measure(heading, new DOMRect(0, 0, 1, 1));

    expect(inspectParts(WIDE, wide, "drag")).toEqual([]);
  });
});

describe("inspectStand()", () => {
  it.each([
    [{}, STAND],
    [{ title: "Paused" }, { ...STAND, card: "Paused" }],
    [{ line: "Jolt ready" }, { ...STAND, line: "Jolt ready" }],
    [{ hint: "Tap where to go" }, { ...STAND, way: "tap" }],
    [{ hint: null }, { ...STAND, way: "buttons" }],
  ] satisfies [Parameters<typeof laySaying>[0], Stand][])(
    "finds nothing wrong with a page saying %o as it is to",
    (says, stand) => {
      laySaying(says);

      expect(inspectStand(stand)).toEqual([]);
    },
  );

  it("finds another card over the sky than is to show", () => {
    laySaying({ title: "Paused" });

    expect(inspectStand({ ...STAND, card: "Fuzz Snooze" })).toEqual([
      'The card over the sky says "Paused", not "Fuzz Snooze".',
    ]);
  });

  it("finds a card where none is to show", () => {
    laySaying({ title: "Paused" });

    expect(inspectStand(STAND)).toEqual([
      'The card over the sky says "Paused", not nothing.',
    ]);
  });

  it.each([
    ["across", { scrollWidth: 220, clientWidth: 200 }],
    ["down", { scrollHeight: 220, clientHeight: 200 }],
  ])("finds a card that cuts off what it holds, %s", (_, sizes) => {
    laySaying({ title: "Paused" });
    overflow(document.querySelector(".card"), sizes);

    expect(inspectStand({ ...STAND, card: "Paused" })).toEqual([
      "The card over the sky cuts off what it holds.",
    ]);
  });

  it("finds the line saying nothing where it is to say something", () => {
    laySaying({});

    expect(inspectStand({ ...STAND, line: "Jolt ready" })).toEqual([
      'The line says nothing, not "Jolt ready".',
    ]);
  });

  it("finds a strip for another way to slide by touch", () => {
    laySaying({ hint: "Drag to slide" });

    expect(inspectStand({ ...STAND, way: "tap" })).toEqual([
      'The strip is for "drag to slide", where the page slides by tap.',
    ]);
  });
});

describe("inspectPage()", () => {
  /** Lays an upright phone's page out, Jolt so tall, sliding by Drag. */
  function layStanding(joltTall: number): void {
    layUpright();
    const hint = document.querySelector("app-strip p");
    if (hint) hint.textContent = "Drag to slide";
    document.querySelector("app-line p")?.remove();
    document
      .querySelector("app-jolt")
      ?.replaceChildren(document.createElement("button"));
    const button = document.querySelector("app-jolt button");
    if (button) button.textContent = "Jolt";
    measure(button, new DOMRect(259, 664, 119, joltTall));
    Reflect.set(window, "stand", STAND);
  }

  it("finds nothing wrong with a page laid out as the window asks", () => {
    layStanding(108);

    expect(inspectPage(UPRIGHT)).toEqual([]);
  });

  it("finds a sky under the floor its window gives", () => {
    layStanding(108);

    expect(inspectPage({ ...UPRIGHT, unit: 39.5 })).toEqual([
      "1 width of the sky is 39.5 CSS px, under 40.",
    ]);
  });

  it("finds a button too small for a thumb, a part out of its place and a page standing otherwise together", () => {
    layStanding(43);
    measure(document.querySelector("app-strip"), new DOMRect(12, 600, 239, 9));
    Reflect.set(window, "stand", { ...STAND, card: "Paused" });

    expect(inspectPage(UPRIGHT)).toEqual([
      'The card over the sky says nothing, not "Paused".',
      "The Jolt button is 119 by 43 CSS px, under 44 across or down.",
      "app-strip doesn't lie under the sky.",
      "app-strip holds more than it has room for.",
    ]);
  });

  it("finds what it can where the page doesn't say where the sky lies", () => {
    layStanding(43);

    expect(inspectPage()).toEqual([
      "The Jolt button is 119 by 43 CSS px, under 44 across or down.",
    ]);
  });

  it("finds a window it was never told of", () => {
    layStanding(108);
    sizeWindow(500, 500);

    expect(inspectPage(UPRIGHT)).toEqual([
      "The check doesn't say what a window 500 by 500 asks.",
    ]);
  });
});

describe("bringTo()", () => {
  /** How the pass has the page stand. */
  const stand: Stand = { ...STAND, way: "tap" };

  /** What the page heard, in order: a button's press by its words, and each key with how it went. */
  let heard: string[];

  /** Runs the page's frames, so many of them. */
  async function frames(count: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(16 * count);
  }

  /** Lays out a page whose sky has drawn, unless told not yet, under the card it starts from, its bar's Pause dim. */
  function layOpening(state = "ready"): void {
    document.body.innerHTML = `
      <app-board>
        <fz-phaser-canvas data-state="${state}"></fz-phaser-canvas>
        <app-board-card><button> Play </button></app-board-card>
      </app-board>
      <app-line></app-line>
      <fz-game-bar><button aria-disabled="true"> Pause </button></fz-game-bar>`;
    heard = [];
    for (const button of document.querySelectorAll("button")) {
      button.addEventListener("click", () => {
        heard.push(button.textContent.trim());
      });
    }
    for (const type of ["keydown", "keyup"] as const) {
      document.querySelector("app-board")?.addEventListener(type, (event) => {
        if (event instanceof KeyboardEvent) heard.push(`${type} ${event.code}`);
      });
    }
  }

  /** Brings the page to stand, by presses, its settings kept. */
  function bring(presses: readonly Press[]): void {
    bringTo(storedFor(stand.way), stand, presses, PHASER_CANVAS_READY);
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => {
        callback(0);
      }, 16),
    );
    layOpening();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps what storage is to hold, and says how the page is to stand, before a frame is drawn", () => {
    bring([]);

    expect({
      settings: localStorage.getItem(SETTINGS.key),
      stand: Reflect.get(window, "stand") as unknown,
    }).toEqual({ settings: '{"version":1,"way":"tap"}', stand });
  });

  it("presses nothing until the sky has drawn", async () => {
    layOpening("loading");
    bring(["Play"]);

    await frames(5);

    expect(heard).toEqual([]);
  });

  it("makes each press once, as the page comes to take it", async () => {
    bring(["Play", "Space", "Pause"]);

    await frames(3);
    const opening = [...heard];
    document.querySelector("app-line")?.append(document.createElement("p"));
    await frames(3);
    const waiting = [...heard];
    document
      .querySelector("fz-game-bar button")
      ?.removeAttribute("aria-disabled");
    await frames(3);

    expect({ opening, waiting, playing: heard }).toEqual({
      opening: ["Play"],
      waiting: ["Play", "keydown Space"],
      playing: ["Play", "keydown Space", "Pause"],
    });
  });
});

describe("storedFor()", () => {
  it("keeps nothing for Drag, which a new player slides by", () => {
    expect(storedFor("drag")).toEqual({});
  });

  it("keeps another way where the game keeps its settings, under their version", () => {
    expect(storedFor("buttons")).toEqual({
      "fuzz-snooze-settings": '{"version":1,"way":"buttons"}',
    });
  });
});

describe("checkOf()", () => {
  const [opening, waiting] = PASSES;

  it("checks a pass's page once it stands as the pass has it", () => {
    if (!opening) throw new Error("There is no pass.");

    expect(checkOf(URL, opening)).toEqual({
      url: URL,
      ready: opening.ready,
      board: BOARD,
      inspect: inspectPage,
      helpers: [askedOf, inspectStand, inspectParts, inspectButtonSizes],
      before: {
        run: bringTo,
        args: [{}, opening.stand, opening.presses, PHASER_CANVAS_READY],
        helpers: [dispatchPhaserKey],
      },
    });
  });

  it("holds the ring to the sky where no card shows", () => {
    if (!waiting) throw new Error("There is one pass.");

    expect(checkOf(URL, waiting).board).toBe(BARE_BOARD);
  });
});

describe("checkEach()", () => {
  it("checks every pass, and names each shape for the pass it found a problem in", async () => {
    const checked: unknown[] = [];

    const problems = await checkEach(FAKE_DEVTOOLS, URL, (_, check) => {
      checked.push(check);
      const found: LayoutProblem = {
        shape: "roomy",
        problem: String(checked.length),
      };
      return Promise.resolve([found]);
    });

    expect({ checked, problems }).toEqual({
      checked: PASSES.map((pass) => checkOf(URL, pass)),
      problems: PASSES.map(({ name }, at) => ({
        shape: `roomy, ${name}`,
        problem: String(at + 1),
      })),
    });
  });
});

it("names the game, its folder, the check it runs and where its layout holds", () => {
  expect(LAYOUT_SCRIPT).toEqual({
    game: "Fuzz Snooze",
    root: join(import.meta.dirname, ".."),
    check: checkEach,
    holds: `at each shape and turn, sliding by Drag, Tap and Buttons: ${PHASER_CHECKED_AT}`,
  });
});
