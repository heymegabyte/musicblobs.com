import { NgModule } from "@angular/core";
import { IonicPageModule } from "ionic-angular";

import { TermsOfServicePage } from "./terms-of-service";
import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [TermsOfServicePage],
  imports: [
    IonicPageModule.forChild(TermsOfServicePage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ]
})
export class TermsOfServicePageModule {}
