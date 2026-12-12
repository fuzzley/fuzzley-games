import "./styles/global.scss";
import { bootstrapApplication } from "@angular/platform-browser";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { appConfig } from "./app.config";
import { AppComponent } from "./component/app/app.component";

reloadOnStaleChunks();

bootstrapApplication(AppComponent, appConfig).catch((error: unknown) => {
  console.error(error);
});
