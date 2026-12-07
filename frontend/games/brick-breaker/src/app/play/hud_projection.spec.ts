import { type WritableSignal, signal } from "@angular/core";
import { catchCapsule } from "../../rules/bricks/capsules";
import { createField, launch } from "../../rules/field/field";
import { parseLevel } from "../../rules/levels/levels";
import { type Run, createRun, startLevel } from "../../rules/run/run";
import type { StarId } from "../../rules/run/stars";
import type { Speed } from "../../rules/speed";
import { SPEC_LEVELS } from "../../testing/play";
import { DEFAULT_SETTINGS, type Settings } from "../settings/settings.service";
import { HudProjection, levelEntry } from "./hud_projection";

interface HudHarness {
  readonly run: WritableSignal<Run>;
  readonly settings: WritableSignal<Settings>;
  readonly bestBySpeed: WritableSignal<Readonly<Record<Speed, number>>>;
  readonly starsByLevel: WritableSignal<
    Readonly<Record<string, readonly StarId[]>>
  >;
  readonly hud: HudProjection;
}

/** Creates a reactive `HudProjection` with argument-keyed best scores and stars. */
function makeHud(options?: {
  readonly speed?: Speed;
  readonly level?: number;
  readonly customPercent?: number;
}): HudHarness {
  const speed = options?.speed ?? "normal";
  const level = options?.level ?? 1;
  const run = signal(
    createRun({
      id: 1,
      seed: 1,
      speed,
      lastLevel: SPEC_LEVELS.length,
      level,
    }),
  );
  const settings = signal<Settings>({
    ...DEFAULT_SETTINGS,
    customPercent: options?.customPercent ?? DEFAULT_SETTINGS.customPercent,
  });
  const bestBySpeed = signal<Readonly<Record<Speed, number>>>({
    relaxed: 1_100,
    normal: 2_500,
    fast: 3_800,
    custom: 4_200,
  });
  const starsByLevel = signal<Readonly<Record<string, readonly StarId[]>>>({
    [SPEC_LEVELS[0]!.data.id]: ["clear"],
    [SPEC_LEVELS[1]!.data.id]: ["clear", "clean"],
  });
  const hud = new HudProjection({
    run,
    levels: SPEC_LEVELS,
    settings,
    bestForSpeed: (forSpeed) => bestBySpeed()[forSpeed],
    starsHeldBy: (levelId) => starsByLevel()[levelId] ?? [],
  });
  return { run, settings, bestBySpeed, starsByLevel, hud };
}

describe("levelEntry", () => {
  it("returns the 1-based catalog entry and throws when outside the catalog", () => {
    expect(levelEntry(SPEC_LEVELS, 1)).toBe(SPEC_LEVELS[0]);
    expect(() => levelEntry(SPEC_LEVELS, 99)).toThrow("No level 99.");
  });
});

describe("HudProjection", () => {
  it("projects run metadata, speed-keyed best, level-keyed stars, and custom speed", () => {
    const { hud } = makeHud({ speed: "custom", level: 1, customPercent: 125 });

    expect({
      level: hud.level().number,
      next: hud.levelAfter()?.number,
      mark: hud.mark(),
      kindsHere: hud.kindsHere(),
      capsules: hud.capsulesHere(),
      customPercent: hud.customPercent(),
      score: hud.score(),
      lives: hud.lives(),
      livesWaiting: hud.livesWaiting(),
      nextLifeAt: hud.nextLifeAt(),
      best: hud.best(),
      starsHeld: hud.starsHeld(),
      outcome: hud.outcome(),
      ended: hud.ended(),
      inProgress: hud.inProgress(),
    }).toEqual({
      level: 1,
      next: 2,
      mark: SPEC_LEVELS[0]!.data.mark,
      kindsHere: [{ id: "blast", isNew: true }],
      capsules: [],
      customPercent: 125,
      score: 0,
      lives: 3,
      livesWaiting: 2,
      nextLifeAt: 20_000,
      best: 4_200,
      starsHeld: ["clear"],
      outcome: "ready",
      ended: false,
      inProgress: false,
    });
  });

  it("recomputes customPercent when settings change", () => {
    const { settings, hud } = makeHud({
      speed: "custom",
      level: 1,
      customPercent: 125,
    });

    settings.update((current) => ({ ...current, customPercent: 140 }));

    expect(hud.customPercent()).toBe(140);
  });

  it("recomputes level, speed, best score, and stars as run and record signals change", () => {
    const { run, bestBySpeed, starsByLevel, hud } = makeHud({
      speed: "custom",
      level: 1,
      customPercent: 125,
    });

    run.set(
      startLevel(
        createRun({
          id: 2,
          seed: 2,
          speed: "normal",
          lastLevel: SPEC_LEVELS.length,
          level: 2,
        }),
      ),
    );
    bestBySpeed.update((current) => ({ ...current, normal: 9_000 }));
    starsByLevel.update((current) => ({
      ...current,
      [SPEC_LEVELS[1]!.data.id]: ["clear", "clean", "streak"],
    }));

    expect({
      level: hud.level().number,
      customPercent: hud.customPercent(),
      best: hud.best(),
      starsHeld: hud.starsHeld(),
      inProgress: hud.inProgress(),
    }).toEqual({
      level: 2,
      customPercent: null,
      best: 9_000,
      starsHeld: ["clear", "clean", "streak"],
      inProgress: true,
    });
  });

  it("handles boundary states at the last level, zero lives, and ended runs", () => {
    const { run, hud } = makeHud({ level: SPEC_LEVELS.length });

    run.update((current) => ({
      ...current,
      lives: 0,
      outcome: "over",
    }));

    expect({
      levelAfter: hud.levelAfter(),
      livesWaiting: hud.livesWaiting(),
      ended: hud.ended(),
      inProgress: hud.inProgress(),
    }).toEqual({
      levelAfter: null,
      livesWaiting: 0,
      ended: true,
      inProgress: false,
    });
  });

  it("copies field state on syncField and keeps effects reference stable when unchanged", () => {
    const { hud } = makeHud();
    const field = createField(parseLevel(SPEC_LEVELS[0]!), {
      speed: "normal",
      seed: 1,
    });
    launch(field);
    field.streak = 5;
    field.bestStreak = 7;
    catchCapsule(field, "wide", 0, 0);

    hud.syncField(field);
    const firstEffects = hud.effectsInPlay();
    hud.syncField(field);

    expect({
      serving: hud.serving(),
      streak: hud.streak(),
      bestStreak: hud.bestStreak(),
      multiplier: hud.multiplier(),
      effectsCount: firstEffects.length,
      sameReference: hud.effectsInPlay() === firstEffects,
    }).toEqual({
      serving: false,
      streak: 5,
      bestStreak: 7,
      multiplier: 2,
      effectsCount: 1,
      sameReference: true,
    });
  });

  it("updates direct setter signals for serving, aiming, bestStreak, and fieldHeight", () => {
    const { hud } = makeHud();

    hud.setServing(false);
    hud.setAiming(true);
    hud.setBestStreak(11);
    hud.setFieldHeight(420);

    expect({
      serving: hud.serving(),
      aiming: hud.aiming(),
      bestStreak: hud.bestStreak(),
      fieldHeight: hud.fieldHeight(),
    }).toEqual({
      serving: false,
      aiming: true,
      bestStreak: 11,
      fieldHeight: 420,
    });
  });
});
