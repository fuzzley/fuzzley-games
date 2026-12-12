import { gainOf, takeMarkers } from "@fz/core/sound_mix";
import { LayerPlayer, SpritePlayer } from "@fz/phaser/sound";
import { cacheSounds } from "@fz/phaser/testing";
import type { RockKindId, RockSize } from "../rules/catalog/rocks";
import type { FieldEventKind, LoggedRock } from "../rules/field/events";
import { type Field, steerField } from "../rules/field/field";
import { hitRock, setOffBlasts } from "../rules/rocks/rocks";
import { STILL } from "../rules/ship/ship";
import { stepsIn } from "../rules/stepper";
import { DASH_RECHARGE_MS, SHOT_EVERY_MS } from "../rules/tuning";
import {
  type FakeShell,
  humsIn,
  isShown,
  shown,
  slotOf,
  startBoard,
  stepping,
  withShip,
} from "../testing/belt_board";
import {
  placeComet,
  placeRock,
  placeSpark,
  shipOf,
} from "../testing/field_picture";
import { eyesFrame } from "../view/art/ship/pilot_art";
import { rimFlashAlpha } from "../view/art/ship/pod_shape";
import { BED_NAMES, type BedName } from "../view/effects/audio/beds";
import {
  SOUNDS,
  SOUND_NAMES,
  type SoundName,
} from "../view/effects/audio/sounds";
import { PATIENCE_MS } from "../view/effects/audio/voice";
import { SOUNDS_KEY } from "./belt_audio";
import type { BeltScene } from "./belt_scene";
import spritemap from "./sounds/sprite.json";

/** Logs an event of a kind on a field, at its middle, as the rules would. */
type EventLogger = (field: Field) => void;

/**
 * Logs each event the field logs, as the rules would, with the sounds the
 * scene plays for it, none for one the plan gives none.
 */
const EVERY_EVENT: Readonly<
  Record<FieldEventKind, readonly [EventLogger, readonly SoundName[]]>
> = {
  fired: [
    (field) => {
      field.events.addFired(30, 20, "gun");
    },
    ["shot-gun"],
  ],
  dashed: [
    (field) => {
      field.events.addDash(30, 20, 0);
    },
    ["dash", "voice-whee"],
  ],
  shielded: [
    (field) => {
      field.events.add("shielded", 30, 20);
    },
    ["shield-break"],
  ],
  warned: [
    (field) => {
      field.events.add("warned", 0, 20);
    },
    ["comet-warning"],
  ],
  cleared: [
    (field) => {
      field.events.add("cleared", 30, 20);
    },
    ["wave-clear", "voice-cheer"],
  ],
  hit: [
    (field) => {
      field.events.addRock("hit", loggedRock("boulder", "boulder"));
    },
    ["hit-boulder"],
  ],
  rung: [
    (field) => {
      field.events.addRock("rung", loggedRock("iron", "large"));
    },
    ["hit-iron"],
  ],
  broken: [
    (field) => {
      field.events.addBreak(loggedRock("ice", "medium"), 1, 0, 0);
    },
    ["break-ice-medium", "chain-ping"],
  ],
  blast: [
    (field) => {
      field.events.addRock("blast", loggedRock("volatile", "large"), 6);
    },
    ["blast-volatile"],
  ],
  shed: [
    (field) => {
      field.events.addRock("shed", loggedRock("iron", "medium"));
    },
    ["break-iron-medium"],
  ],
  vented: [
    (field) => {
      field.events.addRock("vented", loggedRock("stormheart", "boulder"), 6);
    },
    ["blast-volatile-small"],
  ],
  dropped: [
    (field) => {
      field.events.addPickup("dropped", 30, 20, "spread");
    },
    ["pickup-drop"],
  ],
  caught: [
    (field) => {
      field.events.addPickup("caught", 30, 20, "magnet");
    },
    ["pickup-magnet"],
  ],
  faded: [
    (field) => {
      field.events.addPickup("faded", 30, 20, "slow");
    },
    ["pickup-fade"],
  ],
  lost: [
    (field) => {
      field.events.addPilot("lost", 30, 20, 0, field.crew);
    },
    ["pod-lost", "voice-aww"],
  ],
  knocked: [
    (field) => {
      field.events.addKnocked(30, 20, 1, field.crew, 1, 0);
    },
    ["pod-hit", "crew-loose", "voice-ouch"],
  ],
  recaught: [
    (field) => {
      field.events.addPilot("recaught", 30, 20, 1, field.crew);
    },
    ["crew-caught", "voice-yay", "tow-twang"],
  ],
  floated: [
    (field) => {
      field.events.addPilot("floated", 30, 20, 1, field.crew);
    },
    ["crew-home", "voice-aww"],
  ],
  strayed: [
    (field) => {
      field.events.addPilot("strayed", 0, 20, 4, field.crew);
    },
    ["stray-appear", "voice-ooh"],
  ],
  joined: [
    (field) => {
      field.events.addPilot("joined", 30, 20, 4, field.crew);
    },
    ["stray-catch", "voice-yay", "tow-twang"],
  ],
  home: [
    (field) => {
      field.events.addPilot("home", 30, 20, 4, field.crew);
    },
    ["stray-catch", "voice-yay"],
  ],
  // Points scored are seen, never heard: the break or the stray that
  // scored them is.
  scored: [
    (field) => {
      field.events.addScore(30, 20, 90, 2);
    },
    [],
  ],
  sparked: [
    (field) => {
      field.events.addSpark(30, 20, 0, 10, 1);
    },
    ["spark"],
  ],
  stepped: [
    (field) => {
      field.events.addStep(30, 20, 1, false);
    },
    ["chain-x2"],
  ],
  grazed: [
    (field) => {
      field.events.addGraze(30, 20, 1, 0);
    },
    ["voice-eep", "near-miss"],
  ],
  zapped: [
    (field) => {
      field.events.addZap(30, 20, 0);
    },
    ["zap-dash"],
  ],
  arced: [
    (field) => {
      field.events.addArc(loggedRock("stone", "small"), 3, 4);
    },
    ["zap-arc"],
  ],
  burred: [
    (field) => {
      field.events.addBurr("burred", 0, 20);
    },
    [],
  ],
  clung: [
    (field) => {
      field.events.addClung(30, 20, 1);
    },
    ["burr-cling"],
  ],
  popped: [
    (field) => {
      field.events.addBurr("popped", 30, 20);
    },
    ["burr-pop"],
  ],
  shaken: [
    (field) => {
      field.events.addShaken(30, 20, 0, 2);
    },
    ["burr-shed"],
  ],
};

/** Returns a rock of a kind and size at the middle of the board's field, as its events record it. */
function loggedRock(kind: RockKindId, size: RockSize): LoggedRock {
  return { x: 30, y: 20, kind, size, slot: 0 };
}

describe("the sounds", () => {
  /**
   * Returns each sound the scenes play from now on, with how far it rose,
   * as they play it. The sprite can't load headless, so playing leaves
   * nothing else to look at.
   */
  function soundsPlayed(): [string, number][] {
    const played: [string, number][] = [];
    vi.spyOn(SpritePlayer.prototype, "play").mockImplementation(
      (name: string, config) => {
        played.push([name, config?.detune ?? 0]);
      },
    );
    return played;
  }

  /**
   * Returns each sound the scenes play from now on, with how far it rose,
   * where across the field and at what volume, as they play it.
   */
  function playsHeard(): {
    name: string;
    detune: number;
    across: number | undefined;
    volume: number;
  }[] {
    const played: ReturnType<typeof playsHeard> = [];
    vi.spyOn(SpritePlayer.prototype, "play").mockImplementation(
      (name: string, config, across) => {
        played.push({
          name,
          detune: config?.detune ?? 0,
          across,
          volume: config?.volume ?? 1,
        });
      },
    );
    return played;
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("are every take of the view's sounds, and no other", () => {
    expect(Object.keys(spritemap.spritemap).sort()).toEqual(
      SOUND_NAMES.flatMap((name) =>
        takeMarkers(name, SOUNDS[name].takes),
      ).sort(),
    );
  });

  it("loop the hums of the thrust and the lodestones alone", () => {
    expect(
      Object.entries(spritemap.spritemap)
        .filter(([, sound]) => sound.loop)
        .map(([name]) => name),
    ).toEqual(["lodestone-hum", "thrust"]);
  });

  it("can be heard while the player wants them", async () => {
    const { scene } = await startBoard();

    expect(scene.sound.mute).toBe(false);
  });

  it("are muted while the player wants none", async () => {
    const { shell, run, scene } = await startBoard();

    shell.switches = { ...shell.switches, sound: false };
    run.advance(16);

    expect(scene.sound.mute).toBe(true);
  });

  it.each([
    ["effects", ["voice-ooh"]],
    ["voice", ["stray-appear"]],
  ] as const)(
    "play none of the sounds the %s switch holds while it is off",
    async (part, sounds) => {
      const { shell, run } = await startBoard(withShip);
      const played = soundsPlayed();
      shell.switches = { ...shell.switches, [part]: false };

      shell.field.events.addPilot("strayed", 0, 20, 4, shell.field.crew);
      run.advance(16);

      expect(played.map(([name]) => name)).toEqual(sounds);
    },
  );

  it.each([true, false])(
    "sum the two ears into one or not as the player asks, mono %s",
    async (mono) => {
      const { shell, run } = await startBoard((fake) => {
        fake.switches = { ...fake.switches, mono: !mono };
      });
      const followMono = vi.spyOn(SpritePlayer.prototype, "followMono");

      shell.switches = { ...shell.switches, mono };
      run.advance(16);

      expect(followMono).toHaveBeenLastCalledWith(mono);
    },
  );

  it.each(Object.entries(EVERY_EVENT))(
    "play, for each %s the field logs, its sounds",
    async (_, [log, sounds]) => {
      const { shell, run } = await startBoard(withShip);
      const played = soundsPlayed();

      log(shell.field);
      run.advance(16);

      expect(played.map(([name]) => name)).toEqual(sounds);
    },
  );

  it("play a broken rock's by its kind and size, with a bell at the ladder's note for static's multiplier it scored at", async () => {
    const { shell, run } = await startBoard();
    const rock = placeRock(shell.field, "small", 30, 20);
    run.advance(16);
    const played = soundsPlayed();
    // Static's third step, ×4, whose bell rings the ladder's fifth above C7.
    shell.field.charge.level = 30;
    shell.field.charge.lastSparkAt = shell.field.steps;

    hitRock(shell.field, rock, 0, 0);
    run.advance(16);

    expect(played).toEqual([
      ["chain-ping", 3100],
      ["break-stone-small", 0],
    ]);
  });

  it("play each spark the pod gathers a note up the ladder from the last", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    const ship = shipOf(shell.field);
    run.advance(16);
    const played = soundsPlayed();

    placeSpark(shell.field, ship.x, ship.y);
    run.advance(16);
    placeSpark(shell.field, ship.x, ship.y);
    run.advance(16);

    expect(played.filter(([name]) => name === "spark")).toEqual([
      ["spark", -1200],
      ["spark", -1000],
    ]);
  });

  it("play two breaks of a frame as one, the bell at the higher multiplier", async () => {
    const { shell, run } = await startBoard();
    const first = placeRock(shell.field, "small", 30, 20);
    const second = placeRock(shell.field, "small", 10, 20);
    run.advance(16);
    const played = soundsPlayed();

    hitRock(shell.field, first, 0, 0);
    // Static's first step, ×2, risen to between the two.
    shell.field.charge.level = 10;
    hitRock(shell.field, second, 0, 0);
    run.advance(16);

    expect(played).toEqual([
      ["chain-ping", 1200],
      ["break-stone-small", 0],
    ]);
  });

  it("play each where it happened across the field, at its volume", async () => {
    const { shell, run } = await startBoard(withShip);
    const played = playsHeard();
    const { width } = shell.field.torus;

    shell.field.events.add("warned", 0, 20);
    shell.field.events.addFired(width * 0.75, 20, "rapid");
    run.advance(16);

    expect(played).toEqual([
      { name: "comet-warning", detune: 0, across: -1, volume: 1 },
      { name: "shot-rapid", detune: 0, across: 0.5, volume: gainOf(-3) },
    ]);
  });

  it("play more than three breaks of a frame as the two largest and the crowd's patter", async () => {
    const { shell, run } = await startBoard();
    const played = soundsPlayed();

    shell.field.events.addBreak(loggedRock("stone", "small"), 1, 0, 0);
    shell.field.events.addBreak(loggedRock("ice", "large"), 2, 0, 0);
    shell.field.events.addBreak(loggedRock("iron", "medium"), 3, 0, 0);
    shell.field.events.addBreak(loggedRock("ice", "small"), 4, 0, 0);
    run.advance(16);

    expect(played.map(([name]) => name)).toEqual([
      "break-ice-large",
      "break-iron-medium",
      "break-cluster",
      "chain-ping",
    ]);
  });

  it("end a burst of fire with its tail as fire is let go", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    steerField(shell.field, { ...STILL, fire: true });
    run.advance(SHOT_EVERY_MS * 3);
    const played = soundsPlayed();

    steerField(shell.field, STILL);
    run.advance(16);

    expect(played).toEqual([["shot-tail", 0]]);
  });

  it("tick as the dash has charged again", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    steerField(shell.field, { ...STILL, dash: true });
    run.advance(16);
    steerField(shell.field, STILL);
    const played = soundsPlayed();

    run.advance(DASH_RECHARGE_MS);

    expect(played).toEqual([["dash-ready", 0]]);
  });

  it("tick on the frame the pod's rim flashes as the dash comes charged", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    ship.rechargeSteps = 1;
    run.advance(16);
    const played = soundsPlayed();
    ship.rechargeSteps = 0;

    run.advance(16);

    const { flash } = scene.kit.ship;
    expect([played, isShown(flash), flash.images[0]?.alpha]).toEqual([
      [["dash-ready", 0]],
      true,
      rimFlashAlpha(0),
    ]);
  });

  it("play a near miss and the fuzzball's eep on the frame the pilot eeps at it", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const ship = shipOf(shell.field);
    const played = soundsPlayed();
    shell.field.events.addGraze(ship.x, ship.y, 1, 0);

    run.advance(16);

    expect([
      played.map(([name]) => name),
      scene.kit.ship.eyes.images[0]?.frame.name,
    ]).toEqual([["voice-eep", "near-miss"], eyesFrame("pod", "eep")]);
  });

  it("tick as the thrust is pressed, and again as it is let go", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    run.advance(16);
    const played = soundsPlayed();

    steerField(shell.field, { ...STILL, thrust: 1 });
    run.advance(16);
    steerField(shell.field, STILL);
    run.advance(16);

    expect(played).toEqual([
      ["thrust-start", 0],
      ["thrust-stop", 0],
    ]);
  });

  it("tick as the ship's guard after a hit runs out", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    shipOf(shell.field).guardSteps = stepsIn(1000);
    run.advance(16);
    const played = soundsPlayed();

    run.advance(1000);

    expect(played).toEqual([["guard-end", 0]]);
  });

  it("rush a comet in as its warning is over", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    placeComet(shell.field, 0, 10).warnSteps = stepsIn(100);
    run.advance(16);
    const played = soundsPlayed();

    run.advance(100);

    expect(played).toEqual([["comet-pass", 0]]);
  });

  it("have the fuzzball call once in four seconds at most, by the field's steps", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    run.advance(16);
    const played = soundsPlayed();
    const strayIn = (): void => {
      shell.field.events.addPilot("strayed", 0, 20, 4, shell.field.crew);
    };

    strayIn();
    run.advance(16);
    strayIn();
    run.advance(PATIENCE_MS - 100);
    strayIn();
    run.advance(100);
    strayIn();
    run.advance(16);

    expect(
      played
        .filter(([name]) => name.startsWith("voice-"))
        .map(([name]) => name),
    ).toEqual(["voice-ooh", "voice-ooh"]);
  });

  it("play an effect's end as its time runs out", async () => {
    const { shell, run } = await startBoard(withShip);
    stepping(shell);
    shell.field.effects.weapon.pickup = "lance";
    shell.field.effects.weapon.endsAt = shell.field.steps + stepsIn(100);
    run.advance(16);
    const played = soundsPlayed();

    run.advance(100);

    expect(played).toEqual([["effect-end", 0]]);
  });

  it("play a blast before the breaks it sets off in its frame, which it ducks", async () => {
    const { shell, run } = await startBoard();
    const volatile = placeRock(shell.field, "large", 30, 20, "volatile");
    placeRock(shell.field, "small", 32, 20);
    hitRock(shell.field, volatile, 0, 0);
    run.advance(16);
    const played = soundsPlayed();

    shell.field.steps = volatile.goesOffAt;
    setOffBlasts(shell.field);
    run.advance(16);

    expect(played.map(([name]) => name)).toEqual([
      "blast-volatile",
      "chain-ping",
      "break-stone-small",
    ]);
  });

  it("play a pull of fire by the weapon that fired it", async () => {
    const { shell, run } = await startBoard(withShip);
    const played = soundsPlayed();
    shell.field.weapon = "lance";
    steerField(shell.field, { ...STILL, fire: true });

    stepping(shell);
    run.advance(16);

    expect(played).toEqual([["shot-lance", 0]]);
  });

  it("hum while the ship thrusts", async () => {
    const { shell, run, scene } = await startBoard();
    cacheSounds(scene, SOUNDS_KEY);

    shell.thrusts = true;
    run.advance(16);

    expect(humsIn(scene)).toBe(1);
  });

  it("stop humming once the ship doesn't thrust", async () => {
    const { shell, run, scene } = await startBoard();
    cacheSounds(scene, SOUNDS_KEY);
    shell.thrusts = true;
    run.advance(16);

    shell.thrusts = false;
    run.advance(16);

    expect(humsIn(scene)).toBe(0);
  });

  it("hum while a lodestone is on the field", async () => {
    const { shell, run, scene } = await startBoard();
    cacheSounds(scene, SOUNDS_KEY);

    shell.lodestoneOn = true;
    run.advance(16);

    expect(scene.kit.sounds.holds("lodestone-hum")).toBe(true);
  });

  it("stop the thrust's and a lodestone's hums as the effects are turned off", async () => {
    const { shell, run, scene } = await startBoard();
    cacheSounds(scene, SOUNDS_KEY);
    shell.thrusts = true;
    shell.lodestoneOn = true;
    run.advance(16);

    shell.switches = { ...shell.switches, effects: false };
    run.advance(16);

    expect(humsIn(scene)).toBe(0);
  });

  it("leave the field playing where they can't be loaded", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "small", 30, 20);
    run.advance(16);

    hitRock(shell.field, rock, 0, 0);
    run.advance(16);

    expect(scene.kit.sounds.loaded).toBe(false);
    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe("the beds", () => {
  /** Has the sounds' sprite and the beds' files in the scene's cache, as if they had loaded. */
  function cacheBeds(scene: BeltScene): void {
    cacheSounds(scene, SOUNDS_KEY);
    for (const name of BED_NAMES) cacheSounds(scene, name);
  }

  /** Returns the beds and layers the scene plays, not yet faded out. */
  function bedsPlayingIn(scene: BeltScene): BedName[] {
    return BED_NAMES.filter((name) =>
      scene.sound.getAll(name).some((sound) => !sound.pendingRemove),
    );
  }

  /**
   * Returns each bed the scene holds or fetches ahead from now on, with the
   * frames the shell had been handed by then, and has the beds play
   * nothing. The headless game loads no audio, so the calls are what there
   * is to watch.
   */
  function bedsWanted(
    shell: () => FakeShell | undefined,
  ): ["held" | "fetched", BedName, number][] {
    const wanted: ["held" | "fetched", BedName, number][] = [];
    vi.spyOn(LayerPlayer.prototype, "hold").mockImplementation(
      (name: BedName, held: boolean) => {
        if (held) wanted.push(["held", name, shell()?.ticks.length ?? 0]);
      },
    );
    vi.spyOn(LayerPlayer.prototype, "fetch").mockImplementation(
      (name: BedName) => {
        wanted.push(["fetched", name, shell()?.ticks.length ?? 0]);
      },
    );
    return wanted;
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("want no bed before the first frame is drawn, and the place's from the frame after", async () => {
    vi.spyOn(SpritePlayer.prototype, "loaded", "get").mockReturnValue(true);
    let fake: FakeShell | undefined;
    const wanted = bedsWanted(() => fake);
    const { run } = await startBoard((shell) => {
      fake = shell;
    });

    run.advance(16);

    expect(wanted.filter(([how]) => how === "held")).toEqual([
      ["held", "bed-inner-belt", 2],
    ]);
  });

  it("want no bed until the sounds' sprite has loaded", async () => {
    const { shell, run, scene } = await startBoard();
    const wanted = bedsWanted(() => shell);
    run.advance(16);

    cacheSounds(scene, SOUNDS_KEY);
    run.advance(16);

    expect(wanted.filter(([how]) => how === "held")).toEqual([
      ["held", "bed-inner-belt", 3],
    ]);
  });

  it("fetch ahead the bed of the next wave's place and the layers over it", async () => {
    const { shell, run, scene } = await startBoard();
    cacheSounds(scene, SOUNDS_KEY);
    const wanted = bedsWanted(() => shell);

    shell.nextPlace = "storm";
    run.advance(16);

    expect(wanted.filter(([how]) => how === "fetched")).toEqual([
      ["fetched", "bed-storm", 2],
      ["fetched", "bed-pulse", 2],
      ["fetched", "bed-shimmer", 2],
    ]);
  });

  it.each(["sound", "bed"] as const)(
    "fetch no bed while the %s switch is off",
    async (part) => {
      const { shell, run, scene } = await startBoard();
      cacheSounds(scene, SOUNDS_KEY);
      const wanted = bedsWanted(() => shell);

      shell.switches = { ...shell.switches, [part]: false };
      run.advance(16);

      expect(wanted).toEqual([]);
    },
  );

  it("play the bed of the place the wave is played in", async () => {
    const { shell, run, scene } = await startBoard();
    cacheBeds(scene);

    shell.place = "storm";
    run.advance(16);

    expect(bedsPlayingIn(scene)).toEqual(["bed-storm"]);
  });

  it.each([
    [2, ["bed-iron-reach"]],
    [3, ["bed-iron-reach", "bed-pulse"]],
    [4, ["bed-iron-reach", "bed-pulse", "bed-shimmer"]],
  ] as const)("play at ×%i %j", async (times, beds) => {
    const { shell, run, scene } = await startBoard();
    cacheBeds(scene);
    shell.place = "iron-reach";

    shell.times = times;
    run.advance(16);

    expect(bedsPlayingIn(scene)).toEqual(beds);
  });

  it("let the layers go, faded out, as the multiplier falls back", async () => {
    const { shell, run, scene } = await startBoard();
    cacheBeds(scene);
    shell.times = 4;
    run.advance(16);

    shell.times = 1;
    run.advance(2500);

    expect(bedsPlayingIn(scene)).toEqual(["bed-inner-belt"]);
  });

  it("cross into the next place's bed as a wave is played there", async () => {
    const { shell, run, scene } = await startBoard();
    cacheBeds(scene);
    run.advance(16);

    shell.place = "endless";
    run.advance(2500);

    expect(bedsPlayingIn(scene)).toEqual(["bed-endless"]);
  });

  it.each(["sound", "bed"] as const)(
    "play no bed while the %s switch is off",
    async (part) => {
      const { shell, run, scene } = await startBoard();
      cacheBeds(scene);
      run.advance(16);

      shell.switches = { ...shell.switches, [part]: false };
      run.advance(2500);

      expect(bedsPlayingIn(scene)).toEqual([]);
    },
  );
});
