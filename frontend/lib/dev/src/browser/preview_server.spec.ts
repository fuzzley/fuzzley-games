import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type VitePreviewFn, servePreview } from "./preview_server.ts";

describe("servePreview", () => {
  let root = "";

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "fz-preview-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("serves dist/index.html over 127.0.0.1 on an ephemeral port and stops cleanly", async () => {
    await mkdir(join(root, "dist"));
    await writeFile(join(root, "dist/index.html"), "<p>Built game</p>");

    const server = await servePreview(root);
    const body = await (await fetch(server.url)).text();
    await server.close();

    expect(server.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    expect(body).toContain("Built game");
    await expect(fetch(server.url)).rejects.toThrow("fetch failed");
  });

  it("resolves vite from a workspace root that has vite installed in node_modules", async () => {
    const devRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
    const server = await servePreview(devRoot);
    try {
      expect(server.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
    } finally {
      await server.close();
    }
  });

  it("falls back to http://127.0.0.1:<port>/ when an explicit port is requested and resolvedUrls is absent", async () => {
    let closed = 0;
    let passedConfig: Parameters<VitePreviewFn>[0] | undefined;
    const fakePreview: VitePreviewFn = (config) => {
      passedConfig = config;
      return Promise.resolve({
        resolvedUrls: null,
        close: () => {
          closed += 1;
          return Promise.resolve();
        },
      });
    };

    const server = await servePreview(root, {
      port: 9123,
      loadPreview: () => Promise.resolve(fakePreview),
    });
    await server.close();

    expect({
      url: server.url,
      closed,
      preview: passedConfig?.preview,
    }).toEqual({
      url: "http://127.0.0.1:9123/",
      closed: 1,
      preview: {
        host: "127.0.0.1",
        port: 9123,
        strictPort: true,
        open: false,
      },
    });
  });

  it("closes the server and throws when port is 0 and Vite gives no local URL", async () => {
    let closed = 0;
    const fakePreview: VitePreviewFn = () =>
      Promise.resolve({
        resolvedUrls: { local: [] },
        close: () => {
          closed += 1;
          return Promise.resolve();
        },
      });

    await expect(
      servePreview(root, { loadPreview: () => Promise.resolve(fakePreview) }),
    ).rejects.toThrow("The preview server gave no address.");
    expect(closed).toBe(1);
  });
});
