// Pluggable readers and writers for certification files: workspace file I/O,
// validated JSON reading, per-set two-phase artifact writers, and the
// default certificates + par writer.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { setIdsOf } from "../script.ts";
import { certificatesText, jsonFileText, sorted } from "./format.ts";
import type {
  Certificates,
  CertifyArtifacts,
  CertifyFiles,
  CertifyGame,
  SetArtifactsConfig,
} from "./types.ts";

/**
 * Reads and writes a game's files, by their paths from its folder, creating
 * missing parent folders when writing so a set's first files succeed.
 */
export function workspaceFiles(root: string): CertifyFiles {
  return {
    read: async (path) => {
      try {
        return await readFile(join(root, path), "utf8");
      } catch (error) {
        if (isMissingFile(error)) return null;
        throw error;
      }
    },
    write: async (path, text) => {
      const full = join(root, path);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, text);
    },
  };
}

/** Returns whether reading a file failed because it isn't there. */
function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

/**
 * Reads and validates a JSON file from a workspace, returning null where
 * the file isn't there, or throwing, naming the file, where it isn't JSON
 * or fails `isValid`.
 *
 * @param label What the file is expected to hold (used in `<path> isn't <label>.`).
 */
export async function readCertifyJson<T>(
  files: CertifyFiles,
  path: string,
  isValid: (value: unknown) => value is T,
  label: string,
): Promise<T | null> {
  const text = await files.read(path);
  if (text === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} isn't JSON.`, { cause: error });
  }
  if (isValid(value)) return value;
  throw new Error(`${path} isn't ${label}.`);
}

/**
 * Builds pluggable per-set {@link CertifyArtifacts}: reads every set's kept
 * state before queueing, formats all touched sets' files before writing any
 * (so a formatting error leaves every file untouched), and writes them in
 * order.
 */
export function perSetArtifacts<Kept>(
  config: SetArtifactsConfig<Kept>,
): CertifyArtifacts<ReadonlyMap<string, Kept>> {
  return {
    read: async (api, files) => {
      const kept = new Map<string, Kept>();
      for (const set of setIdsOf(api.levels)) {
        kept.set(set, await config.readSet(set, files));
      }
      return kept;
    },
    write: async (api, certified, kept, files) => {
      const texts: (readonly [path: string, text: string])[] = [];
      for (const set of setIdsOf(api.levels)) {
        const levels = api.levels.filter((entry) => entry.set.id === set);
        const touched = certified.some((job) =>
          levels.some((entry) => entry.number === job.level),
        );
        if (!touched) continue;
        texts.push(
          ...config.formatSet(
            api,
            set,
            levels,
            certified,
            kept.get(set) ?? config.empty,
          ),
        );
      }
      for (const [path, text] of texts) {
        await files.write(path, text);
      }
      return texts.map(([path]) => path);
    },
  };
}

/** Returns whether a value is a non-null, non-array object. */
function isPlainRecord(
  value: unknown,
): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Returns whether a parsed JSON value is a set's certificates table: level id -> depth -> array of shots. */
function isCertificates(value: unknown): value is Certificates {
  if (!isPlainRecord(value)) return false;
  return Object.values(value).every(
    (depths) =>
      isPlainRecord(depths) && Object.values(depths).every(Array.isArray),
  );
}

/**
 * Returns the default {@link CertifyArtifacts} for a game that keeps one
 * `<set>.json` certificates file per set and a single whole-game `par` file.
 */
export function defaultCertifyArtifacts(
  game: Pick<CertifyGame, "certificates" | "par">,
): CertifyArtifacts<ReadonlyMap<string, Certificates>> {
  const certificatesPath = (set: string): string =>
    `${game.certificates}/${set}.json`;
  return {
    read: async (api, files) => {
      const kept = new Map<string, Certificates>();
      for (const set of setIdsOf(api.levels)) {
        const path = certificatesPath(set);
        const parsed = await readCertifyJson(
          files,
          path,
          isCertificates,
          "a set's certificates",
        );
        kept.set(set, parsed ?? {});
      }
      return kept;
    },
    write: async (api, certified, kept, files) => {
      const written: string[] = [];
      const pars: Record<string, Record<string, number>> = {};
      for (const set of setIdsOf(api.levels)) {
        const levels = api.levels.filter((entry) => entry.set.id === set);
        const was = kept.get(set) ?? {};
        const touched = certified.some((job) =>
          levels.some((entry) => entry.number === job.level),
        );
        const certificates: Record<
          string,
          Record<string, readonly unknown[]>
        > = touched ? {} : { ...was };
        if (touched) {
          for (const entry of levels) {
            for (const depth of api.depths) {
              const job = certified.find(
                (each) => each.level === entry.number && each.depth === depth,
              );
              const line =
                job === undefined
                  ? was[entry.data.id]?.[String(depth)]
                  : job.solved?.line;
              if (line !== undefined) {
                (certificates[entry.data.id] ??= {})[String(depth)] = line;
              }
            }
          }
          const path = certificatesPath(set);
          await files.write(path, certificatesText(certificates));
          written.push(path);
        }
        for (const [id, lines] of Object.entries(certificates)) {
          for (const [depth, line] of Object.entries(lines)) {
            (pars[id] ??= {})[depth] = api.parFrom(line.length);
          }
        }
      }
      await files.write(game.par, jsonFileText(sorted(pars)));
      return [...written, game.par];
    },
  };
}
