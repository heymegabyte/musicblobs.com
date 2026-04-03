import { NgModule } from "@angular/core";
import { IonicPageModule } from "ionic-angular";

import { PrivacyPolicyPage } from "./privacy-policy";
import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [PrivacyPolicyPage],
  imports: [
    IonicPageModule.forChild(PrivacyPolicyPage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ]
})
export class PrivacyPolicyPageModule {}
