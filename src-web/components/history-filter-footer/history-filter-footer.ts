import { Component, Input } from "@angular/core";

import { MessagesProvider } from "../../providers/messages/messages";
import { ShareProvider } from "../../providers/share/share";

declare let window;

@Component({
  selector: "history-filter-footer",
  templateUrl: "history-filter-footer.html"
})
export class HistoryFilterFooterComponent {
  @Input('tracksProdFourteen') tracksProdFourteen;
  year;
  window;

  constructor(
    private messages: MessagesProvider,
    public share: ShareProvider
  ) {
    this.year = new Date().getFullYear();
    this.window = window;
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

  reloadHistoryPage() {
    const historyUID = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    this.messages.changePage({
      page: "history",
      uid: historyUID
    });
  }
}
