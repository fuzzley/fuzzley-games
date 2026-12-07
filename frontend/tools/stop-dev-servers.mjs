#!/usr/bin/env node
/**
 * Force stops every Vite dev server running from this checkout: the root's
 * `yarn stop`.
 *
 *   yarn stop
 *   yarn stop --dry-run
 *
 * A server is a process running this checkout's own Vite, excluding `vite
 * build`. Every workspace of the frontend runs the one copy installed in
 * frontend/node_modules, so the site's server and every game's go. The yarn
 * and shell processes that launched it, and everything it spawned (Dart Sass,
 * esbuild), go with it. A server from another project is left alone, even one
 * on the same port.
 *
 * `@fz/dev/stop-servers` holds what it does, with its specs.
 */
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runStopServers } from "@fz/dev/stop-servers";

/** The frontend's folder, whose `node_modules` holds this checkout's Vite. */
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

if (import.meta.main) {
  process.exitCode = await runStopServers(process.argv.slice(2), ROOT);
}
