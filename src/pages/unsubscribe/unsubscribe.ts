import { Component } from '@angular/core';
import { IonicPage } from 'ionic-angular';

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { CastProvider } from "../../providers/cast/cast";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";

declare let window;

@IonicPage({
  name: "unsubscribe",
  segment: "unsubscribe"
})
@Component({
  selector: 'page-unsubscribe',
  templateUrl: 'unsubscribe.html',
})
export class UnsubscribePage {

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private cast: CastProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider
  ) {
  }

  ionViewWillEnter() {
    window.removeWebSplash();
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
  }

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }

}
