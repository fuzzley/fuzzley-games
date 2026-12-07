/// <reference types="vite/client" />
// The sound lab, the page `@fz/dev/sound-lab` has a game's dev server serve:
// the sounds a game plays, each with its takes, alone and in scenes played
// as the game plays them, by the game's mix or plainly, beside the sounds it
// played before where it keeps them, and the notes on its sounds. A game's
// lab module hands mountSoundLab() its sprite, its sounds and its scenes.
// Only a browser runs it.

import "./sound_lab_page.scss";
import {
  DUCK,
  type SoundMix,
  VARY_CENTS,
  VARY_DECIBELS,
  VARIATION,
  VOICES,
} from "./sound_lab_mix.ts";
import { soundLabNotes } from "./sound_lab_notes.ts";
import {
  type LabSounds,
  LabPlayer,
  type SoundLab,
  type Source,
} from "./sound_lab_player.ts";

export {
  type LabCue,
  LabPlayer,
  type LabScene,
  type LabSound,
  type LabSounds,
  type LabSprite,
  type Playing,
  type SoundLab,
  type Source,
  Takes,
  playableUrl,
} from "./sound_lab_player.ts";

/** The breath between a scene before and after, when the lab plays both, in seconds. */
const BETWEEN_S = 0.7;

/** Describes an element to make: its classes, its text and its attributes. */
interface Made {
  readonly className?: string;
  readonly text?: string;
  readonly attrs?: Readonly<Record<string, string>>;
}

/** Returns a new element of a tag, as described, holding children. */
function make<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  { className, text, attrs = {} }: Made = {},
  children: readonly (Node | string)[] = [],
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  if (className !== undefined) element.className = className;
  if (text !== undefined) element.textContent = text;
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, value);
  }
  element.append(...children);
  return element;
}

/**
 * Returns a button that runs an action when pressed, named for assistive
 * technology as given, where its text alone repeats another's.
 */
function button(
  text: string,
  action: () => void,
  {
    tone = "secondary",
    label,
  }: { tone?: "main" | "secondary"; label?: string } = {},
): HTMLButtonElement {
  const made = make("button", {
    className: tone === "main" ? "fz-button" : "fz-button fz-button-secondary",
    text,
    attrs:
      label === undefined
        ? { type: "button" }
        : { type: "button", "aria-label": label },
  });
  made.addEventListener("click", action);
  return made;
}

/** Returns a checkbox with its label, which calls back with its state as it changes. */
function checkbox(
  text: string,
  checked: boolean,
  changed: (checked: boolean) => void,
): HTMLLabelElement {
  const input = make("input", { attrs: { type: "checkbox" } });
  input.checked = checked;
  input.addEventListener("change", () => {
    changed(input.checked);
  });
  return make("label", { className: "lab-choice" }, [input, text]);
}

/** Returns a source's name, as the lab says it. */
function sourceWords(source: Source): string {
  return source === "after" ? "after" : "before";
}

/** Returns what a sound of a game's mix is, in words: its family, its level, its takes and its tuning. */
function mixedWords(sound: SoundMix<string>[string]): string {
  const takes = sound.takes === 1 ? "1 take" : `${String(sound.takes)} takes`;
  const tuned = sound.tuned ? ", in key" : "";
  return `${sound.family}, ${sound.level}, ${takes}${tuned}`;
}

/** Builds the source radio group for comparing after and before sounds. */
function buildSources<Name extends string, Before extends string>(
  player: LabPlayer<Name, Before>,
): HTMLFieldSetElement {
  return make("fieldset", { className: "lab-group" }, [
    make("legend", { text: "Play" }),
    ...(
      [
        ["after", "After: the sounds the game plays"],
        ["before", "Before: the sounds it played before"],
      ] as const
    ).map(([source, text]) => {
      const input = make("input", {
        attrs: { type: "radio", name: "lab-source", value: source },
      });
      input.checked = player.settings.source === source;
      input.addEventListener("change", () => {
        if (input.checked) player.settings.source = source;
      });
      return make("label", { className: "lab-choice" }, [input, text]);
    }),
  ]);
}

/** Builds the mix checkboxes and note for either a game's mix or the lab's toggles. */
function buildMixing<Name extends string, Before extends string>(
  player: LabPlayer<Name, Before>,
  hasBefore: boolean,
): HTMLElement[] {
  if (player.hasMix) {
    return [
      checkbox(
        "The game's mix: takes in turn, the busy sounds varied, each placed, its voices held, ducked under a huge one, and a limiter",
        player.settings.mixed,
        (checked) => {
          player.settings.mixed = checked;
        },
      ),
      make("p", {
        className: "lab-note",
        text: hasBefore
          ? "Off, each sound plays its first take plainly. The sounds before play as the game played them, plainly."
          : "Off, each sound plays its first take plainly.",
      }),
    ];
  }
  return [
    checkbox(
      `Vary each play (±${String(VARY_CENTS)} cents, ±${String(VARY_DECIBELS)} dB)`,
      player.settings.vary,
      (checked) => {
        player.settings.vary = checked;
      },
    ),
    checkbox("Pan by place", player.settings.pan, (checked) => {
      player.settings.pan = checked;
    }),
    checkbox("Limiter on the mix", player.settings.limit, (checked) => {
      player.settings.limit = checked;
      player.mix();
    }),
  ];
}

/** Builds the top playback controls bar: optional source radios, mix toggles, volume and Stop. */
function buildControls<Name extends string, Before extends string>(
  player: LabPlayer<Name, Before>,
  hasBefore: boolean,
  say: (text: string) => void,
): HTMLDivElement {
  const range = make("input", {
    attrs: {
      id: "lab-volume",
      type: "range",
      min: "0",
      max: "1",
      step: "0.05",
    },
  });
  range.value = String(player.settings.volume);
  range.addEventListener("input", () => {
    player.settings.volume = Number(range.value);
    player.mix();
  });

  return make("div", { className: "lab-controls" }, [
    ...(hasBefore ? [buildSources(player)] : []),
    make("fieldset", { className: "lab-group" }, [
      make("legend", { text: "Mix" }),
      ...buildMixing(player, hasBefore),
    ]),
    make("div", { className: "lab-group lab-volume" }, [
      make("label", { text: "Volume", attrs: { for: "lab-volume" } }),
      range,
      button("Stop", () => {
        player.stop();
        say("Stopped.");
      }),
    ]),
  ]);
}

/** Builds the scene cards for playing each scene alone or before-then-after. */
function buildSceneCards<Name extends string, Before extends string>(
  lab: SoundLab<Name, Before>,
  player: LabPlayer<Name, Before>,
  say: (text: string) => void,
): HTMLElement[] {
  const hasBefore = lab.before !== undefined;
  return lab.scenes.map((scene) => {
    const both = scene.before;
    const play = (): void => {
      const source = hasBefore ? player.settings.source : "after";
      if (source === "before" && both === undefined) {
        say(`${scene.name}: the game played nothing of it before.`);
        return;
      }
      const playing =
        source === "after" || both === undefined
          ? player.playAfter(scene.cues)
          : player.playBefore(both);
      void playing.then(() => {
        say(
          hasBefore
            ? `${scene.name}: ${sourceWords(source)}.`
            : `${scene.name}.`,
        );
      });
    };
    return make("article", { className: "lab-card" }, [
      make("h3", { text: scene.name }),
      make("p", { text: scene.what }),
      ...(hasBefore && both === undefined
        ? [
            make("p", {
              className: "lab-missing",
              text: "No before: the game played nothing of it then.",
            }),
          ]
        : []),
      make("div", { className: "lab-actions" }, [
        button("Play", play, { tone: "main", label: `Play ${scene.name}` }),
        ...(hasBefore && both !== undefined
          ? [
              button(
                "Before, then after",
                () => {
                  void (async () => {
                    const length = await player.playBefore(both);
                    await player.playAfter(scene.cues, length + BETWEEN_S);
                    say(`${scene.name}: before, then after.`);
                  })();
                },
                { label: `${scene.name}: before, then after` },
              ),
            ]
          : []),
      ]),
    ]);
  });
}

/** Builds the individual sound cards with Play and per-take buttons. */
function buildSoundCards<Name extends string, Before extends string>(
  lab: SoundLab<Name, Before>,
  player: LabPlayer<Name, Before>,
): HTMLElement[] {
  return lab.sounds.map((sound) => {
    const mixed = lab.mix?.[sound.name];
    const takes = player.takesOf(sound.name);
    return make("article", { className: "lab-card lab-sound" }, [
      make("h3", {}, [
        make("code", { text: sound.name }),
        player.loops(sound.name) ? " (loops)" : "",
      ]),
      ...(mixed === undefined
        ? []
        : [make("p", { className: "lab-note", text: mixedWords(mixed) })]),
      make("p", { text: sound.plays }),
      make("div", { className: "lab-actions" }, [
        button(
          "Play",
          () => {
            void player.playAfter([{ at: 0, sound: sound.name }]);
          },
          { tone: "main", label: `Play ${sound.name}` },
        ),
        ...(takes.length > 1
          ? takes.map((take, index) =>
              button(
                `Take ${String(index + 1)}`,
                () => {
                  void player.playTake(take);
                },
                { label: `${sound.name}: take ${String(index + 1)}` },
              ),
            )
          : []),
      ]),
    ]);
  });
}

/** Builds the cards for sounds the game played before, when provided. */
function buildBeforeCards<Name extends string, Before extends string>(
  before: LabSounds<Before>,
  player: LabPlayer<Name, Before>,
): HTMLElement[] {
  return before.sounds.map((sound) =>
    make("article", { className: "lab-card lab-sound" }, [
      make("h3", {}, [
        make("code", { text: sound.name }),
        player.loopedBefore(sound.name) ? " (loops)" : "",
      ]),
      make("p", { text: sound.plays }),
      make("div", { className: "lab-actions" }, [
        button(
          "Play",
          () => {
            void player.playBefore([{ at: 0, sound: sound.name }]);
          },
          { tone: "main", label: `Play ${sound.name} as before` },
        ),
      ]),
    ]),
  );
}

/** Builds the page header and section navigation links. */
function buildHeader(game: string, hasBefore: boolean): HTMLElement {
  const parts: [string, string][] = [
    ["scenes", "Scenes"],
    ["sounds", "Sounds"],
    ...(hasBefore ? ([["before", "Before"]] as [string, string][]) : []),
    ["notes", "Notes"],
  ];
  return make("header", { className: "lab-header" }, [
    make("p", {
      className: "lab-kicker",
      text: "Served by the dev server only",
    }),
    make("h1", { text: `Sound lab: ${game}` }),
    make("p", {
      className: "lab-lede",
      text: `The sounds ${game} plays, each alone and as the game plays them${hasBefore ? ", beside the sounds it played before" : ""}, and notes on its sounds. The build leaves this page out.`,
    }),
    make(
      "nav",
      { className: "lab-nav", attrs: { "aria-label": "Parts" } },
      parts.map(([id, text]) => make("a", { text, attrs: { href: `#${id}` } })),
    ),
  ]);
}

/** Mounts a game's sound lab into an element, the page's body unless given. */
export function mountSoundLab<
  Name extends string,
  Before extends string = never,
>(lab: SoundLab<Name, Before>, host: HTMLElement = document.body): void {
  const player = new LabPlayer(lab);
  const { before } = lab;
  const hasBefore = before !== undefined;
  const status = make("p", {
    className: "lab-status",
    attrs: { role: "status" },
  });
  const say = (text: string): void => {
    status.textContent = text;
  };

  const notes = make("div", { className: "lab-prose" });
  notes.innerHTML = soundLabNotes({
    variation: VARIATION,
    voices: VOICES,
    duck: DUCK,
  });

  host.append(
    make("main", { className: "lab" }, [
      buildHeader(lab.game, hasBefore),
      make("section", { className: "lab-panel", attrs: { id: "scenes" } }, [
        make("h2", { text: "Scenes" }),
        buildControls(player, hasBefore, say),
        status,
        make(
          "div",
          { className: "lab-grid" },
          buildSceneCards(lab, player, say),
        ),
      ]),
      make("section", { className: "lab-panel", attrs: { id: "sounds" } }, [
        make("h2", { text: "Sounds" }),
        make("p", {
          className: "lab-intro",
          text: player.hasMix
            ? "Each sound the game plays, by its mix or plainly, as the control above says, and each of its takes alone."
            : "Each sound of the sprite.",
        }),
        make("div", { className: "lab-grid" }, buildSoundCards(lab, player)),
      ]),
      ...(before
        ? [
            make(
              "section",
              { className: "lab-panel", attrs: { id: "before" } },
              [
                make("h2", { text: "Before" }),
                make("p", {
                  className: "lab-intro",
                  text: "Each sound the game played before, as it played them.",
                }),
                make(
                  "div",
                  { className: "lab-grid" },
                  buildBeforeCards(before, player),
                ),
              ],
            ),
          ]
        : []),
      make("section", { className: "lab-panel", attrs: { id: "notes" } }, [
        make("h2", { text: "Notes" }),
        notes,
      ]),
    ]),
  );

  say("Loading the sounds…");
  player.load().then(
    () => {
      say("Ready. Pick a scene.");
    },
    (error: unknown) => {
      say(
        `Couldn't load the sounds: ${error instanceof Error ? error.message : String(error)}`,
      );
    },
  );
}
