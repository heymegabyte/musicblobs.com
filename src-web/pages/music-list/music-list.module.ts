import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { MusicListPage } from './music-list';
import { ComponentsModule } from '../../components/components.module';
import { PipesModule } from '../../pipes/pipes.module';
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    MusicListPage,
  ],
  imports: [
    IonicPageModule.forChild(MusicListPage),
    ComponentsModule,
    PipesModule,
    DirectivesModule
  ]
})
export class MusicListPageModule {}
