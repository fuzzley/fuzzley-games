import type { RunCommand } from "@fz/core/run";
import type { Command } from "../../rules/play/commands";

/** Describes what the player asks on the board: a command of the game in play, or one of the run's, to pause or go on. */
export type BoardCommand = Command | RunCommand;
