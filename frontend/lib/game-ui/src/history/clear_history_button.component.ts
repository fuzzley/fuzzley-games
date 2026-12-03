import { Component, inject } from "@angular/core";
import { AnnouncerService } from "@fz/ui/announcer";
import { type ConfirmRequest, ConfirmService } from "@fz/ui/confirm";
import { IconComponent } from "@fz/ui/icon";
import { GAME_HISTORY } from "./history";

/**
 * Offers Clear history, which asks first, warning that it can't be undone,
 * and on a yes empties the game's history and says so.
 *
 * `fz-settings-drawer` shows it wherever a game provides `GAME_HISTORY`.
 * The drawer stays open, and holds the live region it speaks through.
 */
@Component({
  selector: "fz-clear-history-button",
  imports: [IconComponent],
  templateUrl: "./clear_history_button.component.html",
  styleUrl: "./clear_history_button.component.scss",
})
export class ClearHistoryButtonComponent {
  private readonly history = inject(GAME_HISTORY);
  private readonly confirm = inject(ConfirmService);
  private readonly announcer = inject(AnnouncerService);

  /** What the button asks before anything is lost. */
  private readonly question: ConfirmRequest = {
    title: "Clear your history?",
    message: `${this.history.lost} You can't undo this.`,
    confirmLabel: "Clear history",
    tone: "danger",
  };

  /** Asks before clearing the history, and on a yes clears it. */
  protected async clear(): Promise<void> {
    if (!(await this.confirm.ask(this.question))) return;
    this.history.clear();
    this.announcer.say("History cleared");
  }
}
