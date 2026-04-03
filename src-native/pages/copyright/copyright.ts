import { Component } from "@angular/core";
import { IonicPage } from "ionic-angular";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";
import { LoginProvider } from "../../providers/login/login";
import { ToastProvider } from "../../providers/toast/toast";

declare let window;

@IonicPage({
  name: "copyright",
  segment: "copyright"
})
@Component({
  selector: "page-copyright",
  templateUrl: "copyright.html"
})
export class CopyrightPage {
  constructor(
    public audioPlayer: AudioPlayerProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider,
    public cast: CastProvider,
    private authProvider: LoginProvider,
    private toast: ToastProvider
  ) { }

  ionViewWillEnter() {
    window.removeWebSplash();
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
  }

  openDMCALink() {
    window.open("https://dmca.copyright.gov/osp/publish/history.html?search=musicblobs.com&id=2973dc8693b960b8bdfb984dba0e7629", "_blank");
  }

  contactAgent() {
    if (this.authProvider.signedIn) {
      this.messages.openContactForm('dmca');
    } else {
      this.toast.create({
        message: "You need to be logged in to file a claim."
      });
      this.messages.openEmailLogin();
    }
  }

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }
}
