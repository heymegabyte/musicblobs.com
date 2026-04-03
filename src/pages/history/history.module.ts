import { NgModule } from "@angular/core";
import { IonicPageModule } from "ionic-angular";
import { HistoryPage } from "./history";
import { ComponentsModule } from "../../components/components.module";
import { DirectivesModule } from "../../directives/directives.module";
import { PipesModule } from "../../pipes/pipes.module";

@NgModule({
  declarations: [HistoryPage],
  imports: [
    IonicPageModule.forChild(HistoryPage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ]
})
export class HistoryPageModule {}
