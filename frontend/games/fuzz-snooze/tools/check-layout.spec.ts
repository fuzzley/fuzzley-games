// @vitest-environment jsdom
import { join } from "node:path";
import { DevToolsConnection, Page } from "@fz/dev/chrome";
import {
  type BoardBox,
  type LayoutProblem,
  PHASER_CANVAS_READY,
  PHASER_CHECKED_AT,
  SHAPES,
  SMALLEST,
  dispatchPhaserKey,
  inspectButtonSizes,
  liesInside,
  liesOver,
} from "@fz/dev/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../src/rules/field/sky";
import { SCREENSHOT_API } from "../src/testing/screenshot_api";
import { STAGES } from "../src/testing/stages";
import { TOUCH_WAYS } from "../src/view/input/touch";
import {
  BOARD,
  LAYOUT_SCRIPT,
  LONG_GAME,
  BARE_BOARD,
  type Most,
  PASSES,
  type Pass,
  type Press,
  SETTINGS,
  type Stand,
  askedOf,
  bringTo,
  checkEach,
  checkOf,
  holdsAll,
  inspectMost,
  inspectPage,
  inspectParts,
  inspectStand,
  mostOf,
  storedFor,
} from "./check-layout.mjs";
import { storedBest, storedGame } from "./stored_game.mjs";

/** A socket to no browser, which answers nothing. */
const SILENT = {
  send: () => undefined,
  close: () => undefined,
  addEventListener: () => undefined,
};

const FAKE_DEVTOOLS = new DevToolsConnection(SILENT);

/** Where the build is served, as the specs have it. */
const URL = "http://localhost:4173/";

/** A page as a pass brings it to stand: sliding by Drag, under no card and no dialog, the line saying nothing. */
const STAND: Stand = { way: "drag", card: null, line: null, dialog: null };

/** The most a page shows whose readouts show no figure, and whose line never says anything. */
const NOTHING: Most = { figures: [], lines: [] };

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
  Reflect.deleteProperty(window, "most");
});

it("inspects the sky at the rules' size", () => {
  expect([BOARD.across, BOARD.down]).toEqual([SKY_WIDTH, SKY_HEIGHT]);
});

it("checks what stands around the sky once in each way to slide by touch", () => {
  const ways = PASSES.filter(({ stand }) => stand.dialog === null).map(
    ({ stand }) => stand.way,
  );

  expect(ways.sort()).toEqual([...TOUCH_WAYS].sort());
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

  it.each([
    ["for a screen reader alone", '<h2 class="fz-visually-hidden"></h2>'],
    ["for no one to see", "<h2 hidden></h2>"],
  ])("leaves out what a part holds %s", (_, heading) => {
    layWide();
    document
      .querySelector("app-keys")
      ?.insertAdjacentHTML("beforeend", heading);
    measure(document.querySelector("h2"), new DOMRect(0, 0, 1, 1));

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

  it("finds a card whose title runs out over its top", () => {
    laySaying({ title: "Paused" });
    measure(document.querySelector(".card"), new DOMRect(50, 200, 200, 100));
    measure(
      document.querySelector(".card-title"),
      new DOMRect(60, 190, 180, 40),
    );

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

describe("inspectStand(), given a dialog", () => {
  /** The card of an ended game, which shows all it holds. */
  const ENDED: Stand = {
    ...STAND,
    dialog: { title: "Game over", scrolls: false },
  };

  /** How to play, which scrolls. */
  const HELP: Stand = {
    ...STAND,
    dialog: { title: "How to play", scrolls: true },
  };

  /** Opens a dialog of a title over an upright phone's page, its card where told. */
  function layDialog(
    title: string,
    card = new DOMRect(16, 200, 358, 280),
  ): void {
    sizeWindow(390, 844);
    laySaying({});
    document.body.insertAdjacentHTML(
      "beforeend",
      `<dialog open><div class="card"><h2> ${title} </h2></div></dialog>`,
    );
    measure(document.querySelector("dialog .card"), card);
    measure(document.querySelector("dialog h2"), card);
  }

  it("finds nothing wrong with the dialog the pass opens", () => {
    layDialog("Game over");

    expect(inspectStand(ENDED)).toEqual([]);
  });

  it("finds another dialog than is to be open", () => {
    layDialog("New best!");

    expect(inspectStand(ENDED)).toEqual([
      'The dialog open is "New best!", not "Game over".',
    ]);
  });

  it("finds a dialog open where none is to be", () => {
    layDialog("Game over");

    expect(inspectStand(STAND)).toEqual([
      'The dialog open is "Game over", not nothing.',
    ]);
  });

  it("finds no dialog open where one is to be", () => {
    laySaying({});

    expect(inspectStand(HELP)).toEqual([
      'The dialog open is nothing, not "How to play".',
    ]);
  });

  it("finds a dialog that runs out of the window", () => {
    layDialog("How to play", new DOMRect(16, 16, 358, 840));

    expect(inspectStand(HELP)).toEqual([
      "The dialog open runs out of the window.",
    ]);
  });

  it.each([
    ["an ended game's card scroll down", ENDED, "scrollHeight", "clientHeight"],
    ["How to play scroll across", HELP, "scrollWidth", "clientWidth"],
  ])("finds %s", (_, stand, held, shown) => {
    layDialog(stand.dialog?.title ?? "");
    overflow(document.querySelector("dialog .card"), {
      [held]: 400,
      [shown]: 356,
    });

    expect(inspectStand(stand)).toEqual([
      "The dialog open cuts off what it holds.",
    ]);
  });

  it.each([
    ["lets How to play scroll down", "auto", []],
    [
      "finds How to play cut off where it doesn't scroll",
      "hidden",
      ["The dialog open cuts off what it holds."],
    ],
  ])("%s", (_, overflowY, problems) => {
    layDialog("How to play");
    const card = document.querySelector<HTMLElement>("dialog .card");
    if (card) card.style.overflowY = overflowY;
    overflow(card, { scrollHeight: 1346, clientHeight: 810 });

    expect(inspectStand(HELP)).toEqual(problems);
  });

  it("finds a dialog with no card to measure", () => {
    layDialog("How to play");
    document.querySelector("dialog .card")?.classList.remove("card");

    expect(inspectStand(HELP)).toEqual([
      "The dialog open has no card to measure.",
    ]);
  });
});

describe("inspectMost()", () => {
  /** Lays out readouts and a line that have room for so many characters each, showing a figure for each value, and words, none where null. */
  function layShowing(values: readonly string[], line: string | null): void {
    document.body.innerHTML = `
      <app-readouts><dl>${values.map((value) => `<dt></dt><dd>${value}</dd>`).join("")}</dl></app-readouts>
      <app-line>${line === null ? "" : `<p>${line}</p>`}</app-line>`;
    for (const part of document.querySelectorAll("app-readouts, app-line")) {
      Object.defineProperties(part, {
        scrollWidth: { get: () => 10 * part.textContent.trim().length },
        clientWidth: { value: 150 },
      });
    }
  }

  it("finds nothing wrong where the parts have room for the most they show", () => {
    layShowing(["0", "1"], "Press ← or →");

    const most = { figures: ["999,990", "99"], lines: ["Wave 1: A nap"] };
    expect(inspectMost(most)).toEqual([]);
  });

  it("finds readouts with no room for a long game's figures", () => {
    layShowing(["0", "1", "0"], null);

    const figures = ["1,999,990", "99", "1,999,990"];
    expect(inspectMost({ figures, lines: [] })).toEqual([
      "app-readouts has no room for 1,999,990 and 99 and 1,999,990.",
    ]);
  });

  it("finds a figure the readouts don't show", () => {
    layShowing(["0", "1"], null);

    expect(inspectMost({ figures: ["9", "9", "9"], lines: [] })).toEqual([
      "The readouts show 2 figures, not 3.",
    ]);
  });

  it("finds the first words the line has no room for", () => {
    layShowing([], "Press ← or →");

    const lines = [
      "Wave 1: A nap",
      "Wave 2: A longer nap",
      "Wave 3: The longest",
    ];
    expect(inspectMost({ figures: [], lines })).toEqual([
      'app-line has no room for "Wave 2: A longer nap".',
    ]);
  });

  it("asks nothing of a line that says nothing", () => {
    layShowing([], null);

    const lines = ["Wave 1: A nap far too long for the line"];
    expect(inspectMost({ figures: [], lines })).toEqual([]);
  });

  it("leaves the page showing what it showed, in the text it goes on writing to", () => {
    layShowing(["12", "3"], "Jolt ready");
    const elements = [...document.querySelectorAll("dd, p")];
    const texts = elements.map(({ firstChild }) => firstChild);

    inspectMost({ figures: ["999,990", "99"], lines: ["Wave 1: A nap"] });

    expect({
      says: elements.map(({ textContent }) => textContent),
      isOwn: elements.map(({ firstChild }, at) => firstChild === texts[at]),
    }).toEqual({
      says: ["12", "3", "Jolt ready"],
      isOwn: [true, true, true],
    });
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
    Reflect.set(window, "most", NOTHING);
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
    Reflect.set(window, "most", { ...NOTHING, figures: ["999,990"] });

    expect(inspectPage(UPRIGHT)).toEqual([
      'The card over the sky says nothing, not "Paused".',
      "The readouts show 0 figures, not 1.",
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
  /** What the pass holds the page to. */
  const held = { stand: STAND, most: NOTHING };

  /** What the page heard, in order: a button's press by its words, and each key with how it went. */
  let heard: string[];

  /** Runs the page's frames, so many of them. */
  async function frames(count: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(16 * count);
  }

  /** Lays out a page whose sky has drawn, unless told not yet, under the card it starts from. */
  function layOpening(state = "ready"): void {
    document.body.innerHTML = `
      <app-board>
        <fz-phaser-canvas data-state="${state}"></fz-phaser-canvas>
        <app-board-card>
          <button> Play </button><button> How to play </button>
        </app-board-card>
      </app-board>
      <app-line></app-line>`;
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

  /** Returns the Paused card's Resume, whose press is heard. */
  function resumeButton(): HTMLButtonElement {
    const button = document.createElement("button");
    button.textContent = "Resume";
    button.addEventListener("click", () => {
      heard.push("Resume");
    });
    return button;
  }

  /** Brings the page to stand, by presses, an entry in its storage. */
  function bring(presses: readonly Press[]): void {
    bringTo({ "an-entry": "kept" }, held, presses, PHASER_CANVAS_READY);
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

  it("keeps what storage is to hold, and says what the page is held to, before a frame is drawn", () => {
    bring([]);

    expect({
      entry: localStorage.getItem("an-entry"),
      stand: Reflect.get(window, "stand") as unknown,
      most: Reflect.get(window, "most") as unknown,
    }).toEqual({ entry: "kept", ...held });
  });

  it("presses nothing until the sky has drawn", async () => {
    layOpening("loading");
    bring(["Play"]);

    await frames(5);

    expect(heard).toEqual([]);
  });

  it("makes each press once, as the page comes to take it", async () => {
    bring(["Play", "Space", "Resume"]);

    await frames(3);
    const opening = [...heard];
    document.querySelector("app-line")?.append(document.createElement("p"));
    await frames(3);
    const waiting = [...heard];
    document.querySelector("app-board-card")?.replaceChildren(resumeButton());
    await frames(3);

    expect({ opening, waiting, paused: heard }).toEqual({
      opening: ["Play"],
      waiting: ["Play", "keydown Space"],
      paused: ["Play", "keydown Space", "Resume"],
    });
  });
});

/** A pass of the check that slides by Drag, with no best score and no game under way kept. */
const PASS: Pass = {
  name: "Drag",
  best: false,
  game: null,
  presses: ["Play"],
  ready: "app-line p",
  stand: STAND,
};

describe("storedFor()", () => {
  it("keeps nothing for a new player, who slides by Drag", () => {
    expect(storedFor(SCREENSHOT_API, PASS)).toEqual({});
  });

  it("keeps another way where the game keeps its settings, under their version", () => {
    const pass: Pass = { ...PASS, stand: { ...STAND, way: "buttons" } };

    expect(storedFor(SCREENSHOT_API, pass)).toEqual({
      [SETTINGS.key]: '{"version":1,"way":"buttons"}',
    });
  });

  it("keeps a long game's score as the best, where the pass has one", () => {
    expect(storedFor(SCREENSHOT_API, { ...PASS, best: true })).toEqual(
      storedBest(SCREENSHOT_API, LONG_GAME.score),
    );
  });

  it("keeps the game where the page takes it up from", () => {
    const { key, stored } = storedGame(SCREENSHOT_API, "landing");

    expect(storedFor(SCREENSHOT_API, { ...PASS, game: "landing" })).toEqual({
      [key]: stored,
    });
  });
});

describe("mostOf()", () => {
  it.each([
    { best: false, figures: ["999,990", "99"] },
    { best: true, figures: ["999,990", "99", "999,990"] },
  ])(
    "has a long game's figures and every wave's line shown, a best score: $best",
    ({ best, figures }) => {
      expect(mostOf(SCREENSHOT_API, { ...PASS, best })).toEqual({
        figures,
        lines: SCREENSHOT_API.waveLines,
      });
    },
  );
});

describe("checkOf()", () => {
  it("checks a pass's page once it stands as the pass has it", () => {
    const pass: Pass = { ...PASS, stand: { ...STAND, card: "Paused" } };

    expect(checkOf(URL, SCREENSHOT_API, pass)).toEqual({
      url: URL,
      ready: pass.ready,
      board: BOARD,
      inspect: inspectPage,
      helpers: [
        askedOf,
        liesInside,
        liesOver,
        holdsAll,
        inspectStand,
        inspectMost,
        inspectParts,
        inspectButtonSizes,
      ],
      before: {
        run: bringTo,
        args: [
          storedFor(SCREENSHOT_API, pass),
          { stand: pass.stand, most: mostOf(SCREENSHOT_API, pass) },
          pass.presses,
          PHASER_CANVAS_READY,
        ],
        helpers: [dispatchPhaserKey],
      },
    });
  });

  it("holds the ring to the sky where no card shows", () => {
    expect(checkOf(URL, SCREENSHOT_API, PASS).board).toBe(BARE_BOARD);
  });

  it("leaves out the sky under a dialog", () => {
    const dialog = { title: "Game over", scrolls: false };
    const pass: Pass = { ...PASS, stand: { ...STAND, dialog } };

    expect(checkOf(URL, SCREENSHOT_API, pass)).not.toHaveProperty("board");
  });

  it("has a player do on the page what the pass does", () => {
    const act = (): Promise<void> => Promise.resolve();

    expect(checkOf(URL, SCREENSHOT_API, { ...PASS, act }).act).toBe(act);
  });
});

it("presses Escape on the card of an ended game, which only its buttons close", async () => {
  const devtools = new DevToolsConnection(SILENT);
  const sent = vi.spyOn(devtools, "send").mockResolvedValue({});
  const ended = PASSES.find(({ stand }) => stand.dialog?.title === "Game over");

  await ended?.act?.(new Page(devtools, "page"));

  const pressed = sent.mock.calls.map(([method, params]) => [method, params]);
  expect(pressed).toMatchObject([
    ["Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape" }],
    ["Input.dispatchKeyEvent", { type: "keyUp", key: "Escape" }],
  ]);
});

describe("checkEach()", () => {
  it("checks every pass at each shape and turn, or at each shape for a dialog, and names each shape for the pass it found a problem in", async () => {
    const ran: { at: string; check: unknown }[] = [];
    /** Returns a problem found at the roomy window, named by how many checks have run. */
    const found = (): Promise<LayoutProblem[]> =>
      Promise.resolve([{ shape: "roomy", problem: String(ran.length) }]);

    const problems = await checkEach(FAKE_DEVTOOLS, URL, {
      load: () => Promise.resolve(SCREENSHOT_API),
      checkShapesAndTurns: (_, check) => {
        ran.push({ at: "every shape and turn", check });
        return found();
      },
      checkShapes: (_, check, shapes = []) => {
        ran.push({ at: shapes.map(({ name }) => name).join(), check });
        return found();
      },
    });

    const everyShape = [...SHAPES, SMALLEST].map(({ name }) => name).join();
    expect({ ran, problems }).toEqual({
      ran: PASSES.map((pass) => ({
        at: pass.stand.dialog === null ? "every shape and turn" : everyShape,
        check: checkOf(URL, SCREENSHOT_API, pass),
      })),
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
    holds: `at each shape and turn, sliding by Drag, Tap and Buttons: ${PHASER_CHECKED_AT}; and that of the card a game ends on and of How to play at each shape`,
  });
});
