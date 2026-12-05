// How long a spec waits for a chunk the page fetches.

/**
 * How long a spec waits with `vi.waitFor()` for a chunk the page fetches
 * as it is first wanted, such as the house's drawings: a busy runner can
 * take over the 1 s it gives by default, and it reads none of Testing
 * Library's settings.
 */
export const CHUNK_WAIT = { timeout: 3000 } as const;
