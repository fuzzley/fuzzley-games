import { Component, computed, inject } from "@angular/core";
import { TileDragService } from "./tile_drag.service";

/**
 * Shows the picture of a tile's thing lifted to drag it onto the fuzzball
 * (C21), over the page, following the pointer, a little larger over the
 * fuzzball, then flying home to its tile where it isn't dropped there.
 *
 * It is decoration: the tile it was lifted from says what it is. It stands
 * last in the page, outside the shelves, which hold what they show inside
 * themselves, so it lies over the stage, the panel and the bar.
 */
@Component({
  selector: "app-lifted",
  templateUrl: "./lifted.component.html",
  styleUrl: "./lifted.component.scss",
})
export class LiftedComponent {
  private readonly drag = inject(TileDragService);

  /** The picture lifted, sized and placed with its middle on the pointer, or on its tile as it flies home, or null while none is. */
  protected readonly shown = computed(() => {
    const lifted = this.drag.lifted();
    if (lifted === null) return null;
    const { picture, width, height, x, y, over, homeMs } = lifted;
    return {
      picture,
      over: over || null,
      home: homeMs !== null,
      style: {
        width: `${String(width)}px`,
        height: `${String(height)}px`,
        translate: `${String(x - width / 2)}px ${String(y - height / 2)}px`,
        "--home-ms": `${String(homeMs ?? 0)}ms`,
      },
    };
  });
}
