import { DevToolsConnection } from "./devtools.ts";
import { withPage } from "./page.ts";
import { watchPage } from "./watch_page.ts";
import { FakeBrowser, VIEWPORT } from "../testing/fake_browser.ts";

describe("watchPage", () => {
  it("enables Runtime and Log (not Network) and records exceptions, console errors, and browser error logs", async () => {
    const browser = new FakeBrowser();

    const noted = await withPage(
      new DevToolsConnection(browser),
      VIEWPORT,
      async (page) => {
        const errors = await watchPage(page);
        for (const event of [
          {
            method: "Runtime.exceptionThrown",
            params: {
              exceptionDetails: {
                text: "Uncaught",
                exception: { description: "Error: boom" },
              },
            },
          },
          {
            method: "Runtime.exceptionThrown",
            params: { exceptionDetails: { text: "Uncaught (in promise)" } },
          },
          {
            method: "Runtime.consoleAPICalled",
            params: { type: "error", args: [{ value: "Bad" }, { value: 2 }] },
          },
          {
            method: "Runtime.consoleAPICalled",
            params: { type: "error", args: [{ description: "Error: odd" }] },
          },
          {
            method: "Runtime.consoleAPICalled",
            params: { type: "error", args: null },
          },
          {
            method: "Runtime.consoleAPICalled",
            params: { type: "log", args: [{ value: "Ignored" }] },
          },
          {
            method: "Log.entryAdded",
            params: { entry: { level: "error", text: "Refused to load" } },
          },
          {
            method: "Log.entryAdded",
            params: { entry: { level: "warning", text: "Slow" } },
          },
        ]) {
          browser.emit({ sessionId: "page-1", ...event });
        }
        return errors;
      },
    );

    expect(noted).toEqual([
      "Uncaught: Error: boom",
      "Uncaught: Uncaught (in promise)",
      "console.error: Bad 2",
      "console.error: Error: odd",
      "console.error: ",
      "Refused to load",
    ]);
    expect(browser.methods()).toContain("Runtime.enable");
    expect(browser.methods()).toContain("Log.enable");
    expect(browser.methods()).not.toContain("Network.enable");
  });

  it("enables Network when origin is given, flags cross-origin requests, and uses custom formatters", async () => {
    const browser = new FakeBrowser();

    const noted = await withPage(
      new DevToolsConnection(browser),
      VIEWPORT,
      async (page) => {
        const errors = await watchPage(page, {
          origin: "http://127.0.0.1:9113",
          format: {
            exception: (detail) => `The page threw: ${detail}`,
            consoleError: (message) => `The page logged an error: ${message}`,
            browserError: (text, url) =>
              `The browser said: ${text}${url ? ` (${url})` : ""}`,
            crossOrigin: (url) => `Cross-origin: ${url}`,
          },
        });
        for (const event of [
          {
            method: "Runtime.exceptionThrown",
            params: { exceptionDetails: { text: "Thrown" } },
          },
          {
            method: "Runtime.consoleAPICalled",
            params: { type: "error", args: [{ value: "Oops" }] },
          },
          {
            method: "Log.entryAdded",
            params: {
              entry: {
                level: "error",
                text: "404",
                url: "http://127.0.0.1:9113/missing.png",
              },
            },
          },
          {
            method: "Log.entryAdded",
            params: { entry: { level: "error", text: "CSP", url: "" } },
          },
          {
            method: "Network.requestWillBeSent",
            params: { request: { url: "http://127.0.0.1:9113/app.js" } },
          },
          {
            method: "Network.requestWillBeSent",
            params: { request: { url: "data:image/png;base64,AA==" } },
          },
          {
            method: "Network.requestWillBeSent",
            params: { request: { url: "blob:http://127.0.0.1:9113/123" } },
          },
          {
            method: "Network.requestWillBeSent",
            params: { request: { url: "https://cdn.example.com/font.woff2" } },
          },
          {
            method: "Network.requestWillBeSent",
            params: { request: {} },
          },
        ]) {
          browser.emit({ sessionId: "page-1", ...event });
        }
        return errors;
      },
    );

    expect(noted).toEqual([
      "The page threw: Thrown",
      "The page logged an error: Oops",
      "The browser said: 404 (http://127.0.0.1:9113/missing.png)",
      "The browser said: CSP",
      "Cross-origin: https://cdn.example.com/font.woff2",
    ]);
    expect(browser.methods()).toContain("Network.enable");
  });

  it("uses the default crossOrigin formatter when origin is set without custom format", async () => {
    const browser = new FakeBrowser();

    const noted = await withPage(
      new DevToolsConnection(browser),
      VIEWPORT,
      async (page) => {
        const errors = await watchPage(page, {
          origin: "http://127.0.0.1:9113",
        });
        browser.emit({
          sessionId: "page-1",
          method: "Network.requestWillBeSent",
          params: { request: { url: "https://other.test/a.js" } },
        });
        return errors;
      },
    );

    expect(noted).toEqual([
      "The page loaded from another origin: https://other.test/a.js",
    ]);
  });
});
