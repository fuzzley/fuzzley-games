/**
 * The real `setTimeout`, taken as the harness loads, before a spec can fake
 * it, so the harness's own waits go on under a spec's fake timers.
 */
export const realSetTimeout = globalThis.setTimeout;

/** The real `clearTimeout`, taken with {@link realSetTimeout}. */
export const realClearTimeout = globalThis.clearTimeout;
