import { NgModule, ModuleWithProviders, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from 'ionic-angular';

import { AudioProvider } from './ionic-audio-providers';

@NgModule({
  imports: [CommonModule, IonicModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class IonicAudioModule {
  /**
   * Configures Ionic Audio to use either Cordova or HTML5 audio.
   * If no ```audioProvider``` is set it will automatically choose one based on the current environment
   */
  static forRoot(audioProviderFactory: any): ModuleWithProviders {
    return {
      ngModule: IonicAudioModule,
      providers: [
        { provide: AudioProvider, useFactory: audioProviderFactory }
      ]
    };
  }
}

export * from './ionic-audio-interfaces';
export * from './ionic-audio-providers';
export * from './ionic-audio-web-track';
export * from './ionic-audio-cordova-track';