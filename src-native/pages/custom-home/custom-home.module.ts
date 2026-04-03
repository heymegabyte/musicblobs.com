import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { CustomHomePage } from './custom-home';
import { ComponentsModule } from '../../components/components.module';
import { PipesModule } from '../../pipes/pipes.module';
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    CustomHomePage,
  ],
  imports: [
    IonicPageModule.forChild(CustomHomePage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ],
})
export class CustomHomePageModule {}
