#!/usr/bin/env node
/**
 * Draws the Front door's tile as the house card shows it, its bell shaking
 * fast every few seconds as if it rang, for the owner's mock of option D: a
 * ring of its own color round the tile and the bell ringing.
 *
 *   node docs/archive/house-of-loom-tune-up/mocks/door-d-bell.mjs > door-d-bell.svg
 *
 * The door is the house card's own drawing, copied from the game in light
 * felt; the bell, its hook and its clapper turn about the hook's top, each
 * swing smaller than the last, and the clapper a beat behind.
 */

/** How long one ring and the rest after it last, in seconds. */
const CYCLE_S = 4.5;

/** How long the bell shakes, in seconds. */
const RING_S = 0.75;

/** Each swing of the bell, in degrees, from rest to rest. */
const SWINGS = [0, 18, -16, 14, -12, 9, -7, 4, -2, 0];

/** The point the bell turns about, the top of its hook, in the door's units. */
const PIVOT = "150 -112";

/**
 * Returns an animation that turns its shape about the hook through swings,
 * then rests for the rest of the cycle.
 *
 * @param {readonly number[]} swings
 * @returns {string}
 */
function turning(swings) {
  const last = swings.length - 1;
  const times = swings.map((_, i) => ((i / last) * RING_S) / CYCLE_S);
  const values = swings.map((angle) => `${angle} ${PIVOT}`);
  return `<animateTransform attributeName="transform" type="rotate" dur="${CYCLE_S}s" begin="0.6s" repeatCount="indefinite" values="${[...values, `0 ${PIVOT}`].join(";")}" keyTimes="${[...times.map((t) => t.toFixed(4)), "1"].join(";")}"/>`;
}

const door = `<rect x="-200" y="-200" width="400" height="400" fill="#f3f4f5"/><rect x="-200" y="120" width="400" height="80" fill="#f9fafb"/><rect x="-92" y="-150" width="184" height="276" rx="14" fill="#11706a"/><path d="M-80 120V-70A80 80 0 0 1 80 -70V120Z" fill="#0f8f86" stroke="#11706a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="-74" r="34" fill="#cee8e7"/><path d="M-34 -74 A34 34 0 1 0 34 -74 A34 34 0 1 0 -34 -74 Z" fill="none" stroke="#11706a" stroke-width="5"/><path d="M0 -108V-40M-34 -74H34" fill="none" stroke="#11706a" stroke-width="4" stroke-linecap="round"/><circle cx="52" cy="26" r="10" fill="#cf9300"/><path d="M42 26 A10 10 0 1 0 62 26 A10 10 0 1 0 42 26 Z" fill="none" stroke="#9f7307" stroke-width="3"/><rect x="-96" y="130" width="192" height="44" rx="10" fill="#e0483f"/><path d="M-86 130 H86 A10 10 0 0 1 96 140 V164 A10 10 0 0 1 86 174 H-86 A10 10 0 0 1 -96 164 V140 A10 10 0 0 1 -86 130 Z" fill="none" stroke="#ac3c36" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>`;

const clapper = `<g>${turning(SWINGS.map((angle) => -angle * 0.6))}<circle cx="150" cy="-46" r="7" fill="#9f7307"/></g>`;

const bell = `<g>${turning(SWINGS)}<path d="M132 -112q0 -22 18 -22" fill="none" stroke="#9f7307" stroke-width="5" stroke-linecap="round"/>${clapper}<path d="M126 -66q0 -44 24 -44q24 0 24 44l8 14h-64Z" fill="#cf9300" stroke="#9f7307" stroke-width="3" stroke-linejoin="round"/></g>`;

if (import.meta.main) {
  process.stdout.write(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><g transform="translate(200 200)">${door}${bell}</g></svg>`,
  );
}
