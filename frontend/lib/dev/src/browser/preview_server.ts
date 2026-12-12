// Lazy Vite preview server helper shared by layout and bug-report checks.
// Loads Vite dynamically via `import()` so importing this module does not
// eagerly load Vite.

import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** Describes a running preview server: its loopback URL, and how to close it. */
export interface PreviewServer {
  readonly url: string;
  readonly close: () => Promise<void>;
}

/** Holds what {@link servePreview} reads of Vite's `PreviewServer`. */
export interface VitePreviewHandle {
  readonly resolvedUrls?: { readonly local: readonly string[] } | null;
  readonly close: () => Promise<void>;
}

/** Starts a preview server, as Vite's `preview()` does. */
export type VitePreviewFn = (config: {
  readonly root: string;
  readonly logLevel: "silent";
  readonly preview: {
    readonly host: string;
    readonly port: number;
    readonly strictPort: boolean;
    readonly open: boolean;
  };
}) => Promise<VitePreviewHandle>;

/** Says which port {@link servePreview} serves on, and how it loads Vite. */
export interface PreviewServerOptions {
  /** Loopback port to bind; `0` picks an ephemeral port (default). */
  readonly port?: number;
  /** Resolves and loads Vite's `preview` function; defaults to `root`'s Vite or `@fz/dev`'s. */
  readonly loadPreview?: (root: string) => Promise<VitePreviewFn>;
}

/** Resolves Vite from `root`'s `package.json`, falling back to `@fz/dev`'s own Vite. */
async function defaultLoadPreview(root: string): Promise<VitePreviewFn> {
  let entry: string;
  try {
    entry = pathToFileURL(
      createRequire(join(root, "package.json")).resolve("vite"),
    ).href;
  } catch {
    entry = "vite";
  }
  const vite = (await import(entry)) as { readonly preview: VitePreviewFn };
  return vite.preview;
}

/**
 * Serves a workspace's `dist/` build over loopback (`127.0.0.1`) using Vite's
 * preview server, silently and without opening a desktop browser, and returns
 * its URL and `close()` handle.
 */
export async function servePreview(
  root: string,
  { port = 0, loadPreview = defaultLoadPreview }: PreviewServerOptions = {},
): Promise<PreviewServer> {
  const preview = await loadPreview(root);
  // The loopback address itself, not `localhost`, which can name ::1 to the
  // server and 127.0.0.1 to a client dialing it; and no browser of the
  // desktop's, whatever the game's own config asks, as the checks bring
  // their own.
  const server = await preview({
    root,
    logLevel: "silent",
    preview: { host: "127.0.0.1", port, strictPort: true, open: false },
  });
  const url =
    server.resolvedUrls?.local[0] ??
    (port > 0 ? `http://127.0.0.1:${String(port)}/` : undefined);
  if (!url) {
    await server.close();
    throw new Error("The preview server gave no address.");
  }
  return { url, close: () => server.close() };
}
