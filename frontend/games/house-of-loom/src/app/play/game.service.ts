import { Injectable, computed, inject, signal } from "@angular/core";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { NOW } from "@fz/game-ui/stopwatch";
import { AnnouncerService } from "@fz/ui/announcer";
import type { Charge } from "../../rules/catalog/charges";
import type { Change } from "../../rules/game/change";
import { type Tap, act, gameBegun } from "../../rules/game/act";
import { visiting } from "../../rules/game/act_visits";
import type { Game } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { canUndo } from "../../rules/game/undo_steps";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Showing, StageAtTap } from "../../view/moment/build";
import type { At, Moment } from "../../view/moment/moment";
import { sampleCharge } from "../../view/moment/sample";
import type { PressSound } from "../../view/sounds/sounds";
import type { OnStage } from "../../view/stage/stage_view";
import { announcement } from "../../view/words/announce";
import { DebugService } from "../debug/debug.service";
import { visitAnnouncement } from "../visit/visit_announcement";
import { SettingsService } from "./settings.service";
import { ViewKitService } from "./view_kit.service";

/**
 * The longest a press on the fuzzball lasts and still counts as a tap,
 * which hops it, in milliseconds, as the design's release() has it: held
 * any longer, its fur springs to the level the hold reached.
 */
export const TAP_MOST_MS = 180;

/** Describes a finger on the fuzzball: when it went down, and the hold the rules took it as, or null where they took none, as in a room or where the fur is kept. */
interface Pressed {
  readonly startedMs: number;
  readonly hold: Holding | null;
}

/** Describes the fuzzball held: the charge its fur had, and the moment the stage plays it charging in, or null where the stage plays none. */
interface Holding {
  readonly from: Charge;
  readonly moment: Moment | null;
}

/** Describes a tap played: what it changed, and the moment the stage plays it as, or null before the view's parts have loaded. */
interface Played {
  readonly change: Change;
  readonly moment: Moment | null;
}

/** Describes a tap played as the page hears of it: what it changed, the moment the stage plays it as, or null before the view's parts have loaded, and when it was played, on the game's clock, which the moment's times count from. */
export interface PlayedAt extends Played {
  readonly atMs: number;
}

/** Describes what of the stage at a tap the shell gives beside the game before and after it: where the tapped tile lies, and the charge a hold left the fur at. */
type TapSide = Pick<StageAtTap, "tile" | "held">;

/** A tap from nowhere but the stage, ending no hold. */
const ON_STAGE: TapSide = { tile: undefined, held: undefined };

/** Describes when a visit done's result rises: when the visit was done, on the game's clock, and how long after. */
interface ResultDue {
  readonly doneAtMs: number;
  readonly risesAfterMs: number;
}

/** Returns the hold a tap played as, where the rules took it as one. */
function holdingOf(played: Played | null): Holding | null {
  if (played?.change.kind !== "hold") return null;
  return { from: played.change.from, moment: played.moment };
}

/** Returns the charge a hold has reached a while after the finger went down, as the stage shows its moment then, or the charge it began at where the stage played none. */
function chargeAt({ from, moment }: Holding, heldMs: number): number {
  return moment === null ? from : sampleCharge(moment, heldMs);
}

/** Returns whether a tap took the player out of the dressing room, where a hold charges the fur. */
function leftDressingRoom(was: Game, is: Game): boolean {
  return was.place.kind === "dressingRoom" && is.place.kind !== "dressingRoom";
}

/** Returns what the stage shows of a game: the look, and in a room being decorated, its decor, under the house card too. */
function showingOf({ place, look, house }: Game): Showing {
  const shown = placeShown(place);
  return {
    look,
    decor: shown.kind === "room" ? house[shown.room] : undefined,
  };
}

/**
 * Plays the game: holds the `Game`, and plays each tap the page sends
 * through the rules once, keeping the game it leads to. Each change is
 * handed to the stage as a moment, built at the player's Less motion once
 * the view's parts have loaded, in place of the moment playing, or beside
 * it, heard alone, where the change moves nothing there; and to the
 * announcer as words. A press of the page's own that changes nothing in
 * the game, such as a page of the shelf turned, is heard beside it too.
 *
 * From Done until its result rises over the room, no tap plays, and a
 * finger held through Done lifts to nothing, as the design's card takes
 * every tap from Done on, so the result shows the visit as it was judged.
 *
 * A dress-up game has no runs and nothing pauses (C5): looking away lets
 * go of a hold, which springs the fur to its nearest level as a lifted
 * finger does, and lands any moment still playing at once. A tap that
 * takes the player out of the dressing room, as House does, lets go of
 * the hold first too, as its lift would be refused anywhere else.
 */
@Injectable({ providedIn: "root" })
export class GameService {
  private readonly settings = inject(SettingsService);
  private readonly views = inject(ViewKitService);
  private readonly announcer = inject(AnnouncerService);
  private readonly random = inject(GAME_RANDOM);
  private readonly now = inject(NOW);
  private readonly debug = inject(DebugService);

  private readonly state = signal<Game>(gameBegun(NEW_HOUSE));
  private readonly momentState = signal<Moment | null>(null);
  private readonly asideState = signal<Moment | null>(null);
  private readonly playedState = signal<PlayedAt | null>(null);

  /** The finger on the fuzzball, or null while none is. */
  private pressed: Pressed | null = null;

  /** When the last visit was done, on the game's clock, and how long after its result rises over the room, no tap playing until then, or null where none is to rise. */
  private resultDue: ResultDue | null = null;

  /** The game, a new value as each tap changes it. */
  readonly game = this.state.asReadonly();

  /** The moment the stage plays, a new value as each tap plays, or null before the first. */
  readonly moment = this.momentState.asReadonly();

  /** The moment of the last change that moved nothing on the stage, or of the last press of the page's own, whose sounds alone the stage plays, beside the moment playing, or null before the first. */
  readonly aside = this.asideState.asReadonly();

  /** The last tap the rules took, for the page to answer it beyond its words, as a visit's sheets rise with its moment and a picture's card with its print, or null before the first. */
  readonly lastPlayed = this.playedState.asReadonly();

  /** What stands on the stage at rest, under the house card too: the look on its backdrop, or the fuzzball standing small in the room being decorated. */
  readonly onStage = computed<OnStage>(() => {
    const { place, look, house } = this.state();
    const shown = placeShown(place);
    return shown.kind === "room"
      ? { kind: "room", room: shown.room, decor: house[shown.room], look }
      : { kind: "look", look, house };
  });

  /** Whether Undo has a step to go back through where the player is: the look's in the dressing room, the room's being decorated, and none elsewhere, the house card among them. */
  readonly canUndo = computed(() => canUndo(this.state()));

  /** Plays a tap: from a tile lying at a place in the fuzzball's units, which a thing put on flies from, or from nowhere but the stage. */
  play(tap: Tap, tile?: At): void {
    this.played(tap, { tile, held: undefined });
  }

  /**
   * Holds the fuzzball as a finger goes down on it: its fur charges until
   * it is let go, where the rules take the hold. Where they refuse it, as a
   * request that keeps the fur does, the refusal plays; in a room, where
   * static isn't charged, nothing plays until the finger lifts. Returns
   * whether it took the press, which it doesn't while a finger holds it or
   * before a visit done's result rises.
   */
  hold(): boolean {
    if (this.pressed !== null || this.awaitsResult()) return false;
    const played = this.played({ kind: "hold" }, ON_STAGE);
    this.pressed = { startedMs: this.now(), hold: holdingOf(played) };
    return true;
  }

  /**
   * Lets go of the fuzzball as the finger lifts: a press short enough to be
   * a tap, or any press the rules took as no hold, hops it, and a longer
   * hold springs its fur to the level nearest the one it reached.
   */
  letGo(): void {
    const pressed = this.takePress();
    if (pressed === null) return;
    const heldMs = this.now() - pressed.startedMs;
    const { hold } = pressed;
    if (hold === null) {
      this.played({ kind: "hop" }, ON_STAGE);
      return;
    }
    const held = chargeAt(hold, heldMs);
    if (heldMs <= TAP_MOST_MS) {
      this.played({ kind: "hop" }, { tile: undefined, held });
    } else {
      this.played({ kind: "letGo", reached: held }, { tile: undefined, held });
    }
  }

  /** Lets go of the fuzzball as the touch on it is taken away, leaving its fur at the charge it had. */
  cancelHold(): void {
    const pressed = this.takePress();
    if (!pressed?.hold) return;
    const { hold, startedMs } = pressed;
    const held = chargeAt(hold, this.now() - startedMs);
    this.played(
      { kind: "letGo", reached: hold.from },
      { tile: undefined, held },
    );
  }

  /**
   * Answers the player looking away (C5): lets go of a hold, as a finger
   * lifting does, and lands any moment still playing at once.
   */
  lookAway(): void {
    this.letGo();
    const kit = this.views.kit();
    if (kit === null) return;
    this.momentState.set(
      kit.stillMoment(showingOf(this.state()), this.debug.feelOr(kit.FEEL)),
    );
  }

  /** Sounds a press of the page's own that changes nothing in the game as an aside, beside the moment playing: a page of the shelf turned, or a button, such as Sound. */
  soundPress(sound: PressSound): void {
    const kit = this.views.kit();
    if (kit === null) return;
    const feel = this.debug.feelOr(kit.FEEL);
    this.asideState.set(kit.stillMoment(showingOf(this.state()), feel, sound));
  }

  /** Begins a new game, with nothing kept, at rest. */
  newGame(): void {
    this.takeUp(gameBegun(NEW_HOUSE));
  }

  /** Takes up a game kept from before, at rest, as the page loads. */
  takeUp(game: Game): void {
    this.pressed = null;
    this.resultDue = null;
    this.momentState.set(null);
    this.asideState.set(null);
    this.playedState.set(null);
    this.state.set(game);
  }

  /**
   * Returns whether a visit done's result is still to rise over the room:
   * not where the clock reads before Done, as a wall clock set back does,
   * so that no tap waits on it.
   */
  private awaitsResult(): boolean {
    const due = this.resultDue;
    if (due === null) return false;
    const sinceMs = this.now() - due.doneAtMs;
    return sinceMs >= 0 && sinceMs < due.risesAfterMs;
  }

  /** Returns the finger on the fuzzball and lifts it, or null where none is. */
  private takePress(): Pressed | null {
    const { pressed } = this;
    this.pressed = null;
    return pressed;
  }

  /**
   * Plays a tap through the rules once, keeping the game it leads to; hands
   * its change to the stage as a moment, where the view's parts have
   * loaded, and to the announcer as words; and returns it, or null where
   * the tap changes nothing or comes before a visit done's result rises.
   * One that would take the player out of the dressing room during a hold
   * is played again on the game the let go leaves, its first result
   * dropped.
   */
  private played(tap: Tap, side: TapSide): Played | null {
    if (this.awaitsResult()) return null;
    const was = this.state();
    const tapped = act(
      was,
      tap,
      this.debug.rulesOf(tapRulesOf(was, this.random)),
    );
    if (tapped === null) return null;
    if (this.pressed !== null && leftDressingRoom(was, tapped.game)) {
      this.letGo();
      return this.played(tap, side);
    }
    const { game, change } = tapped;
    this.state.set(game);
    const moment = this.handOn(change, was, game, side);
    const atMs = this.now();
    this.playedState.set({ change, moment, atMs });
    if (change.kind === "judged") {
      // A finger held through Done lifts to nothing, as the look is judged.
      this.pressed = null;
      this.resultDue = {
        doneAtMs: atMs,
        risesAfterMs: moment?.card?.fromMs ?? 0,
      };
    }
    const words = visitAnnouncement(announcement(change), change, was, game);
    if (words !== null) this.announcer.say(words);
    return { change, moment };
  }

  /**
   * Hands the stage the moment a change plays as, at the player's Less
   * motion, from the game before it to the game after: in place of the
   * moment playing, or as an aside, beside it, where the change moves
   * nothing on the stage; and returns it, or null before the view's parts
   * have loaded.
   */
  private handOn(
    change: Change,
    was: Game,
    is: Game,
    side: TapSide,
  ): Moment | null {
    const kit = this.views.kit();
    if (kit === null) return null;
    const stage: StageAtTap = {
      was: showingOf(was),
      is: showingOf(is),
      ...side,
      judged: visiting(is)?.judged,
    };
    const motion = this.settings.lessMotion() ? "less" : "full";
    const feel = this.debug.feelOr(kit.FEEL);
    const moment = kit.momentOf(change, stage, feel, motion);
    if (kit.movesNothing(change, stage)) this.asideState.set(moment);
    else this.momentState.set(moment);
    return moment;
  }
}
