import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { UnsubscribePage } from './unsubscribe';
import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    UnsubscribePage,
  ],
  imports: [
    IonicPageModule.forChild(UnsubscribePage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ],
})
export class UnsubscribePageModule {}
