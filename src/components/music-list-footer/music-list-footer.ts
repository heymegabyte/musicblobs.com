import { Component, Input } from "@angular/core";

import { MessagesProvider } from "../../providers/messages/messages";
import { ShareProvider } from "../../providers/share/share";

declare let window;

@Component({
  selector: "music-list-footer",
  templateUrl: "music-list-footer.html"
})
export class MusicListFooterComponent {
  @Input("isOtherUserFavorites") isOtherUserFavorites = false;
  channel: string = 'channel';
  year;
  window;

  constructor(private messages: MessagesProvider, public share: ShareProvider) {
    this.year = new Date().getFullYear();
    this.window = window;
    if (window.location.pathname.substring(0, 11) === '/favorites/') {
      this.channel = 'favorites';
    } else if (window.location.pathname.substring(0, 9) === '/history/') {
      this.channel = 'history';
    } else if (window.location.pathname.substring(0, 9) === '/uploads/') {
      this.channel = 'uploads';
    }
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
