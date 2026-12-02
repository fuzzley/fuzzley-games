import { Component } from "@angular/core";
import { FrontDoorComponent } from "../front_door/front_door.component";

/**
 * Holds the visits' cards, a chunk of their own loaded as the player first
 * nears a visit (`visitCardsOpening()`): the front door's card, where the
 * visits are chosen.
 */
@Component({
  selector: "app-visit-cards",
  imports: [FrontDoorComponent],
  template: `<app-front-door />`,
})
export class VisitCardsComponent {}
