import { Component } from "@angular/core";
import { IonicPage } from "ionic-angular";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";

declare let window;

@IonicPage({
  name: "privacy-policy",
  segment: "privacy-policy"
})
@Component({
  selector: "page-privacy-policy",
  templateUrl: "privacy-policy.html"
})
export class PrivacyPolicyPage {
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
    this.messages.changePage({
      page: page
    });
  }
}
