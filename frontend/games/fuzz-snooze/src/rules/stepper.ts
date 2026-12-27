import { createStepper } from "@fz/core/clock";

/** How long a step of the field is, in seconds, by which a speed moves a thing each step. */
export const STEP_S = 1 / 60;

/** The most steps one frame takes, however long it was, so a stall slows the game rather than leaping it on. */
const MAX_STEPS_PER_FRAME = 5;

/** The field's steps, {@link STEP_S} long, at most {@link MAX_STEPS_PER_FRAME} a frame. */
const FIELD_STEPS = createStepper(STEP_S * 1000, MAX_STEPS_PER_FRAME);

/** How long a step of the field is, in milliseconds. */
export const STEP_MS = FIELD_STEPS.stepMs;

/** The most of a frame's time the field plays, in milliseconds. */
export const MOST_FRAME_MS = MAX_STEPS_PER_FRAME * STEP_MS;

/** Returns how many of the field's steps a time in milliseconds spans, to the nearest. */
export const stepsIn = FIELD_STEPS.stepsIn;

/** Returns a clock of the field's steps, with no time under way. */
export const createFieldClock = FIELD_STEPS.createClock;
