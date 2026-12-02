import { Component } from "@angular/core";
import { FrontDoorComponent } from "../front_door/front_door.component";
import { VisitSheetsComponent } from "./visit_sheets.component";

/**
 * Holds the visits' cards, a chunk of their own loaded as the player first
 * nears a visit (`visitCardsOpening()`): the front door's card, where the
 * visits are chosen, and a visit's sheets.
 */
@Component({
  selector: "app-visit-cards",
  imports: [FrontDoorComponent, VisitSheetsComponent],
  template: `<app-front-door /><app-visit-sheets />`,
})
export class VisitCardsComponent {}
