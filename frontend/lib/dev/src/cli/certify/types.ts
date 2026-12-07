// The types `@fz/dev/certify`'s CLI, worker pool, formatter and artifact
// writers share.

import type { ScriptIo } from "../script.ts";

/** Describes a level of a game, so far as the pool names it. */
export interface CertifyLevel {
  /** Its place in the game, from 1. */
  readonly number: number;
  readonly set: { readonly id: string };
  readonly data: { readonly id: string; readonly name: string };
}

/** Says how widely the solver searched for a line: every aim, or every so many, and how many walls it kept each round. */
export interface CertifySearch {
  readonly aimStep: number;
  readonly beam: number;
}

/** Describes a line the solver found to clear a level: its shots, a round each, each as the game's certificates keep one, and how widely it searched for them. */
export interface SolvedLine {
  readonly line: readonly unknown[];
  readonly search: CertifySearch;
}

/** Holds what the pool certifies a game's levels through: the levels, the depths, the solver and the par a line earns. */
export interface CertifyApi {
  /** Every level, in the order played. */
  readonly levels: readonly CertifyLevel[];
  /** Every depth a field has, shallowest first. */
  readonly depths: readonly number[];
  /** Returns a line that clears a level, by its number, on a field of a depth, or null where the solver finds none. */
  readonly solve: (level: number, depth: number) => SolvedLine | null;
  /** Returns a level's par on a depth from the rounds of its certificate there. */
  readonly parFrom: (rounds: number) => number;
}

/** Names a game's workspace folder and the module its threads load `CERTIFY_API` from. */
export interface CertifyTarget {
  /** The game's workspace folder. */
  readonly root: string;
  /** The module that exports the game's {@link CertifyApi} as `CERTIFY_API`, which the script and each thread load through Vite. */
  readonly api: string;
}

/**
 * Says where a game keeps what the pool reads and writes, and what its
 * threads load, each a path from the game's workspace folder.
 */
export interface CertifyGame extends CertifyTarget {
  /** The folder the certificates are kept in, a file a set, `<set id>.json`. */
  readonly certificates: string;
  /** The file each level's par on each depth is kept in. */
  readonly par: string;
}

/** Says what a command line asks to certify, each as it was given, or every one where it isn't. */
export interface CertifyRequest {
  /** A set's id. */
  readonly set: string | undefined;
  /** A level's id or its number. */
  readonly level: string | undefined;
  /** The fields' depths. */
  readonly depths: readonly string[] | undefined;
}

/** Names a level to certify, by its number, on a depth. */
export interface CertifyJob {
  readonly level: number;
  readonly depth: number;
}

/** Describes a level certified on a depth: the line the solver found, or null for none. */
export interface Certified extends CertifyJob {
  readonly solved: SolvedLine | null;
}

/** Solves jobs, handing each to `done` as it is certified, and resolves once every one is. */
export type Solver = (
  jobs: readonly CertifyJob[],
  done: (certified: Certified) => void,
) => Promise<void>;

/** Reads and writes a game's files, by their paths from its workspace folder. */
export interface CertifyFiles {
  /** Returns a file's text, or null for one that isn't there. */
  readonly read: (path: string) => Promise<string | null>;
  readonly write: (path: string, text: string) => Promise<void>;
}

/** Holds each level's line on each depth, as a set's file keeps them: by the level's id, then by the depth. */
export type Certificates = Readonly<
  Record<string, Readonly<Record<string, readonly unknown[]>>>
>;

/**
 * Reads what a game keeps before solving begins and writes its updated
 * files once certification finishes, returning the paths written.
 */
export interface CertifyArtifacts<Kept = unknown> {
  /**
   * Reads what every set keeps before waiting in the queue, so a corrupt or
   * invalid file fails before anything is solved.
   */
  readonly read: (api: CertifyApi, files: CertifyFiles) => Promise<Kept>;
  /**
   * Writes the files updated by `certified`, keeping untouched entries from
   * `kept`, and returns the paths written from the game's workspace folder.
   */
  readonly write: (
    api: CertifyApi,
    certified: readonly Certified[],
    kept: Kept,
    files: CertifyFiles,
  ) => Promise<readonly string[]>;
}

/**
 * Describes how a game reads and formats each set's certification files for
 * `perSetArtifacts()`.
 */
export interface SetArtifactsConfig<Kept> {
  /** Value used for a set with no prior state in the map handed to `write()`. */
  readonly empty: Kept;
  /** Reads what one set keeps before solving begins, throwing on invalid files. */
  readonly readSet: (set: string, files: CertifyFiles) => Promise<Kept>;
  /**
   * Formats the `[path, text]` files to write for a set whose levels were
   * touched, given its levels, the run's certified results and its prior
   * kept state.
   */
  readonly formatSet: (
    api: CertifyApi,
    set: string,
    levels: readonly CertifyLevel[],
    certified: readonly Certified[],
    was: Kept,
  ) => readonly (readonly [path: string, text: string])[];
}

/**
 * Says where the pool prints, what it loads, how it solves, what files it
 * reads and writes, how it reads and writes its artifacts, how it waits its
 * turn and the clock it says how long by, each its own unless a caller
 * hands it another.
 */
export interface CertifyIo<
  Kept = ReadonlyMap<string, Certificates>,
> extends ScriptIo<CertifyApi> {
  readonly solve?: Solver;
  readonly files?: CertifyFiles;
  /** Reads and writes the game's certification files; defaults to certificates and par. */
  readonly artifacts?: CertifyArtifacts<Kept>;
  /**
   * Waits for the run's turn in the queue of the runs that take the whole
   * machine, from the game's folder, telling `onWait` how many runs are
   * ahead, and returns the function that leaves it.
   */
  readonly queue?: (
    root: string,
    onWait: (ahead: number) => void,
  ) => Promise<() => void>;
  /** Reads a clock in milliseconds. */
  readonly now?: () => number;
}

/** Says where a pool's threads run from and how many there are at most. */
export interface Pool {
  /** The script each thread runs. */
  readonly script: URL;
  readonly threads: number;
  /** What each thread is started with. */
  readonly workerData: unknown;
}
