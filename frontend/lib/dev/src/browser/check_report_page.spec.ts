// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import {
  CHECK_REPORT_PAGE_HELPERS,
  accessibleName,
  loadState,
  openDialog,
  openReport,
  openSettings,
  readPicture,
  shownNamed,
  waitFor,
  waitForGame,
} from "./check_report_page.ts";
import { DevToolsConnection } from "./devtools.ts";
import { Page } from "./page.ts";
import { FakeBrowser } from "../testing/fake_browser.ts";

const READY_SELECTOR = 'fz-phaser-canvas[data-state="ready"]';
const SETTLED_SELECTOR =
  'fz-phaser-canvas[data-state="ready"], fz-phaser-canvas[data-state="failed"]';

/** Marks an element as visible in jsdom by giving it a non-empty client rect. */
function show(
  element: Element,
  rect: { left: number; top: number; right: number; bottom: number } = {
    left: 0,
    top: 0,
    right: 100,
    bottom: 40,
  },
): void {
  const domRect = {
    ...rect,
    x: rect.left,
    y: rect.top,
    width: rect.right - rect.left,
    height: rect.bottom - rect.top,
    toJSON: () => rect,
  };
  Object.defineProperty(element, "getClientRects", {
    configurable: true,
    value: () => [domRect],
  });
  Object.defineProperty(element, "getBoundingClientRect", {
    configurable: true,
    value: () => domRect,
  });
}

/** Creates a `<dialog>` element and optionally marks it open in jsdom. */
function makeDialog(name: string, open = false): HTMLDialogElement {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", name);
  if (open) dialog.setAttribute("open", "");
  document.body.append(dialog);
  return dialog;
}

/** Mounts a visible Settings button wired to open a Settings dialog when clicked. */
function mountSettingsButton(onOpen?: (drawer: HTMLDialogElement) => void): {
  readonly button: HTMLButtonElement;
  readonly drawer: HTMLDialogElement;
} {
  const button = document.createElement("button");
  button.textContent = "Settings";
  show(button);
  const drawer = makeDialog("Settings", false);
  button.addEventListener("click", () => {
    drawer.setAttribute("open", "");
    onOpen?.(drawer);
  });
  document.body.append(button);
  return { button, drawer };
}

/**
 * Mounts a bar's visible More actions button, named by its title, whose
 * menu, once it opens, offers an item that opens a Settings dialog, unless
 * told to offer none.
 */
function mountBarMenu({ offersSettings = true } = {}): HTMLDialogElement {
  const more = document.createElement("button");
  more.title = "More actions";
  show(more);
  const drawer = makeDialog("Settings", false);
  more.addEventListener("click", () => {
    const item = document.createElement("div");
    item.setAttribute("role", "menuitem");
    item.textContent = offersSettings ? "Settings" : "How to play";
    show(item);
    item.addEventListener("click", () => {
      drawer.setAttribute("open", "");
    });
    document.body.append(item);
  });
  document.body.append(more);
  return drawer;
}

/** Mounts Settings + Report a bug button + Report a bug dialog with optional elements. */
function mountReportFixture({
  opensDialog = true,
  withLink = true,
  withImage = true,
  withClose = true,
}: {
  opensDialog?: boolean;
  withLink?: boolean;
  withImage?: boolean;
  withClose?: boolean;
} = {}): HTMLDialogElement {
  const { drawer } = mountSettingsButton();
  const reportBtn = document.createElement("button");
  reportBtn.textContent = "Report a bug";
  show(reportBtn);
  drawer.append(reportBtn);
  const reportDialog = makeDialog("Report a bug", false);
  if (opensDialog) {
    reportBtn.addEventListener("click", () => {
      reportDialog.setAttribute("open", "");
    });
  }
  if (withLink) {
    const link = document.createElement("a");
    link.href = "https://github.com/example/issues/new?title=test";
    link.textContent = "Open GitHub";
    reportDialog.append(link);
  }
  if (withImage) {
    const img = document.createElement("img");
    img.src = "blob:shot";
    reportDialog.append(img);
  }
  if (withClose) {
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "Close bug report";
    show(closeBtn);
    closeBtn.addEventListener("click", () => {
      reportDialog.removeAttribute("open");
    });
    reportDialog.append(closeBtn);
  }
  return reportDialog;
}

/** Appends a bug-report loader into `drawer`, optionally with a Load button. */
function appendLoader(
  drawer: HTMLDialogElement,
  {
    withButton = true,
    onLoad,
  }: {
    withButton?: boolean;
    onLoad?: (loader: HTMLElement, value: string) => void;
  } = {},
): HTMLElement {
  const loader = document.createElement("fz-bug-report-loader");
  const label = document.createElement("label");
  label.textContent = "Load game state";
  label.htmlFor = "state-input";
  show(label);
  const area = document.createElement("textarea");
  area.id = "state-input";
  loader.append(label, area);
  if (withButton) {
    const btn = document.createElement("button");
    btn.textContent = "Load";
    show(btn);
    btn.addEventListener("click", () => {
      onLoad?.(loader, area.value);
    });
    loader.append(btn);
  }
  drawer.append(loader);
  return loader;
}

/** Stubs `fetch`, `createImageBitmap`, and `OffscreenCanvas` for `readPicture` specs. */
function stubPictureGlobals({
  width = 10,
  height = 10,
  bytes = 400,
  pixels,
  nullContext = false,
}: {
  width?: number;
  height?: number;
  bytes?: number;
  pixels?: (x: number, y: number, w: number, h: number) => Uint8ClampedArray;
  nullContext?: boolean;
} = {}): void {
  vi.stubGlobal("fetch", () =>
    Promise.resolve({
      blob: () => Promise.resolve({ size: bytes }),
    }),
  );
  vi.stubGlobal("createImageBitmap", () => Promise.resolve({ width, height }));
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      getContext(): {
        drawImage: () => void;
        getImageData: (
          x: number,
          y: number,
          w: number,
          h: number,
        ) => { data: Uint8ClampedArray };
      } | null {
        if (nullContext) return null;
        return {
          drawImage: () => undefined,
          getImageData: (x: number, y: number, w: number, h: number) => ({
            data: pixels
              ? pixels(x, y, w, h)
              : new Uint8ClampedArray(w * h * 4).fill(0xff),
          }),
        };
      }
    },
  );
}

/** Serializes a page function through `Page.evaluateWith(CHECK_REPORT_PAGE_HELPERS, ...)` and executes it. */
async function runSerialized<A extends unknown[], T>(
  fn: (...args: A) => Promise<T>,
  ...args: A
): Promise<T> {
  const browser = new FakeBrowser();
  const page = new Page(new DevToolsConnection(browser), "page");
  await page.evaluateWith(CHECK_REPORT_PAGE_HELPERS, fn, ...args);
  const expression = String(
    browser.last("Runtime.evaluate")?.params["expression"],
  );
  return runInThisContext(expression) as Promise<T>;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  Reflect.deleteProperty(document, "fonts");
});

describe("accessibleName, shownNamed, and openDialog", () => {
  it("resolves aria-label, aria-labelledby, textContent, and title in priority order", () => {
    document.body.innerHTML = `
      <span id="a">  Hello </span>
      <span id="b"> world </span>
      <button id="e1" aria-label="  Settings  ">Ignored</button>
      <button id="e2" aria-labelledby="a missing b">Ignored</button>
      <button id="e3">  Report   a bug </button>
      <button id="e4" title="  Close  "></button>
      <button id="e5"></button>
    `;

    expect([
      accessibleName(document.getElementById("e1")!),
      accessibleName(document.getElementById("e2")!),
      accessibleName(document.getElementById("e3")!),
      accessibleName(document.getElementById("e4")!),
      accessibleName(document.getElementById("e5")!),
    ]).toEqual(["Settings", "Hello world", "Report a bug", "Close", ""]);
  });

  it("finds only visible elements matching selector and accessible name", () => {
    const hidden = document.createElement("button");
    hidden.textContent = "Settings";
    const visible = document.createElement("button");
    visible.textContent = "Settings";
    show(visible);
    document.body.append(hidden, visible);

    expect(shownNamed(document, "button", "Settings")).toBe(visible);
    expect(shownNamed(document, "button", "Other")).toBeNull();
  });

  it("returns the matching open dialog or null when closed or absent", () => {
    makeDialog("Settings", false);
    const open = makeDialog("Report a bug", true);

    expect(openDialog("Settings")).toBeNull();
    expect(openDialog("Report a bug")).toBe(open);
  });
});

describe("waitFor, openSettings, and waitForGame", () => {
  it("resolves once the predicate returns a value, or null after timeoutMs", async () => {
    vi.useFakeTimers();
    let ready = false;
    setTimeout(() => {
      ready = true;
    }, 30);

    const found = waitFor(() => (ready ? "yes" : null), 100);
    const missing = waitFor(() => null, 25);
    await vi.advanceTimersByTimeAsync(50);

    expect({ found: await found, missing: await missing }).toEqual({
      found: "yes",
      missing: null,
    });
  });

  it("throws when Settings button is missing", async () => {
    await expect(openSettings(20)).rejects.toThrow(
      "The page has no Settings button.",
    );
  });

  it("throws when clicking Settings does not open the drawer in time", async () => {
    vi.useFakeTimers();
    const button = document.createElement("button");
    button.textContent = "Settings";
    show(button);
    document.body.append(button);

    const opening = openSettings(20);
    const asserted = expect(opening).rejects.toThrow(
      "The settings didn't open.",
    );
    await vi.advanceTimersByTimeAsync(40);
    await asserted;
  });

  it("opens the settings from the bar's menu where the page shows no Settings button", async () => {
    const drawer = mountBarMenu();

    expect(await runSerialized(openSettings, 100)).toBe(drawer);
  });

  it("throws when the bar's menu, once open, offers no Settings", async () => {
    vi.useFakeTimers();
    mountBarMenu({ offersSettings: false });

    const opening = openSettings(20);
    const asserted = expect(opening).rejects.toThrow(
      "The bar's menu offers no Settings.",
    );
    await vi.advanceTimersByTimeAsync(40);
    await asserted;

    expect(shownNamed(document, '[role="menuitem"]', "How to play")).not.toBe(
      null,
    );
  });

  it("reports when the game never shows", async () => {
    vi.useFakeTimers();

    const waiting = waitForGame(READY_SELECTOR, SETTLED_SELECTOR, 20);
    await vi.advanceTimersByTimeAsync(40);

    expect(await waiting).toBe("The game never showed.");
  });

  it("reports when a Phaser board fails to draw", async () => {
    mountSettingsButton();
    const failedBoard = document.createElement("fz-phaser-canvas");
    failedBoard.setAttribute("data-state", "failed");
    document.body.append(failedBoard);

    expect(await waitForGame(READY_SELECTOR, SETTLED_SELECTOR, 20)).toBe(
      "A board failed to draw.",
    );
  });

  it("waits for fonts and settles once all boards are ready, including when serialized", async () => {
    vi.useFakeTimers();
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    mountSettingsButton();
    const readyBoard = document.createElement("fz-phaser-canvas");
    readyBoard.setAttribute("data-state", "ready");
    document.body.append(readyBoard);

    const waiting = runSerialized(
      waitForGame,
      READY_SELECTOR,
      SETTLED_SELECTOR,
      100,
    );
    await vi.advanceTimersByTimeAsync(1600);

    expect(await waiting).toBe("");
  });

  it("shows the game once its bar's More actions shows, where it keeps the settings in that menu", async () => {
    vi.useFakeTimers();
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    mountBarMenu();

    const waiting = waitForGame(READY_SELECTOR, SETTLED_SELECTOR, 100);
    await vi.advanceTimersByTimeAsync(1600);

    expect(await waiting).toBe("");
  });
});

describe("readPicture", () => {
  it("counts quantized colors capped at 16 and inspects only visible canvases outside dialogs", async () => {
    const visibleCanvas = document.createElement("canvas");
    show(visibleCanvas, { left: 2, top: 2, right: 6, bottom: 6 });
    const offscreenCanvas = document.createElement("canvas");
    show(offscreenCanvas, { left: 20, top: 20, right: 25, bottom: 25 });
    const dialog = makeDialog("Settings", true);
    const dialogCanvas = document.createElement("canvas");
    show(dialogCanvas, { left: 0, top: 0, right: 4, bottom: 4 });
    dialog.append(dialogCanvas);
    const hiddenCanvas = document.createElement("canvas");
    document.body.append(visibleCanvas, offscreenCanvas, hiddenCanvas);

    stubPictureGlobals({
      width: 10,
      height: 10,
      bytes: 1234,
      pixels: (x, _y, w, h) => {
        const buf = new Uint8ClampedArray(w * h * 4);
        const count = x === 0 ? 20 : 4;
        for (let i = 0; i < w * h; i++) {
          const shade = ((i % count) * 16) & 0xff;
          buf[i * 4] = shade;
          buf[i * 4 + 1] = i % count >= 16 ? 0x80 : 0x00;
          buf[i * 4 + 2] = 0x20;
          buf[i * 4 + 3] = 0xff;
        }
        return buf;
      },
    });
    const img = document.createElement("img");
    img.src = "blob:picture";

    const picture = await readPicture(img);

    expect(picture).toEqual({
      bytes: 1234,
      width: 10,
      height: 10,
      colors: 16,
      boards: [4, 0],
    });
  });

  it("throws when the OffscreenCanvas 2D context is unavailable", async () => {
    stubPictureGlobals({ nullContext: true });
    const img = document.createElement("img");
    img.src = "blob:picture";

    await expect(readPicture(img)).rejects.toThrow(
      "The page can't read the picture back.",
    );
  });
});

describe("openReport", () => {
  it("catches missing Settings button as a problem", async () => {
    expect(await openReport(20)).toEqual({
      problem: "The page has no Settings button.",
    });
  });

  it("reports when Settings offers no Report a bug button", async () => {
    mountSettingsButton();

    expect(await openReport(20)).toEqual({
      problem: "The settings offer no Report a bug.",
    });
  });

  it("reports when clicking Report a bug does not open the dialog", async () => {
    vi.useFakeTimers();
    mountReportFixture({ opensDialog: false });

    const opening = openReport(20);
    await vi.advanceTimersByTimeAsync(40);

    expect(await opening).toEqual({ problem: "The report didn't open." });
  });

  it("reports when the report dialog has no Open GitHub link", async () => {
    mountReportFixture({ withLink: false });

    expect(await openReport(20)).toEqual({
      problem: "The report has no Open GitHub link.",
    });
  });

  it("reports when the report dialog does not close", async () => {
    vi.useFakeTimers();
    mountReportFixture({ withImage: false, withClose: false });

    const opening = openReport(20);
    await vi.advanceTimersByTimeAsync(40);

    expect(await opening).toEqual({ problem: "The report didn't close." });
  });

  it("returns null picture when the report dialog contains no img", async () => {
    mountReportFixture({ withImage: false });

    const opened = await openReport(50);

    expect(opened).toMatchObject({
      url: "https://github.com/example/issues/new?title=test",
      picture: null,
    });
  });

  it("opens, reads picture via readPicture, and closes when serialized via Page.evaluateWith", async () => {
    stubPictureGlobals({ width: 1280, height: 720, bytes: 2048 });
    mountReportFixture({ withImage: true });

    const opened = await runSerialized(openReport, 50);

    expect(opened).toMatchObject({
      url: "https://github.com/example/issues/new?title=test",
      picture: { bytes: 2048, width: 1280, height: 720, colors: 1, boards: [] },
    });
  });
});

describe("loadState", () => {
  it("waits for a lazily mounted debug menu after settings open and answers a confirmation dialog", async () => {
    vi.useFakeTimers();
    let receivedState = "";
    mountSettingsButton((drawer) => {
      // Debug menu mounts asynchronously after the settings drawer opens (b2c56ca88).
      setTimeout(() => {
        appendLoader(drawer, {
          onLoad: (_loader, value) => {
            receivedState = value;
            const confirm = document.createElement("dialog");
            confirm.setAttribute("open", "");
            confirm.setAttribute("role", "alertdialog");
            confirm.setAttribute("aria-label", "Replace current game?");
            const cancel = document.createElement("button");
            cancel.textContent = "Cancel";
            const accept = document.createElement("button");
            accept.textContent = "Replace";
            accept.addEventListener("click", () => {
              confirm.removeAttribute("open");
              drawer.removeAttribute("open");
            });
            confirm.append(cancel, accept);
            document.body.append(confirm);
          },
        });
      }, 30);
    });

    const loading = loadState("packed-state", 200);
    await vi.advanceTimersByTimeAsync(100);

    expect(await loading).toEqual({ asked: "Replace current game?" });
    expect(receivedState).toBe("packed-state");
  });

  it("catches missing Settings button as a problem", async () => {
    expect(await loadState("s", 20)).toEqual({
      problem: "The page has no Settings button.",
    });
  });

  it("reports when ?debug settings never mount Load game state", async () => {
    vi.useFakeTimers();
    mountSettingsButton();

    const loading = loadState("s", 20);
    await vi.advanceTimersByTimeAsync(40);

    expect(await loading).toEqual({
      problem: "The settings at ?debug offer no Load game state.",
    });
  });

  it("reports when the loader has no Load button", async () => {
    const { drawer } = mountSettingsButton();
    appendLoader(drawer, { withButton: false });

    expect(await loadState("s", 20)).toEqual({
      problem: "The loader has no Load button.",
    });
  });

  it("returns the status message when the loader rejects the state", async () => {
    const { drawer } = mountSettingsButton();
    appendLoader(drawer, {
      onLoad: (loader) => {
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        status.textContent = "Bad version";
        loader.append(status);
      },
    });

    expect(await loadState("s", 50)).toEqual({
      problem: "The loader said: Bad version",
      asked: null,
    });
  });

  it("reports a timeout when the loader neither closes settings nor posts status", async () => {
    vi.useFakeTimers();
    const { drawer } = mountSettingsButton();
    appendLoader(drawer, { onLoad: () => undefined });

    const loading = loadState("s", 20);
    await vi.advanceTimersByTimeAsync(40);

    expect(await loading).toEqual({
      problem: "The loader neither loaded the state nor said why.",
    });
  });

  it("serializes and runs via Page.evaluateWith(CHECK_REPORT_PAGE_HELPERS, ...) with zero external imports", async () => {
    const { drawer } = mountSettingsButton();
    appendLoader(drawer, {
      onLoad: () => {
        drawer.removeAttribute("open");
      },
    });

    const result = await runSerialized(loadState, "ok", 50);

    expect(result).toEqual({ asked: null });
  });
});
