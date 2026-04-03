(window as any).global = window;
import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { FavoritesPage } from './favorites';
import { ComponentsModule } from '../../components/components.module';
import { PipesModule } from '../../pipes/pipes.module';
import { DragulaModule } from 'ng2-dragula';
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    FavoritesPage,
  ],
  imports: [
    IonicPageModule.forChild(FavoritesPage),
    ComponentsModule,
    PipesModule,
    DragulaModule,
    DirectivesModule
  ],
})
export class FavoritesPageModule {}
