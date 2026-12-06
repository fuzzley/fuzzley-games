// @vitest-environment jsdom
// paintRoles() and paintRolesWhile() paint the page, so their specs run in
// jsdom, apart from the rest of the entry's, which run in Node.
import { paintRoles, paintRolesWhile } from "./index.ts";

const ROOT = document.documentElement;
const NAMES = { ground: "page", ink: "text" };

describe("paintRoles", () => {
  it("paints each color under the role its key names", () => {
    paintRoles(NAMES, { ground: "#ffffff", ink: "#111111" });

    expect({
      page: ROOT.style.getPropertyValue("--fz-page"),
      text: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({ page: "#ffffff", text: "#111111" });
  });

  it("takes its colors off the page once the test finishes", () => {
    // Registered first, so it runs last, after the cleanup it checks.
    onTestFinished(() => {
      expect({
        page: ROOT.style.getPropertyValue("--fz-page"),
        text: ROOT.style.getPropertyValue("--fz-text"),
      }).toEqual({ page: "", text: "" });
    });

    paintRoles(NAMES, { ground: "#ffffff", ink: "#111111" });

    expect(ROOT.style.getPropertyValue("--fz-page")).toBe("#ffffff");
  });

  it("gives back a color the page held before it", () => {
    onTestFinished(() => {
      ROOT.removeAttribute("style");
    });
    // Registered after the line above, so it runs before it, but after the
    // cleanup it checks.
    onTestFinished(() => {
      expect(ROOT.style.getPropertyValue("--fz-page")).toBe("#808080");
    });
    ROOT.style.setProperty("--fz-page", "#808080");

    paintRoles(NAMES, { ground: "#ffffff", ink: "#111111" });

    expect(ROOT.style.getPropertyValue("--fz-page")).toBe("#ffffff");
  });

  describe("in a beforeAll", () => {
    let thrown = false;

    beforeAll(() => {
      try {
        paintRoles(NAMES, { ground: "#ffffff", ink: "#111111" });
      } catch {
        thrown = true;
      }
    });

    it("throws, having painted nothing", () => {
      expect({
        thrown,
        page: ROOT.style.getPropertyValue("--fz-page"),
      }).toEqual({ thrown: true, page: "" });
    });
  });
});

describe("paintRolesWhile", () => {
  afterEach(() => {
    ROOT.removeAttribute("style");
  });

  it("paints roles during synchronous work, returns its value, and removes unset roles after", () => {
    let seen: { page: string; text: string } | undefined;

    const value = paintRolesWhile(
      NAMES,
      { ground: "#ffffff", ink: "#111111" },
      () => {
        seen = {
          page: ROOT.style.getPropertyValue("--fz-page"),
          text: ROOT.style.getPropertyValue("--fz-text"),
        };
        return 42;
      },
    );

    expect({
      value,
      seen,
      afterPage: ROOT.style.getPropertyValue("--fz-page"),
      afterText: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({
      value: 42,
      seen: { page: "#ffffff", text: "#111111" },
      afterPage: "",
      afterText: "",
    });
  });

  it("restores prior colors and removes unset ones when synchronous work finishes", () => {
    ROOT.style.setProperty("--fz-page", "#808080");
    let during = "";

    paintRolesWhile(NAMES, { ground: "#ffffff", ink: "#111111" }, () => {
      during = ROOT.style.getPropertyValue("--fz-page");
    });

    expect({
      during,
      page: ROOT.style.getPropertyValue("--fz-page"),
      text: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({ during: "#ffffff", page: "#808080", text: "" });
  });

  it("restores prior and unset roles when synchronous work throws", () => {
    ROOT.style.setProperty("--fz-page", "#808080");

    expect(() =>
      paintRolesWhile(NAMES, { ground: "#ffffff", ink: "#111111" }, () => {
        throw new Error("sync boom");
      }),
    ).toThrow("sync boom");
    expect({
      page: ROOT.style.getPropertyValue("--fz-page"),
      text: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({ page: "#808080", text: "" });
  });

  it("keeps roles painted until async work resolves, then restores them", async () => {
    ROOT.style.setProperty("--fz-page", "#808080");
    let finish!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      finish = resolve;
    });

    const running = paintRolesWhile(
      NAMES,
      { ground: "#ffffff", ink: "#111111" },
      () => pending,
    );
    const duringPage = ROOT.style.getPropertyValue("--fz-page");
    const duringText = ROOT.style.getPropertyValue("--fz-text");
    finish("done");
    const result = await running;

    expect({
      result,
      duringPage,
      duringText,
      afterPage: ROOT.style.getPropertyValue("--fz-page"),
      afterText: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({
      result: "done",
      duringPage: "#ffffff",
      duringText: "#111111",
      afterPage: "#808080",
      afterText: "",
    });
  });

  it("restores roles when async work rejects", async () => {
    ROOT.style.setProperty("--fz-page", "#808080");

    const running = paintRolesWhile(
      NAMES,
      { ground: "#ffffff", ink: "#111111" },
      () => Promise.reject(new Error("async boom")),
    );

    await expect(running).rejects.toThrow("async boom");
    expect({
      page: ROOT.style.getPropertyValue("--fz-page"),
      text: ROOT.style.getPropertyValue("--fz-text"),
    }).toEqual({ page: "#808080", text: "" });
  });

  it.each([
    ["null", null],
    ["a plain object", { ok: true }],
    ["an object with a non-function then", { then: "not a function" }],
  ])(
    "restores immediately when synchronous work returns %s",
    (_label, returned) => {
      const value = paintRolesWhile(
        NAMES,
        { ground: "#ffffff", ink: "#111111" },
        () => returned,
      );

      expect({
        value,
        page: ROOT.style.getPropertyValue("--fz-page"),
        text: ROOT.style.getPropertyValue("--fz-text"),
      }).toEqual({ value: returned, page: "", text: "" });
    },
  );

  it("keeps roles painted until a custom PromiseLike thenable settles, then restores them", async () => {
    let finish!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      finish = resolve;
    });
    const thenable: PromiseLike<string> = {
      then: (onfulfilled, onrejected) => pending.then(onfulfilled, onrejected),
    };

    const running = paintRolesWhile(
      NAMES,
      { ground: "#ffffff", ink: "#111111" },
      () => thenable,
    );
    const duringPage = ROOT.style.getPropertyValue("--fz-page");
    finish("settled");
    const result = await running;

    expect({
      result,
      duringPage,
      afterPage: ROOT.style.getPropertyValue("--fz-page"),
    }).toEqual({
      result: "settled",
      duringPage: "#ffffff",
      afterPage: "",
    });
  });

  it("keeps roles painted until a callable thenable settles, then restores them", async () => {
    let finish!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      finish = resolve;
    });
    const callable: PromiseLike<string> = Object.assign(() => undefined, {
      then: <TResult1 = string, TResult2 = never>(
        onfulfilled?:
          ((value: string) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?:
          ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
      ) => pending.then(onfulfilled, onrejected),
    });

    const running = paintRolesWhile(
      NAMES,
      { ground: "#ffffff", ink: "#111111" },
      () => callable,
    );
    const duringPage = ROOT.style.getPropertyValue("--fz-page");
    finish("called");
    const result = await running;

    expect({
      result,
      duringPage,
      afterPage: ROOT.style.getPropertyValue("--fz-page"),
    }).toEqual({
      result: "called",
      duringPage: "#ffffff",
      afterPage: "",
    });
  });

  describe("in a beforeAll", () => {
    let seen = "";

    beforeAll(async () => {
      await paintRolesWhile(
        NAMES,
        { ground: "#ffffff", ink: "#111111" },
        async () => {
          seen = ROOT.style.getPropertyValue("--fz-page");
          await Promise.resolve();
        },
      );
    });

    it("paints during the hook and restores before tests run", () => {
      expect({
        seen,
        page: ROOT.style.getPropertyValue("--fz-page"),
      }).toEqual({ seen: "#ffffff", page: "" });
    });
  });
});
