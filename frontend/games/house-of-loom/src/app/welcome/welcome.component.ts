import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { GameViewportService } from "@fz/game-ui/viewport";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import { ThemeService } from "@fz/ui/theme";
import type { WelcomeAnswer } from "../../rules/game/act_welcome";
import { LIANA_SAYS } from "../../rules/visits/liana_says";
import type { ArtPalette } from "../../view/art/art_palette";
import type { WelcomeFace } from "../../view/art/liana";
import { risenWhenUncovered } from "../cover/page_cover";
import { LOAD_HOUSE_CARD } from "../house/load_house_card";
import { FeltPatchDirective } from "../panel/felt_patch.directive";
import { threadStyle } from "../panel/thread_style";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VISIT_CARDS } from "../visit/load_visit_cards";

/** A choice the welcome offers, each a button: Grant wishes, or Just play. */
type Choice = Exclude<WelcomeAnswer, "close">;

/** The choices, in the order the card lays them, left to right. */
const CHOICES = [
  "grantWishes",
  "justPlay",
] as const satisfies readonly Choice[];

/** What the welcome says, besides her hello: her question, each choice's title and line, and the hint about House. */
export const WELCOME_WORDS = {
  question: "What would you like to do first?",
  grantWishes: {
    title: "Grant wishes",
    line: "Grant 3 wishes for each request at the front door.",
  },
  justPlay: {
    title: "Just play",
    line: "Dress up and decorate. Anything goes.",
  },
  hint: "Tap House any time to change rooms.",
} as const;

/** The face Liana makes looking at each choice: Grant wishes on her left and Just play on her right, where she stands over both, and either on her right on a phone on its side, where she stands beside them. */
const LOOKING_AT = {
  over: { grantWishes: "left", justPlay: "right" },
  beside: { grantWishes: "right", justPlay: "right" },
} as const satisfies Readonly<
  Record<"over" | "beside", Readonly<Record<Choice, WelcomeFace>>>
>;

/** How often Liana blinks, and for how long, in milliseconds. */
const BLINK = { everyMs: 4000, forMs: 160 } as const;

/** How long Liana beams at a choice made before it is played and the welcome closes, in milliseconds. */
export const BEAM_MS = 320;

/**
 * Shows Liana's welcome while the game waits on it, as every page loads,
 * once the page is uncovered (`risenWhenUncovered()`): one that Clear
 * history began under the settings waits for them to close, and one due
 * while a card the player asked for is on its way waits for it to load and
 * close. It is a card sewn in Liana's berry, as the house card is, Liana
 * looking over its top edge, her hello naming it and her question
 * describing it, two choices, each a picture of the house card's, its
 * title naming it and its line describing it, and a hint about House.
 *
 * Grant wishes begins the first request, or goes to the front door once
 * the player has a star, and Just play opens the house card, each after
 * Liana beams a moment, the button's sound heard at the press; Esc, or a
 * tap beside the card, closes it where the player is. She breathes and
 * blinks while it waits, and looks at the choice under a pointer, or else
 * the one with the focus. The pictures are made while it is open, the
 * room's once the house's drawings have arrived; it asks for them, and
 * starts the house card's and the visits' cards' chunks loading, as it is
 * made, since either choice opens one.
 */
@Component({
  selector: "app-welcome",
  imports: [DialogComponent, FeltPatchDirective, IconComponent],
  templateUrl: "./welcome.component.html",
  styleUrl: "./welcome.component.scss",
})
export class WelcomeComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly theme = inject(ThemeService);
  private readonly house = inject(HouseArtService);
  private readonly viewport = inject(GameViewportService);

  protected readonly hello = LIANA_SAYS.hello;
  protected readonly words = WELCOME_WORDS;

  /** The id of Liana's question, which describes the welcome. */
  protected readonly question = "welcome-question";

  /** Whether the welcome shows: from when it waits and the page is uncovered until it is answered. */
  protected readonly open = risenWhenUncovered(
    () => !this.game.game().welcomed,
  );

  /** The choice made, while Liana beams at it, or null before one is. */
  protected readonly chosen = signal<Choice | null>(null);

  /** The choice under a pointer, or null. */
  private readonly pointedAt = signal<Choice | null>(null);

  /** The choice with the focus, or null. */
  private readonly focused = signal<Choice | null>(null);

  /** The timer that plays the choice made once Liana has beamed at it, or none. */
  private played: ReturnType<typeof setTimeout> | undefined;

  /** Whether Liana's eyes are shut in a blink. */
  private readonly blinking = signal(false);

  /** The palette in use, read through the view's parts, or null while they load. */
  private readonly palette = computed<ArtPalette | null>(() => {
    const kit = this.views.kit();
    return kit === null ? null : this.palettes.paletteOf(kit)();
  });

  /** The face Liana makes: glad at a choice made, blinking, looking at the choice under a pointer, or else the one with the focus, from where she stands, or at rest. */
  private readonly face = computed<WelcomeFace>(() => {
    const chosen = this.chosen();
    if (chosen !== null) return "glad";
    if (this.blinking()) return "blink";
    const at = this.pointedAt() ?? this.focused();
    if (at === null) return "rest";
    const onItsSide = this.viewport.formFactor() === "phone-landscape";
    return LOOKING_AT[onItsSide ? "beside" : "over"][at];
  });

  /** The parlor as the player's house holds it, which Just play's picture shows. */
  private readonly parlor = computed(() => this.game.game().house.parlor);

  /** Liana's picture, making her face, while the welcome is open and the view's parts have arrived, or null. */
  protected readonly liana = computed(() => {
    const kit = this.views.kit();
    if (!this.open() || kit === null) return null;
    return kit.welcomeLiana(this.theme.mode())[this.face()];
  });

  /** The choices' pictures, made while the welcome is open, the room's once the house's drawings have arrived, or none while the view's parts load. */
  private readonly pictures = computed<Readonly<
    Record<Choice, string | null>
  > | null>(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (!this.open() || kit === null || palette === null) return null;
    const art = this.house.art();
    return {
      grantWishes: kit.HOUSE_CARD.door(palette),
      justPlay:
        art === null ? null : kit.HOUSE_CARD.room(this.parlor(), palette, art),
    };
  });

  /** The colors the card is sewn in, Liana's berry's, as the custom properties the felt reads, or none while the view's parts load. */
  protected readonly thread = computed(() => {
    const kit = this.views.kit();
    const palette = this.palette();
    if (kit === null || palette === null) return null;
    return threadStyle(kit.HOUSE_CARD.thread(palette));
  });

  /** The colors House's icon in the hint is drawn in, as House is, or none while the view's parts load. */
  protected readonly houseColors = computed(() => {
    const house = this.palettes.houseButton();
    return house === null
      ? null
      : { "--berry": house.face, "--on-berry": house.icon };
  });

  /** Each choice as the card shows it: its words, the ids that name and describe its button, its picture, or null while it is made, and whether it is the one chosen. */
  protected readonly choices = computed(() => {
    const pictures = this.pictures();
    const chosen = this.chosen();
    return CHOICES.map((choice) => ({
      choice,
      ...WELCOME_WORDS[choice],
      titleId: `welcome-${choice}-title`,
      lineId: `welcome-${choice}-line`,
      picture: pictures?.[choice] ?? null,
      pressed: chosen === choice,
    }));
  });

  constructor() {
    this.house.need();
    for (const load of [inject(LOAD_HOUSE_CARD), inject(LOAD_VISIT_CARDS)]) {
      // Only fetched ahead: their openings load them as they are wanted.
      load().catch(() => undefined);
    }
    effect(() => {
      if (!this.game.game().welcomed) return;
      this.chosen.set(null);
      this.pointedAt.set(null);
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.played);
    });
    effect((onCleanup) => {
      if (!this.open()) return;
      let unblink: ReturnType<typeof setTimeout> | undefined;
      const blinks = setInterval(() => {
        this.blinking.set(true);
        unblink = setTimeout(() => {
          this.blinking.set(false);
        }, BLINK.forMs);
      }, BLINK.everyMs);
      onCleanup(() => {
        clearInterval(blinks);
        clearTimeout(unblink);
        this.blinking.set(false);
      });
    });
  }

  /** Notes the choice a pointer comes to, or null as it leaves. */
  protected pointAt(choice: Choice | null): void {
    this.pointedAt.set(choice);
  }

  /** Notes the choice the focus comes to, or null as it leaves. */
  protected focusOn(choice: Choice | null): void {
    this.focused.set(choice);
  }

  /** Takes a choice: Liana beams, the button's sound is heard, and the choice is played a moment later, once alone however often it is pressed. */
  protected choose(choice: Choice): void {
    if (this.chosen() !== null) return;
    this.chosen.set(choice);
    this.game.soundPress("button");
    this.played = setTimeout(() => {
      this.game.play({ kind: "welcome", answer: choice });
    }, BEAM_MS);
  }

  /** Closes the welcome where the player is, at Esc or a tap beside the card, but where a choice is already made. */
  protected close(): void {
    if (this.chosen() !== null) return;
    this.game.play({ kind: "welcome", answer: "close" });
  }
}
