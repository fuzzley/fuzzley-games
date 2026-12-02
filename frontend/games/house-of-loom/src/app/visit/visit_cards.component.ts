import { Component } from "@angular/core";
import { FrontDoorComponent } from "../front_door/front_door.component";
import { VisitArrivalSheetComponent } from "./visit_arrival_sheet.component";
import { VisitResultSheetComponent } from "./visit_result_sheet.component";

/**
 * Holds the visits' cards, a chunk of their own loaded as the player first
 * nears a visit (`visitCardsOpening()`): the front door's card, where the
 * visits are chosen, the sheet a visit arrives with, and the sheet its
 * Done brings.
 */
@Component({
  selector: "app-visit-cards",
  imports: [
    FrontDoorComponent,
    VisitArrivalSheetComponent,
    VisitResultSheetComponent,
  ],
  template: `<app-front-door /><app-visit-arrival-sheet /><app-visit-result-sheet />`,
})
export class VisitCardsComponent {}
