import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { CopyrightPage } from './copyright';
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    CopyrightPage,
  ],
  imports: [
    IonicPageModule.forChild(CopyrightPage),
    DirectivesModule
  ],
})
export class CopyrightPageModule {}
