import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { UploadsPage } from './uploads';

import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    UploadsPage,
  ],
  imports: [
    ComponentsModule,
    PipesModule,
    IonicPageModule.forChild(UploadsPage),
    DirectivesModule
  ],
})
export class UploadsPageModule {}
