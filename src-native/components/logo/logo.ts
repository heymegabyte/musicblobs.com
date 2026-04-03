import { Component, ChangeDetectionStrategy } from "@angular/core";

import { MessagesProvider } from "../../providers/messages/messages";
import { ToastProvider } from "../../providers/toast/toast";

declare let window;
declare let $;

@Component({
  selector: "logo",
  templateUrl: "logo.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LogoComponent {
  textLogo;
  hashLogo;

  constructor(private messages: MessagesProvider, private toast: ToastProvider) {
    this.hashLogo = $("#splash-hash-logo").html();
    this.textLogo = $("#splash-text-logo").html();
  }

  goHome() {
    if (window.location.pathname !== "/home") {
      this.messages.changePage({
        page: "home"
      });
    } else {
      if(!!window.cordova) {
        this.toast.create({
          message: "You're already on the home page. You can refresh the page by changing pages."
        })
      }
    }
  }
}
