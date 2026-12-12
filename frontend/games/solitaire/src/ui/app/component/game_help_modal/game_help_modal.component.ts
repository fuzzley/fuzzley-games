import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from "@angular/core";
import { Tab, TabList, TabPanel, Tabs } from "@angular/aria/tabs";
import { isOneOf } from "@fz/core/records";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import { GameDocumentationService } from "../../service/game_documentation.service";
import { GameCatalogService } from "../../service/game_catalog.service";

/** The tabs of the documentation modal, in the order they stand. */
const DOC_TABS = ["overview", "rules", "variants"] as const;

/** Names a tab of the documentation modal. */
export type DocTab = (typeof DOC_TABS)[number];

/** The word on each tab. */
const TAB_LABELS: Readonly<Record<DocTab, string>> = {
  overview: "Overview",
  rules: "Rules",
  variants: "Options",
};

/** Describes a tab the modal offers. */
interface ShownTab {
  readonly id: DocTab;
  readonly label: string;
}

/** Names how far the overview tab's screenshot has got. */
type ImageStatus = "loading" | "loaded" | "failed";

/** Describes a documented rule option, resolved against the catalog. */
interface VariantCard {
  readonly optionId: string;
  readonly label: string;
  /** The option's own description, where it has one. */
  readonly description: string | undefined;
  readonly choices: readonly { value: number; label: string; effect: string }[];
}

/** Shows the rules of the game on the table in a tabbed dialog. */
@Component({
  selector: "app-game-help-modal",
  imports: [DialogComponent, IconComponent, Tab, TabList, TabPanel, Tabs],
  templateUrl: "./game_help_modal.component.html",
  styleUrl: "./game_help_modal.component.scss",
})
export class GameHelpModalComponent {
  protected readonly docService = inject(GameDocumentationService);
  private readonly catalog = inject(GameCatalogService);

  /** The tab the player last chose. */
  private readonly selectedTab = signal<DocTab>("overview");

  /** Active documentation entry, or undefined if missing. */
  protected readonly doc = computed(() => this.docService.activeGameDoc());

  /** The catalog entry of the game whose rules are shown. */
  private readonly shownEntry = computed(() =>
    this.catalog.games.find(
      (entry) => entry.id === this.docService.shownGameId(),
    ),
  );

  /** Display title for the modal. */
  protected readonly modalTitle = computed(
    () => this.doc()?.title ?? this.shownEntry()?.name ?? "",
  );

  /** The dialog's name, for a screen reader. */
  protected readonly dialogLabel = computed(
    () => `How to play ${this.modalTitle()}`,
  );

  /** What is good to know about the game, or undefined when there is nothing. */
  protected readonly goodToKnow = computed(() => {
    const notes = this.doc()?.detailedRules.goodToKnow;
    return notes && notes.length > 0 ? notes : undefined;
  });

  /** Whether the game's documentation explains any of its options. */
  protected readonly hasVariants = computed(
    () => (this.doc()?.settingsAndVariants.length ?? 0) > 0,
  );

  /** The tabs this game's documentation actually has content for. */
  protected readonly availableTabs = computed<readonly ShownTab[]>(() =>
    DOC_TABS.filter((tab) => tab !== "variants" || this.hasVariants()).map(
      (tab) => ({ id: tab, label: TAB_LABELS[tab] }),
    ),
  );

  /** Active tab, clamped to one this game actually offers. */
  protected readonly activeTab = computed<DocTab>(() => {
    const tab = this.selectedTab();
    return this.availableTabs().some((shown) => shown.id === tab)
      ? tab
      : "overview";
  });

  /** The variants tab's content, joined to the catalog. */
  protected readonly variantCards = computed<readonly VariantCard[]>(() => {
    const doc = this.doc();
    if (!doc) return [];

    const options = this.shownEntry()?.options ?? [];
    return doc.settingsAndVariants.flatMap((optionDoc): VariantCard[] => {
      const spec = options.find((option) => option.id === optionDoc.optionId);
      if (!spec) return [];

      return [
        {
          optionId: optionDoc.optionId,
          label: spec.label,
          description: spec.description,
          choices: optionDoc.choicesExplanation.map((choice) => ({
            value: choice.value,
            label:
              spec.choices.find((c) => c.value === choice.value)?.label ??
              String(choice.value),
            effect: choice.effect,
          })),
        },
      ];
    });
  });

  /** The address of the overview tab's screenshot, if the game has one. */
  private readonly screenshotUrl = computed(() => this.doc()?.screenshot?.url);

  /**
   * How far the screenshot has got, starting over whenever its address does.
   *
   * It follows the address rather than the dialog opening because the dialog
   * keeps its `<img>` while closed: a new game's screenshot can finish loading
   * before the dialog opens, and the element never fires `load` again.
   */
  protected readonly heroImageStatus = linkedSignal<
    string | undefined,
    ImageStatus
  >({
    source: this.screenshotUrl,
    computation: () => "loading",
  });

  constructor() {
    // Opening the modal shows the overview tab, and gives a screenshot that
    // failed another try.
    effect(() => {
      if (this.docService.isOpen()) {
        this.selectedTab.set("overview");
        if (untracked(this.heroImageStatus) === "failed") {
          this.heroImageStatus.set("loading");
        }
      }
    });
  }

  /** Shows the tab Angular Aria's tab list chose. */
  protected selectTab(tab: string | undefined): void {
    if (isOneOf(tab, DOC_TABS)) this.selectedTab.set(tab);
  }

  /** Marks the hero screenshot image as successfully loaded. */
  protected onImageLoad(): void {
    this.heroImageStatus.set("loaded");
  }

  /** Marks the hero screenshot image as failed to load. */
  protected onImageError(): void {
    this.heroImageStatus.set("failed");
  }
}
