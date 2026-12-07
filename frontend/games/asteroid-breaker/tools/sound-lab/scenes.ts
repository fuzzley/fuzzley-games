// Sound lab scenes: sequences of gameplay moments heard through the view's
// `FieldSounds`, beside the same moments as the game played them before.

import type { LabScene } from "@fz/dev/sound-lab-page";
import { endEffect } from "../../src/rules/rocks/pickups";
import { stepsIn } from "../../src/rules/stepper";
import {
  COMET_WARNING_MS,
  HIT_GUARD_MS,
  NEW_SHIP_GUARD_MS,
  SHIELD_GUARD_MS,
  SHOT_EVERY_MS,
} from "../../src/rules/tuning";
import { type SoundName, THRUST } from "../../src/view/effects/audio/sounds";
import { type BeforeName, beforeChainDetune as chainDetune } from "./before";
import {
  LAST_SPARK,
  PILOT,
  RUBBLE,
  SHIP,
  SHOT_EVERY_S,
  SPARKS_FALL,
  TEN_BREAKS,
  TEN_RISES,
  TEN_SPARKS,
  broken,
  burst,
  caught,
  fell,
  gathered,
  heard,
  rock,
  shipOn,
  shots,
  stepAt,
  stepped,
  unitsAcross,
  withShip,
} from "./moments";

/** The scripted gameplay scenes shown in the sound lab, each beside its pre-uplift cues. */
export const SCENES: readonly LabScene<SoundName, BeforeName>[] = [
  {
    name: "Hold fire",
    what: `The gun held for two seconds, a pull every ${String(SHOT_EVERY_MS)} ms, then let go: the sound the game plays most, and, after, the tail that ends a burst.`,
    cues: heard(burst(0, 2)),
    before: shots(0, 2),
  },
  {
    name: "Breaks as static climbs",
    what: "Ten small rocks broken one after another under fire. Before, each rose a semitone on the last in a chain, up to a fifth; after, each breaks at its own pitch, and a bell under it rings the ladder's note for static's multiplier as static climbs from ×1 to ×4, its chime for each step it rises ringing a little before the first break scored there.",
    cues: heard([
      ...burst(0, 1.3),
      ...TEN_BREAKS.map(({ at, times, x }) =>
        broken(at, "stone", "small", times, x),
      ),
      ...TEN_RISES.map(({ at, step }) => stepped(at, step)),
    ]),
    before: [
      ...shots(0, 1.3),
      ...TEN_BREAKS.map(({ at, chain, x }) => ({
        at,
        sound: "small" as const,
        detune: chainDetune(chain),
        x,
      })),
    ],
  },
  {
    name: "A large rock to rubble",
    what: "A large rock broken under fire, its pieces broken in turn, down to the small ones, at ×1. Before, as one chain, each rose a semitone on the last.",
    cues: heard([
      ...burst(0, 1.4),
      ...RUBBLE.map(({ size, at, x }) => broken(at, "stone", size, 1, x)),
    ]),
    before: [
      ...shots(0, 1.4, -0.1),
      ...RUBBLE.map(({ size, at, chain, x }) => ({
        at,
        sound: size,
        detune: chainDetune(chain),
        x,
      })),
    ],
  },
  {
    name: "A blast in a crowd",
    what: "A volatile rock goes off, taking four rocks with it in its frame, then the pieces it threw are shot down: the mix at its busiest. After, the blast ducks the busy sounds of its frame, and the four breaks play as the largest two and their patter.",
    cues: heard([
      ...burst(0, 0.3),
      {
        at: 0.4,
        act: (field) => {
          field.events.addRock("blast", rock("volatile", "large", 0), 6);
        },
      },
      broken(0.4, "ice", "large", 1, -0.5),
      broken(0.4, "iron", "medium", 1, 0.4),
      broken(0.4, "stone", "small", 1, -0.2),
      broken(0.4, "stone", "small", 1, 0.2),
      ...burst(0.9, 1.6),
      broken(1.05, "stone", "small", 1, 0.7),
      broken(1.33, "iron", "small", 1, -0.6),
      broken(1.6, "stone", "small", 1, 0.1),
    ]),
    before: [
      ...shots(0, 0.3),
      { at: 0.4, sound: "blast", x: 0 },
      { at: 0.4, sound: "large", detune: chainDetune(1), x: -0.5 },
      { at: 0.4, sound: "medium", detune: chainDetune(2), x: 0.4 },
      { at: 0.4, sound: "small", detune: chainDetune(4), x: -0.2 },
      ...shots(0.9, 1.6, 0.2),
      { at: 1.05, sound: "small", detune: chainDetune(5), x: 0.7 },
      { at: 1.33, sound: "small", detune: chainDetune(6), x: -0.6 },
      { at: 1.6, sound: "small", detune: chainDetune(7), x: 0.1 },
    ],
  },
  {
    name: "Thrust and fire",
    what: "The thrust held for two and a half seconds while the gun fires and a rock breaks: the hum under everything else, a tick as the thrust is pressed and another as it is let go.",
    cues: heard(
      [
        withShip(0, (ship) => {
          ship.held.thrust = 1;
        }),
        ...burst(0.3, 2.2),
        broken(1.2, "stone", "medium", 1, 0.5),
        withShip(2.5, (ship) => {
          ship.held.thrust = 0;
        }),
      ],
      [{ at: 0, sound: THRUST, holdFor: 2.5 }],
    ),
    before: [
      { at: 0, sound: "thrust", holdFor: 2.5 },
      ...shots(0.3, 2.2),
      { at: 1.2, sound: "medium", detune: chainDetune(1), x: 0.5 },
    ],
  },
  {
    name: "A pickup",
    what: "A crystal broken lets a pickup go; the ship catches it, a Rapid, which fires twice as fast, 3 dB under the gun, until its time runs out. Before, every weapon fired the gun's shot.",
    cues: heard([
      broken(0, "crystal", "medium", 1, 0.3),
      {
        at: 0,
        act: (field) => {
          field.events.addPickup("dropped", unitsAcross(0.3), SHIP.y, "rapid");
        },
      },
      {
        at: 0.8,
        act: (field) => {
          field.events.addPickup("caught", SHIP.x, SHIP.y, "rapid");
          field.weapon = "rapid";
          field.effects.weapon.pickup = "rapid";
          field.effects.weapon.endsAt = stepAt(2.6);
        },
      },
      ...burst(1.1, 2.1, SHOT_EVERY_S / 2),
      {
        at: 2.6,
        act: (field) => {
          endEffect(field, "weapon");
        },
      },
    ]),
    before: [
      { at: 0, sound: "medium", detune: chainDetune(1), x: 0.3 },
      { at: 0.8, sound: "caught" },
      ...Array.from({ length: 15 }, (_, i) => ({
        at: 1.1 + (i * SHOT_EVERY_S) / 2,
        sound: "fired" as const,
      })),
    ],
  },
  {
    name: "A stray and the crew in tow",
    what: "A stray drifts in, and the ship catches it into the line in tow; a rock knocks it loose, the ship untouchable for a moment after, a time that ends with a tick, and the ship catches it again. The fuzzball says ooh as the stray drifts in, then keeps its patience, four seconds, through the catch and the knock, and says yay at the catch again. Before, a stray caught went home, and a hit cost a ship.",
    cues: heard([
      {
        at: 0,
        act: (field) => {
          field.events.addPilot(
            "strayed",
            unitsAcross(-1),
            SHIP.y,
            PILOT,
            field.crew,
          );
        },
      },
      {
        at: 1.5,
        act: (field) => {
          field.events.addPilot("joined", SHIP.x, SHIP.y, PILOT, field.crew);
        },
      },
      {
        at: 3,
        act: (field) => {
          field.events.addKnocked(SHIP.x, SHIP.y, PILOT, field.crew, 1, 0);
          shipOn(field).guardSteps = stepsIn(HIT_GUARD_MS) + 1;
        },
      },
      withShip(3 + HIT_GUARD_MS / 1000, (ship) => {
        ship.guardSteps = 0;
      }),
      {
        at: 5,
        act: (field) => {
          field.events.addPilot(
            "recaught",
            unitsAcross(0.4),
            SHIP.y,
            PILOT,
            field.crew,
          );
        },
      },
    ]),
    before: [
      { at: 1.5, sound: "home" },
      { at: 3, sound: "lost" },
    ],
  },
  {
    name: "A comet",
    what: "A comet's warning at the field's left edge, the comet's rush as it comes in, its warning over, then the comet smashing a rock as it crosses.",
    cues: heard([
      {
        at: 0,
        act: (field) => {
          field.events.add("warned", 0, SHIP.y);
          const comet = field.comets.slots[0];
          if (comet === undefined) return;
          comet.live = true;
          comet.x = 0;
          comet.y = SHIP.y;
          comet.warnSteps = stepsIn(COMET_WARNING_MS);
        },
      },
      {
        at: COMET_WARNING_MS / 1000,
        act: (field) => {
          const comet = field.comets.slots[0];
          if (comet !== undefined) comet.warnSteps = 0;
        },
      },
      broken(2, "stone", "medium", 0, -0.3),
    ]),
    before: [
      { at: 0, sound: "warned", x: -1 },
      { at: 2, sound: "medium", x: -0.3 },
    ],
  },
  {
    name: "A Shield and Slow",
    what: "A Shield caught, raised, then Slow caught, the field slowing; a rock spends the Shield, the ship untouchable for a second after, a time that ends with a tick; and Slow's time runs out, the field coming back. Before, each catch played one sound, and the Shield spent played iron's ring.",
    cues: heard([
      caught(0, "shield"),
      caught(1.2, "slow", 4.5),
      {
        at: 2.5,
        act: (field) => {
          field.events.add("shielded", SHIP.x, SHIP.y);
          endEffect(field, "guard");
          shipOn(field).guardSteps = stepsIn(SHIELD_GUARD_MS) + 1;
        },
      },
      withShip(2.5 + SHIELD_GUARD_MS / 1000, (ship) => {
        ship.guardSteps = 0;
      }),
      {
        at: 4.5,
        act: (field) => {
          endEffect(field, "pace");
        },
      },
    ]),
    before: [
      { at: 0, sound: "caught" },
      { at: 1.2, sound: "caught" },
      { at: 2.5, sound: "rung" },
    ],
  },
  {
    name: "A wave's first move",
    what: "The ship waits for the player's first move, which starts the wave with a lift; the ship is untouchable for two seconds after, a time that ends with a tick.",
    cues: heard([
      withShip(0, (ship) => {
        ship.waiting = true;
      }),
      withShip(0.5, (ship) => {
        ship.waiting = false;
        ship.guardSteps = stepsIn(NEW_SHIP_GUARD_MS);
      }),
      withShip(0.5 + NEW_SHIP_GUARD_MS / 1000, (ship) => {
        ship.guardSteps = 0;
      }),
    ]),
  },
  {
    name: "A dash",
    what: "A dash, the first, which the fuzzball whees at, as it does at one dash in three, then the tick as it has charged again, two and a half seconds on.",
    cues: heard([
      {
        at: 0,
        act: (field) => {
          field.events.addDash(SHIP.x, SHIP.y, 0);
          if (field.ship) field.ship.rechargeSteps = 1;
        },
      },
      {
        at: 2.5,
        act: (field) => {
          if (field.ship) field.ship.rechargeSteps = 0;
        },
      },
    ]),
    before: [{ at: 0, sound: "dashed" }],
  },
  {
    name: "Sparks gathered",
    what: "A boulder and a medium rock broken under fire, then the ten sparks they shed gathered one after another, each a note up the ladder, an octave under the bell's, the tenth bringing static to ×2, its chime with it; then static's hold run out with no spark, its fall, and another medium rock broken, its two sparks gathered from the ladder's foot again. Before, there were no sparks: the shots and the breaks alone.",
    cues: heard([
      ...burst(0, 0.45),
      broken(0.2, "boulder", "boulder", 1, 0.3),
      broken(0.45, "stone", "medium", 1, -0.2),
      ...TEN_SPARKS.map(gathered),
      stepped(LAST_SPARK, 1),
      fell(SPARKS_FALL, 0),
      ...burst(SPARKS_FALL + 0.2, SPARKS_FALL + 0.4),
      broken(SPARKS_FALL + 0.4, "stone", "medium", 1, 0.4),
      gathered(SPARKS_FALL + 0.7),
      gathered(SPARKS_FALL + 0.8),
    ]),
    before: [
      ...shots(0, 0.45),
      { at: 0.2, sound: "large", detune: chainDetune(1), x: 0.3 },
      { at: 0.45, sound: "medium", detune: chainDetune(2), x: -0.2 },
      ...shots(SPARKS_FALL + 0.2, SPARKS_FALL + 0.4),
      {
        at: SPARKS_FALL + 0.4,
        sound: "medium",
        detune: chainDetune(1),
        x: 0.4,
      },
    ],
  },
  {
    name: "A near miss, then a zap",
    what: "A rock passes close to the ship: the near miss, and the fuzzball's eep. Then, its patience run, a dash at full static: the zap in place of the dash, its arcs to three small rocks heard as one, each rock breaking at ×4 with the bell at ×4's note, static falling to its second step, and the whee, the scene's first dash. Before, neither was in the game.",
    cues: heard([
      {
        at: 0,
        act: (field) => {
          field.events.addGraze(SHIP.x, SHIP.y, 1, 0);
        },
      },
      {
        at: 4.5,
        act: (field) => {
          field.events.addDash(SHIP.x, SHIP.y, 0);
          field.events.addZap(SHIP.x, SHIP.y, 0);
          for (const x of [-0.5, 0.2, 0.6]) {
            field.events.addArc(rock("stone", "small", x), 3, 4);
            field.events.addBreak(rock("stone", "small", x), 4, 0, 0);
          }
          field.events.addStep(SHIP.x, SHIP.y, 2, true);
        },
      },
    ]),
  },
  {
    name: "A wave cleared, then the run's end",
    what: "A wave cleared, the fuzzball cheering, then a hit with no one in tow, which ends the run, and its aww. Before, the end was a ship lost.",
    cues: heard([
      {
        at: 0,
        act: (field) => {
          field.events.add("cleared", SHIP.x, SHIP.y);
        },
      },
      {
        at: 4.5,
        act: (field) => {
          field.events.addPilot("lost", SHIP.x, SHIP.y, PILOT, field.crew);
        },
      },
    ]),
    before: [
      { at: 0, sound: "cleared" },
      { at: 4.5, sound: "lost" },
    ],
  },
];
