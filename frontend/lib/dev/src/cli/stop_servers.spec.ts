import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { recordingPrinter } from "./script.ts";
import {
  type ProcessInfo,
  type SignalProcess,
  findDevServers,
  isDevServer,
  isLauncher,
  isRunning,
  killAll,
  listLinuxProcesses,
  listProcesses,
  parseLinuxProc,
  parsePsOutput,
  parseWindowsProcesses,
  runStopServers,
  waitForExit,
} from "./stop_servers.ts";

const ROOT = "/work/fuzzley/frontend";

/** Builds a minimal process record for matching and tree specs. */
function proc(
  overrides: Partial<ProcessInfo> & { readonly pid: number },
): ProcessInfo {
  return {
    ppid: 1,
    name: "node",
    cmdline: "",
    ...overrides,
  };
}

describe("isDevServer", () => {
  it.each<[string, string, string | undefined, string]>([
    [
      "full path to vite.js",
      `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      undefined,
      ROOT,
    ],
    [
      "full path to .bin/vite with preview subcommand",
      `${ROOT}/node_modules/.bin/vite preview --port 9013`,
      undefined,
      ROOT,
    ],
    [
      "Windows backslashes, uppercase letters, and trailing slash in root",
      "node C:\\Work\\Fuzzley\\Frontend\\node_modules\\.bin\\vite.cmd --port 4200",
      undefined,
      "C:\\Work\\Fuzzley\\Frontend\\",
    ],
    [
      "checkout living inside a /build/ directory",
      "node /srv/build/frontend/node_modules/vite/bin/vite.js --port 9013",
      undefined,
      "/srv/build/frontend",
    ],
    [
      "dev server passing --outDir build later in arguments",
      `node ${ROOT}/node_modules/vite/bin/vite.js --port 9013 --outDir build`,
      undefined,
      ROOT,
    ],
    [
      "subcommand that merely starts with build (builder)",
      `node ${ROOT}/node_modules/.bin/vite builder`,
      undefined,
      ROOT,
    ],
    [
      "relative ./node_modules/.bin/vite from root cwd",
      "./node_modules/.bin/vite --port 4200",
      ROOT,
      ROOT,
    ],
    [
      "relative node_modules/vite/bin/vite.js from workspace cwd",
      "node node_modules/vite/bin/vite.js",
      `${ROOT}/games/rickashay`,
      ROOT,
    ],
  ])("matches %s", (_, cmdline, cwd, root) => {
    expect(
      isDevServer(
        proc({ pid: 10, cmdline, ...(cwd === undefined ? {} : { cwd }) }),
        root,
      ),
    ).toBe(true);
  });

  it.each<[string, string, string | undefined]>([
    [
      "bare vite build",
      `node ${ROOT}/node_modules/vite/bin/vite.js build`,
      undefined,
    ],
    [
      "vite build with extra flags",
      `node ${ROOT}/node_modules/vite/bin/vite.js build --mode production`,
      undefined,
    ],
    [
      "double-quoted build subcommand",
      `node ${ROOT}/node_modules/.bin/vite "build"`,
      undefined,
    ],
    [
      "Windows cmd caret-quoted build subcommand",
      `node ${ROOT}/node_modules/vite/bin/vite.js ^"build^" --emptyOutDir`,
      undefined,
    ],
    [
      "relative vite build inside root cwd",
      "./node_modules/.bin/vite build",
      ROOT,
    ],
    [
      "Vitest under node_modules/.bin/vitest",
      `node ${ROOT}/node_modules/.bin/vitest run`,
      undefined,
    ],
    [
      "another checkout's Vite",
      "node /other/project/frontend/node_modules/vite/bin/vite.js --port 4200",
      undefined,
    ],
    [
      "another checkout whose path ends with root",
      `node /other${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      undefined,
    ],
    [
      "relative Vite outside root cwd",
      "./node_modules/.bin/vite --port 4200",
      "/work/fuzzley/frontend-other",
    ],
    [
      "relative Vite with unknown cwd",
      "./node_modules/.bin/vite --port 4200",
      undefined,
    ],
  ])("excludes %s", (_, cmdline, cwd) => {
    expect(
      isDevServer(
        proc({ pid: 10, cmdline, ...(cwd === undefined ? {} : { cwd }) }),
        ROOT,
      ),
    ).toBe(false);
  });
});

describe("isLauncher", () => {
  it.each<[string, string]>([
    ["yarn start", "node yarn.js start"],
    ["yarn dev:all", "yarn dev:all"],
    ["yarn workspace preview", "yarn workspace solitaire preview"],
    ["npm run dev", "npm run dev"],
    [
      "Windows caret-quoted yarn workspace run start",
      'node yarn.js ^"workspace^" site ^"run^" ^"start^"',
    ],
    ["sh -c vite", 'sh -c "vite --port 4200"'],
    ["cmd.exe /c vite", 'cmd.exe /d /s /c "vite --port 4200"'],
    ["dev-all.mjs", "node site/tools/dev-all.mjs"],
  ])("recognizes %s", (_, cmdline) => {
    expect(isLauncher(proc({ pid: 5, cmdline }))).toBe(true);
  });

  it.each<[string, string]>([
    ["yarn build", "yarn build"],
    ["yarn test", "yarn workspace site test"],
    ["plain shell", "/bin/bash"],
  ])("ignores %s", (_, cmdline) => {
    expect(isLauncher(proc({ pid: 5, cmdline }))).toBe(false);
  });
});

describe("process listing parsers", () => {
  it("parses Windows PowerShell JSON arrays and single objects, preserving nulls", () => {
    const single = JSON.stringify({
      ProcessId: 42,
      ParentProcessId: 1,
      Name: null,
      CommandLine: null,
      Started: null,
    });
    const list = JSON.stringify([
      {
        ProcessId: 10,
        ParentProcessId: 2,
        Name: "node.exe",
        CommandLine: "node vite.js",
        Started: 1_700_000_000_000,
      },
    ]);

    expect(parseWindowsProcesses(single)).toEqual([
      { pid: 42, ppid: 1, name: "", cmdline: "" },
    ]);
    expect(parseWindowsProcesses(list)).toEqual([
      {
        pid: 10,
        ppid: 2,
        name: "node.exe",
        cmdline: "node vite.js",
        started: 1_700_000_000_000,
      },
    ]);
  });

  it("parses Linux /proc stat and cmdline with parentheses/spaces and kernel threads", () => {
    const user = parseLinuxProc(
      123,
      "123 (Web (Main) Thread) S 45 123 123 0",
      ["/usr/bin/node", "vite.js", "--port", "4200", ""].join("\0"),
      ROOT,
    );
    const spacedArgv0 = parseLinuxProc(
      124,
      "124 (worker) S 45 0",
      "/usr/bin/node --inspect\0",
    );
    const kernel = parseLinuxProc(2, "2 (kthreadd (0)) S 0 0 0", "");

    expect({ user, spacedArgv0, kernel }).toEqual({
      user: {
        pid: 123,
        ppid: 45,
        name: "node",
        cmdline: "/usr/bin/node vite.js --port 4200",
        cwd: ROOT,
      },
      spacedArgv0: {
        pid: 124,
        ppid: 45,
        name: "node",
        cmdline: "/usr/bin/node --inspect",
      },
      kernel: {
        pid: 2,
        ppid: 0,
        name: "kthreadd (0)",
        cmdline: "",
      },
    });
  });

  it("parses ps -eo output and skips blank or malformed lines", () => {
    const stdout = [
      "  101    1 /usr/local/bin/node vite.js --port 4200",
      "  102  101 esbuild",
      "not-a-process-line",
      "",
    ].join("\n");

    expect(parsePsOutput(stdout)).toEqual([
      {
        pid: 101,
        ppid: 1,
        name: "node",
        cmdline: "/usr/local/bin/node vite.js --port 4200",
      },
      {
        pid: 102,
        ppid: 101,
        name: "esbuild",
        cmdline: "esbuild",
      },
    ]);
  });

  it("reads numeric PID folders from a /proc tree, tolerating unreadable cwd and missing files", async () => {
    const fakeProc = await mkdtemp(join(tmpdir(), "fz-proc-"));
    try {
      await mkdir(join(fakeProc, "10"));
      await writeFile(join(fakeProc, "10/stat"), "10 (node) S 1 0");
      await writeFile(join(fakeProc, "10/cmdline"), "/usr/bin/node\0vite.js\0");
      await symlink(fakeProc, join(fakeProc, "10/cwd"), "junction");
      // Process with no cwd symlink (simulates another user's unreadable link).
      await mkdir(join(fakeProc, "11"));
      await writeFile(join(fakeProc, "11/stat"), "11 (esbuild) S 10 0");
      await writeFile(join(fakeProc, "11/cmdline"), "esbuild\0");
      // Process that vanished before stat/cmdline could be read.
      await mkdir(join(fakeProc, "12"));
      // Non-numeric entry ignored.
      await mkdir(join(fakeProc, "self"));

      const procs = await listLinuxProcesses(fakeProc);
      procs.sort((a, b) => a.pid - b.pid);

      expect(
        procs.map((item) =>
          item.cwd === undefined
            ? item
            : { ...item, cwd: item.cwd.replace(/[/\\]+$/, "") },
        ),
      ).toEqual([
        {
          pid: 10,
          ppid: 1,
          name: "node",
          cmdline: "/usr/bin/node vite.js",
          cwd: fakeProc,
        },
        {
          pid: 11,
          ppid: 10,
          name: "esbuild",
          cmdline: "esbuild",
        },
      ]);
    } finally {
      await rm(fakeProc, { recursive: true, force: true });
    }
  });

  it("dispatches listProcesses to PowerShell on win32, /proc on linux, and ps otherwise", async () => {
    const calls: string[] = [];
    const fakeExec = (file: string, args: readonly string[]): string => {
      calls.push(`${file} ${args[0] ?? ""}`);
      return file === "powershell.exe"
        ? JSON.stringify({
            ProcessId: 7,
            ParentProcessId: 1,
            Name: "node.exe",
            CommandLine: "node vite",
            Started: 100,
          })
        : " 8 1 /bin/vite\n";
    };
    const fakeProc = await mkdtemp(join(tmpdir(), "fz-proc-dispatch-"));
    try {
      await mkdir(join(fakeProc, "9"));
      await writeFile(join(fakeProc, "9/stat"), "9 (node) S 1 0");
      await writeFile(join(fakeProc, "9/cmdline"), "node\0");

      const win = await listProcesses("win32", { exec: fakeExec });
      const lin = await listProcesses("linux", { procRoot: fakeProc });
      const mac = await listProcesses("darwin", { exec: fakeExec });

      expect({
        calls,
        winPids: win.map((p) => p.pid),
        linPids: lin.map((p) => p.pid),
        macPids: mac.map((p) => p.pid),
      }).toEqual({
        calls: ["powershell.exe -NoProfile", "ps -eo"],
        winPids: [7],
        linPids: [9],
        macPids: [8],
      });
    } finally {
      await rm(fakeProc, { recursive: true, force: true });
    }
  });
});

describe("findDevServers", () => {
  it("climbs through launchers, walks children with depth, and spares self and ancestors", () => {
    const procs: ProcessInfo[] = [
      proc({ pid: 1, ppid: 0, name: "init", cmdline: "/sbin/init" }),
      proc({ pid: 20, ppid: 1, name: "bash", cmdline: "/bin/bash" }),
      // Launcher tree containing a dev server and its spawned children.
      proc({ pid: 30, ppid: 20, name: "yarn", cmdline: "yarn dev:all" }),
      proc({
        pid: 31,
        ppid: 30,
        name: "node",
        cmdline: "node site/tools/dev-all.mjs",
      }),
      proc({
        pid: 32,
        ppid: 31,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      }),
      proc({
        pid: 33,
        ppid: 32,
        name: "sass",
        cmdline: "dart sass --embedded",
      }),
      // A vite build under the same shell must NOT be targeted.
      proc({
        pid: 40,
        ppid: 20,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js build`,
      }),
      // The stop script itself under the same shell (pid 20 is an ancestor, spared).
      proc({ pid: 50, ppid: 20, name: "node", cmdline: "node stop.mjs" }),
    ];

    const targets = findDevServers(procs, ROOT, 50);

    expect(targets.map(({ pid, depth }) => ({ pid, depth }))).toEqual([
      { pid: 30, depth: 0 },
      { pid: 31, depth: 1 },
      { pid: 32, depth: 2 },
      { pid: 33, depth: 3 },
    ]);
  });

  it("ignores a reused Windows parent PID started later than its child", () => {
    const procs: ProcessInfo[] = [
      // Newer unrelated launcher that reused PID 10 after original parent exited.
      proc({
        pid: 10,
        ppid: 1,
        name: "yarn",
        cmdline: "yarn start",
        started: 2000,
      }),
      proc({
        pid: 20,
        ppid: 10,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js`,
        started: 1000,
      }),
    ];

    const targets = findDevServers(procs, ROOT, 999);

    expect(targets.map(({ pid, depth }) => ({ pid, depth }))).toEqual([
      { pid: 20, depth: 0 },
    ]);
  });

  it("handles self-parented and multi-node parent cycles without looping", () => {
    const procs: ProcessInfo[] = [
      // Self-parented dev server directly exercises the parent === proc guard.
      proc({
        pid: 30,
        ppid: 30,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      }),
      // 2-node parent cycle between launcher and dev server.
      proc({ pid: 40, ppid: 41, name: "yarn", cmdline: "yarn start" }),
      proc({
        pid: 41,
        ppid: 40,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 9013`,
      }),
    ];

    const targets = findDevServers(procs, ROOT, 999);

    expect(targets.map(({ pid, depth }) => ({ pid, depth }))).toEqual([
      { pid: 30, depth: 0 },
      { pid: 40, depth: 0 },
      { pid: 41, depth: 1 },
    ]);
  });

  it("spares selfPid even when it runs as a child of a targeted dev server", () => {
    const procs: ProcessInfo[] = [
      proc({
        pid: 20,
        ppid: 1,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      }),
      proc({ pid: 21, ppid: 20, name: "sass", cmdline: "dart sass" }),
      proc({ pid: 99, ppid: 20, name: "node", cmdline: "node stop.mjs" }),
    ];

    const targets = findDevServers(procs, ROOT, 99);

    expect(targets.map(({ pid, depth }) => ({ pid, depth }))).toEqual([
      { pid: 21, depth: 1 },
    ]);
  });

  it("stops climbing launchers when reaching an ancestor of selfPid and deduplicates shared subtrees", () => {
    const procs: ProcessInfo[] = [
      // Launcher 10 is an ancestor of self (99), so it must be spared even though it's a launcher.
      proc({ pid: 10, ppid: 1, name: "yarn", cmdline: "yarn dev:all" }),
      proc({ pid: 99, ppid: 10, name: "node", cmdline: "node stop.mjs" }),
      proc({
        pid: 20,
        ppid: 10,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
      }),
      proc({
        pid: 21,
        ppid: 20,
        name: "node",
        cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 9001`,
      }),
    ];

    const targets = findDevServers(procs, ROOT, 99);

    expect(targets.map(({ pid, depth }) => ({ pid, depth }))).toEqual([
      { pid: 20, depth: 0 },
      { pid: 21, depth: 1 },
    ]);
  });
});

describe("isRunning, killAll, and waitForExit", () => {
  it("reports true when signal 0 succeeds or throws EPERM, and false on ESRCH", () => {
    const ok: SignalProcess = () => undefined;
    const eperm: SignalProcess = () => {
      throw Object.assign(new Error("denied"), { code: "EPERM" });
    };
    const esrch: SignalProcess = () => {
      throw Object.assign(new Error("gone"), { code: "ESRCH" });
    };
    const plainError: SignalProcess = () => {
      throw new Error("no code");
    };

    expect({
      ok: isRunning(1, ok),
      eperm: isRunning(2, eperm),
      esrch: isRunning(3, esrch),
      plainError: isRunning(4, plainError),
      self: isRunning(process.pid),
    }).toEqual({
      ok: true,
      eperm: true,
      esrch: false,
      plainError: false,
      self: true,
    });
  });

  it("returns immediately with default waitForExit options when no PIDs are given", async () => {
    expect(await waitForExit([])).toEqual([]);
  });

  it("sends SIGKILL to every PID and swallows errors for already-exited PIDs", () => {
    const killed: [number, number | "SIGKILL"][] = [];
    const signal: SignalProcess = (pid, sig) => {
      killed.push([pid, sig]);
      if (pid === 2) throw new Error("ESRCH");
    };

    killAll([1, 2, 3], signal);

    expect(killed).toEqual([
      [1, "SIGKILL"],
      [2, "SIGKILL"],
      [3, "SIGKILL"],
    ]);
  });

  it("polls until processes exit or returns survivors after timeout", async () => {
    let tick = 0;
    const paused: number[] = [];
    const exitedEarly = await waitForExit([10, 11], {
      isAlive: (pid) => pid === 11 && tick < 50,
      now: () => tick,
      pause: (ms) => {
        paused.push(ms);
        tick += ms;
        return Promise.resolve();
      },
      timeoutMs: 200,
      pollMs: 50,
    });

    tick = 0;
    const survivors = await waitForExit([20, 21], {
      isAlive: (pid) => pid === 21,
      now: () => tick,
      pause: (ms) => {
        tick += ms;
        return Promise.resolve();
      },
      timeoutMs: 100,
      pollMs: 50,
    });

    expect({ exitedEarly, paused, survivors }).toEqual({
      exitedEarly: [],
      paused: [50],
      survivors: [21],
    });
  });
});

describe("runStopServers", () => {
  it("prints usage and exits 0 on --help without listing processes", async () => {
    const printer = recordingPrinter();
    let listed = 0;

    const code = await runStopServers(["--help"], ROOT, {
      ...printer,
      listProcesses: () => {
        listed += 1;
        return Promise.resolve([]);
      },
    });

    expect({ code, listed }).toEqual({ code: 0, listed: 0 });
    expect(printer.out.join("\n")).toContain("Usage: yarn stop [--dry-run]");
  });

  it("exits 2 with usage on unknown options", async () => {
    const printer = recordingPrinter();

    const code = await runStopServers(["--bogus"], ROOT, printer);

    expect(code).toBe(2);
    expect(printer.err.join("\n")).toMatch(
      /Unknown option '--bogus'[^]*Usage: yarn stop/,
    );
  });

  it("reports when no dev server is running", async () => {
    const printer = recordingPrinter();

    const code = await runStopServers([], ROOT, {
      ...printer,
      listProcesses: () => Promise.resolve([]),
    });

    expect({ code, out: printer.out }).toEqual({
      code: 0,
      out: ["No dev server is running."],
    });
  });

  it("lists processes with truncation on --dry-run without killing anything", async () => {
    const printer = recordingPrinter();
    const killed: number[][] = [];
    const server = proc({
      pid: 400,
      name: "node",
      cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
    });

    const code = await runStopServers(["-n"], ROOT, {
      ...printer,
      listProcesses: () => Promise.resolve([server]),
      killAll: (pids) => {
        killed.push([...pids]);
      },
      columns: 24,
    });

    expect({ code, killed, out: printer.out }).toEqual({
      code: 0,
      killed: [],
      out: ["Would stop 1 processes:", "  400 node  node /work/…"],
    });
  });

  it("prints empty detail lines instead of corrupting output when columns <= 0", async () => {
    const printer = recordingPrinter();
    const server = proc({
      pid: 401,
      name: "node",
      cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js --port 4200`,
    });

    const code = await runStopServers(["--dry-run"], ROOT, {
      ...printer,
      listProcesses: () => Promise.resolve([server]),
      columns: 0,
    });

    expect({ code, out: printer.out }).toEqual({
      code: 0,
      out: ["Would stop 1 processes:", ""],
    });
  });

  it("kills matching processes and prints Stopped. when none survive", async () => {
    const printer = recordingPrinter();
    const killed: number[] = [];
    const server = proc({
      pid: 500,
      name: "node",
      cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js`,
    });

    const code = await runStopServers([], ROOT, {
      ...printer,
      listProcesses: () => Promise.resolve([server]),
      killAll: (pids) => {
        killed.push(...pids);
      },
      waitForExit: () => Promise.resolve([]),
      columns: Number.POSITIVE_INFINITY,
    });

    expect({ code, killed, out: printer.out, err: printer.err }).toEqual({
      code: 0,
      killed: [500],
      out: [
        "Stopping 1 processes:",
        `  500 node  node ${ROOT}/node_modules/vite/bin/vite.js`,
        "Stopped.",
      ],
      err: [],
    });
  });

  it("prints surviving PIDs to stderr and exits 1 when processes do not exit", async () => {
    const printer = recordingPrinter();
    const server = proc({
      pid: 600,
      name: "node",
      cmdline: `node ${ROOT}/node_modules/vite/bin/vite.js`,
    });

    const code = await runStopServers([], ROOT, {
      ...printer,
      listProcesses: () => Promise.resolve([server]),
      killAll: () => undefined,
      waitForExit: () => Promise.resolve([600]),
    });

    expect({ code, err: printer.err }).toEqual({
      code: 1,
      err: ["Could not stop 600."],
    });
  });
});
