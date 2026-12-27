import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  type ChromeSearch,
  DevToolsConnection,
  DevToolsLostError,
  findChrome,
  withChrome,
} from "./chrome.ts";
import { FakeBrowser, NEVER } from "../testing/fake_browser.ts";

describe("findChrome", () => {
  /** A search of a Linux machine with only Chromium installed. */
  const search: ChromeSearch = {
    env: {},
    platform: "linux",
    exists: (path) => Promise.resolve(path === "/usr/bin/chromium"),
  };

  it("takes the Chrome asked for", async () => {
    expect(await findChrome("/opt/chrome", search)).toBe("/opt/chrome");
  });

  it("takes the Chrome CHROME_PATH names", async () => {
    const named = { ...search, env: { CHROME_PATH: "/opt/beta" } };

    expect(await findChrome(undefined, named)).toBe("/opt/beta");
  });

  it("takes the first Chrome installed in a usual place", async () => {
    expect(await findChrome(undefined, search)).toBe("/usr/bin/chromium");
  });

  it("says when it finds none", async () => {
    const bare = { ...search, platform: "aix" as const };

    await expect(findChrome(undefined, bare)).rejects.toThrow(
      "Found no Chrome",
    );
  });
});

/**
 * Writes a shell script that stands for Chrome, running `body` with the
 * folder of the profile it is handed as `$profile`, and returns its path.
 */
async function fakeChrome(body: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "fz-dev-chrome-"));
  onTestFinished(() => rm(folder, { recursive: true, force: true }));
  const chrome = join(folder, "chrome");
  const profile =
    "for arg; do case $arg in --user-data-dir=*) profile=${arg#*=};; esac; done";
  await writeFile(chrome, `#!/bin/sh\n${profile}\n${body}\n`, {
    mode: 0o755,
  });
  return chrome;
}

/** What a fake Chrome runs to say where it listens, as Chrome does once it has started. */
const LISTENING = `printf '9222\\n/devtools/browser/fake\\n' > "$profile/DevToolsActivePort"`;

/** What a fake Chrome runs to stay up, deaf to SIGTERM, till it is killed. */
const DEAF = "trap '' TERM";

/** Returns how a spec connects to a fake Chrome: to a fake browser. */
function connectingTo(
  browser: FakeBrowser,
): (url: string) => Promise<DevToolsConnection> {
  return () => Promise.resolve(new DevToolsConnection(browser));
}

describe("withChrome", () => {
  // Node takes Chrome's first option for one of its own it doesn't know, and
  // exits at once, as a Chrome that can't start does.
  it("says when Chrome exits before it starts, and what it said, rather than waiting out its limit", async () => {
    const started = withChrome(
      { chrome: process.execPath, name: "fz-dev-spec" },
      () => Promise.resolve(),
    );

    await expect(started).rejects.toThrow(
      /^Chrome exited \(\d+\) before it started\. Chrome's last words:\n.*bad option: --headless=new\n/,
    );
  });

  // A shell script stands for a Chrome the system kills as it starts.
  it.skipIf(process.platform === "win32")(
    "says when a signal ends Chrome before it starts",
    async () => {
      const folder = await mkdtemp(join(tmpdir(), "fz-dev-chrome-"));
      onTestFinished(() => rm(folder, { recursive: true, force: true }));
      const chrome = join(folder, "chrome");
      await writeFile(chrome, "#!/bin/sh\nkill -KILL $$\n", { mode: 0o755 });

      const started = withChrome({ chrome, name: "fz-dev-spec" }, () =>
        Promise.resolve(),
      );

      await expect(started).rejects.toThrow(
        "Chrome exited (SIGKILL) before it started.",
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "says when Chrome doesn't start in time, stopping it though it won't stop when told",
    async () => {
      const chrome = await fakeChrome(`${DEAF}\nexec sleep 30`);

      const started = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve(),
        { launchTimeoutMs: 200, stopGraceMs: 100 },
      );

      await expect(started).rejects.toThrow(
        new Error("Chrome did not start within 200 ms."),
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "has Chrome draw WebGL in software where there is no GPU, so a page is seen as WebGL draws it",
    async () => {
      const chrome = await fakeChrome(
        `printf '%s\\n' "$@" > "$(dirname "$0")/options"\n${LISTENING}\nexec sleep 30`,
      );

      await withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve(),
        { connect: connectingTo(new FakeBrowser()) },
      );

      const options = await readFile(join(dirname(chrome), "options"), "utf8");
      expect(options.split("\n")).toContain("--enable-unsafe-swiftshader");
    },
  );

  it.skipIf(process.platform === "win32")(
    "stops Chrome once its use is done, killing it where it won't stop when told",
    async () => {
      const chrome = await fakeChrome(`${DEAF}\n${LISTENING}\nexec sleep 30`);

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve("done"),
        { connect: connectingTo(new FakeBrowser()), stopGraceMs: 100 },
      );

      expect(await used).toBe("done");
    },
  );

  it.skipIf(process.platform === "win32")(
    "says what Chrome last wrote where it stops serving the script, as where it crashes",
    async () => {
      const chrome = await fakeChrome(
        `echo 'Received signal 11 SEGV_MAPERR' >&2\n${LISTENING}\nexec sleep 30`,
      );
      const browser = new FakeBrowser({ "Browser.getVersion": NEVER });

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        (devtools) => {
          const sent = devtools.send("Browser.getVersion");
          browser.drop();
          return sent;
        },
        { connect: connectingTo(browser) },
      );

      await expect(used).rejects.toThrow(
        new DevToolsLostError(
          "Chrome closed its DevTools connection. Chrome's last words:\nReceived signal 11 SEGV_MAPERR",
        ),
      );
    },
  );

  it.skipIf(process.platform === "win32")(
    "lets go of Chrome's stderr once it has stopped, though a child of its own holds it open",
    async () => {
      const chrome = await fakeChrome(
        `sleep 10 &\necho $! > "$(dirname "$0")/child"\n${LISTENING}\nexec sleep 30`,
      );
      onTestFinished(async () => {
        const child = await readFile(join(dirname(chrome), "child"), "utf8");
        process.kill(Number(child));
      });

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.resolve("done"),
        { connect: connectingTo(new FakeBrowser()) },
      );

      expect(await used).toBe("done");
    },
  );

  it.skipIf(process.platform === "win32")(
    "throws an error of the script's own as it is",
    async () => {
      const chrome = await fakeChrome(
        `echo 'Chrome is talkative' >&2\n${LISTENING}\nexec sleep 30`,
      );
      const thrown = new Error("Nothing matched main.");

      const used = withChrome(
        { chrome, name: "fz-dev-spec" },
        () => Promise.reject(thrown),
        { connect: connectingTo(new FakeBrowser()) },
      );

      await expect(used).rejects.toBe(thrown);
    },
  );

  it("says when there is no such Chrome to run", async () => {
    const chrome = join(tmpdir(), "fz-dev-no-such-chrome");

    const started = withChrome({ chrome, name: "fz-dev-spec" }, () =>
      Promise.resolve(),
    );

    await expect(started).rejects.toThrow(/ENOENT/);
  });
});
