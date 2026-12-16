/**
 * Drives a headless Chrome over its debugging protocol, with nothing
 * installed: enough to open a page, run script in it and take its picture.
 */

import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * @typedef {object} Rect A part of a page, in CSS px.
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 */

/**
 * @typedef {object} Page A page open in the browser.
 * @property {(width: number, height: number, scale: number, mobile?: boolean) => Promise<void>} size
 *   Sets the window's size in CSS px and its device pixels to a px.
 * @property {(url: string) => Promise<void>} open Opens a page and waits
 *   for it to load.
 * @property {(script: string) => Promise<any>} run Runs script in the page
 *   and returns its value.
 * @property {(part?: Rect) => Promise<Buffer>} picture Returns the page, or
 *   a part of it, as a PNG.
 * @property {() => Promise<void>} close Closes the browser.
 */

/**
 * Starts a headless Chrome with one page.
 *
 * @returns {Promise<Page>}
 */
export async function openChrome() {
  const profile = await mkdtemp(join(tmpdir(), "fuzz-sketch-"));
  const chrome = spawn(
    "google-chrome",
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--mute-audio",
      "--force-color-profile=srgb",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  /** @type {string} */
  const address = await new Promise((resolve, reject) => {
    let text = "";
    chrome.stderr.on("data", (chunk) => {
      text += chunk;
      const found = /DevTools listening on (ws:\/\/\S+)/.exec(text);
      if (found) resolve(found[1]);
    });
    chrome.on("exit", () => reject(new Error(`Chrome stopped: ${text}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve);
    socket.addEventListener("error", reject);
  });
  let next = 1;
  /** @type {Map<number, { resolve: (value: any) => void, reject: (reason: Error) => void }>} */
  const waiting = new Map();
  /** @type {Map<string, (() => void)[]>} */
  const events = new Map();
  socket.addEventListener("message", (message) => {
    const data = JSON.parse(String(message.data));
    if (data.id && waiting.has(data.id)) {
      const { resolve, reject } =
        /** @type {NonNullable<ReturnType<typeof waiting.get>>} */ (
          waiting.get(data.id)
        );
      waiting.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    } else if (data.method) {
      for (const done of events.get(data.method) ?? []) done();
      events.delete(data.method);
    }
  });
  /**
   * Sends a command and returns its result.
   *
   * @param {string} method
   * @param {object} [params]
   * @param {string} [sessionId]
   * @returns {Promise<any>}
   */
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = next++;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  /**
   * Returns a promise that settles the next time an event comes.
   *
   * @param {string} method
   * @returns {Promise<void>}
   */
  const once = (method) =>
    new Promise((resolve) => {
      events.set(method, [...(events.get(method) ?? []), resolve]);
    });
  const { targetInfos } = await send("Target.getTargets");
  const target = targetInfos.find(
    (/** @type {{ type: string }} */ t) => t.type === "page",
  );
  const { sessionId } = await send("Target.attachToTarget", {
    targetId: target.targetId,
    flatten: true,
  });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  return {
    size: async (width, height, scale, mobile = false) => {
      await send(
        "Emulation.setDeviceMetricsOverride",
        { width, height, deviceScaleFactor: scale, mobile },
        sessionId,
      );
    },
    open: async (url) => {
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url }, sessionId);
      await loaded;
    },
    run: async (script) => {
      const { result, exceptionDetails } = await send(
        "Runtime.evaluate",
        { expression: script, awaitPromise: true, returnByValue: true },
        sessionId,
      );
      if (exceptionDetails) {
        throw new Error(
          exceptionDetails.exception?.description ?? exceptionDetails.text,
        );
      }
      return result.value;
    },
    picture: async (part) => {
      const { data } = await send(
        "Page.captureScreenshot",
        { format: "png", ...(part ? { clip: { ...part, scale: 1 } } : {}) },
        sessionId,
      );
      return Buffer.from(data, "base64");
    },
    close: async () => {
      socket.close();
      chrome.kill("SIGTERM");
      await new Promise((resolve) => chrome.on("exit", resolve));
      await rm(profile, {
        recursive: true,
        force: true,
        maxRetries: 8,
        retryDelay: 150,
      });
    },
  };
}
