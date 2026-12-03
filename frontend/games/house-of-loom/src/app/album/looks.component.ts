import { Component, computed, inject, input, output } from "@angular/core";
import { type AlbumLook, AlbumComponent } from "@fz/dress-up/app/album";
import { ALBUM_MOST } from "../../rules/look/album";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { DebugService } from "../debug/debug.service";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";

/** A picture of nothing, which a look kept shows while the view's parts, or the house's drawings a look in a room needs, load. */
const NOTHING_SHOWN = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>',
)}`;

/** Describes how the album's pictures are drawn: a look's, as an image's address, or null while the house's drawings it needs load, and those drawn so far of the looks the album keeps, by the look each shows. */
interface Drawing {
  readonly draw: (look: Look) => string | null;
  readonly drawn: Map<Look, string>;
}

/**
 * Shows Looks (decision 18), `<fz-album>` in the game's words, sewn in the
 * thread of the fuzzball's dye: "5 of 24 kept", Keep this look, which keeps
 * the look shown, and the looks kept, newest first, each a picture of the
 * fuzzball at rest as it was dressed (C15), which puts it on again and
 * closes Looks, and each with its Delete.
 *
 * A look's picture is drawn the first time Looks shows it, and again only
 * as the palette, the house or the feel changes, a look in a room once the
 * house's drawings have arrived, which Looks asks for where one needs them.
 * Until the view's parts arrive, every look kept shows a picture of
 * nothing, so the count and a keep read the album all the same.
 */
@Component({
  selector: "app-looks",
  imports: [AlbumComponent],
  templateUrl: "./looks.component.html",
  styleUrl: "./looks.component.scss",
})
export class LooksComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly houseArt = inject(HouseArtService);
  private readonly debug = inject(DebugService);

  /** Whether Looks is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when Looks asks to close, or once a look kept is put on. */
  readonly closed = output();

  /** The most looks the album keeps. */
  protected readonly most = ALBUM_MOST;

  /** The looks kept, oldest first, the same value until one is kept or deleted. */
  private readonly album = computed(() => this.game.game().album);

  /** The house as it stands, which a look kept in a room shows, the same value until a room changes. */
  private readonly house = computed(() => this.game.game().house);

  /** How the looks' pictures are drawn in the palette in use, with nothing drawn yet, or null while the view's parts load. */
  private readonly drawing = computed<Drawing | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    const house = this.house();
    const art = this.houseArt.art() ?? undefined;
    const feel = this.debug.feelOr(kit.FEEL);
    return {
      draw: (look) => kit.lookImageOf(look, house, palette, feel, art),
      drawn: new Map(),
    };
  });

  /** The looks kept as the album shows them, each with its picture and its words, while Looks is open. */
  protected readonly looks = computed<readonly AlbumLook[]>(() => {
    if (!this.open()) return [];
    const drawing = this.drawing();
    const album = this.album();
    if (drawing !== null) forgetDeleted(drawing.drawn, album);
    return album.map((look) => ({
      picture: drawing === null ? NOTHING_SHOWN : this.pictureOf(look, drawing),
      words: lookWords(look),
    }));
  });

  /** Keeps the look shown in the album, or has the game refuse it where the album is full. */
  protected keep(): void {
    this.game.play({ kind: "keep" });
  }

  /** Puts a look kept on again, by its place in the album, and closes Looks. */
  protected wear(at: number): void {
    this.game.play({ kind: "wearKept", at });
    this.closed.emit();
  }

  /** Deletes a look kept, by its place in the album, once the player has said to. */
  protected delete(at: number): void {
    this.game.play({ kind: "deleteKept", at });
  }

  /** Returns a look's picture, drawn once, or a picture of nothing while the house's drawings it needs load, which it asks for. */
  private pictureOf(look: Look, { draw, drawn }: Drawing): string {
    const kept = drawn.get(look);
    if (kept !== undefined) return kept;
    const picture = draw(look);
    if (picture === null) {
      this.houseArt.need();
      return NOTHING_SHOWN;
    }
    drawn.set(look, picture);
    return picture;
  }
}

/** Lets go of the pictures drawn of looks the album keeps no more, so a look deleted holds on to no picture. */
function forgetDeleted(drawn: Map<Look, string>, album: readonly Look[]): void {
  for (const look of drawn.keys()) {
    if (!album.includes(look)) drawn.delete(look);
  }
}
