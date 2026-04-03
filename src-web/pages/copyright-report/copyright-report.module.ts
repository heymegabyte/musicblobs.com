import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';

import { CopyrightReportPage } from './copyright-report';
import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    CopyrightReportPage,
  ],
  imports: [
    IonicPageModule.forChild(CopyrightReportPage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ],
})
export class CopyrightReportPageModule {}
