import { NgModule } from '@angular/core';
import { IonicPageModule } from 'ionic-angular';
import { UserUploadsPage } from './user-uploads';

import { ComponentsModule } from "../../components/components.module";
import { PipesModule } from "../../pipes/pipes.module";
import { DirectivesModule } from "../../directives/directives.module";

@NgModule({
  declarations: [
    UserUploadsPage,
  ],
  imports: [
    ComponentsModule,
    PipesModule,
    IonicPageModule.forChild(UserUploadsPage),
    DirectivesModule
  ],
})
export class UserUploadsPageModule {}
