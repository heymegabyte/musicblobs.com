import { Component } from "@angular/core";
import { IonicPage } from "ionic-angular";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";

declare let window;

@IonicPage({
  name: "terms-of-service",
  segment: "terms-of-service"
})
@Component({
  selector: "page-terms-of-service",
  templateUrl: "terms-of-service.html"
})
export class TermsOfServicePage {
  constructor(
    public audioPlayer: AudioPlayerProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider,
    public cast: CastProvider
  ) { }

  ionViewWillEnter() {
    window.removeWebSplash();
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
  }

  changePage(page) {
    if (page === 'home') {
      window.open('https://megabyte.space', '_blank');
    } else {
      this.messages.changePage({
        page: page
      });
    }
  }
}
