import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { VisualizerPage } from './visualizer';
import { ComponentsModule } from '../../components/components.module';
import { PipesModule } from '../../pipes/pipes.module';
import { DirectivesModule } from '../../directives/directives.module';
import { SwiperModule } from 'ngx-swiper-wrapper';


@NgModule({
  declarations: [
    VisualizerPage,
  ],
  imports: [
    IonicPageModule.forChild(VisualizerPage),
    ComponentsModule,
    PipesModule,
    DirectivesModule,
    SwiperModule
  ],
})
export class VisualizerPageModule { }
