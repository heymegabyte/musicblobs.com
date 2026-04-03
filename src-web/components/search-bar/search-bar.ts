import {
  Component,
  EventEmitter,
  Output,
  Input,
  ViewChild,
  OnInit,
  OnDestroy
} from "@angular/core";
import { Searchbar } from "ionic-angular";

import { MessagesProvider } from "../../providers/messages/messages";

declare let $;
declare let window;

@Component({
  selector: "search-bar",
  templateUrl: "search-bar.html"
})
export class SearchBarComponent implements OnInit, OnDestroy {
  @Input("searchQuery") inputSearchQuery;
  @ViewChild("searchbar") searchbar: Searchbar;
  @Output() showing = new EventEmitter<boolean>(false);
  delayedDisplayNone: boolean = false;
  delayedTimer;
  isShowing: boolean = false;
  ready: boolean = false;
  hasFocus: boolean;
  focusChecks: number = 0;
  searchClicked$;
  $html;
  searchQuery;

  constructor(private messages: MessagesProvider) { }

  ngOnInit() {
    this.$html = $("html");
    this.searchClicked$ = this.messages.watchSearchClicked().subscribe(() => {
      this.ready = true;
      this.isShowing = !this.isShowing;
      this.showing.emit(this.isShowing);
      if (this.isShowing) {
        this.focusLoop(1);
      } else {
        this.delayedDisplayNone = true;
        clearTimeout(this.delayedTimer);
        this.delayedTimer = setTimeout(() => {
          this.delayedDisplayNone = false;
        }, 333);
      }
    });
  }

  focusLoop(x) {
    setTimeout(() => {
      if ($('#password-background').length === 0 && $('#email-login-background').length === 0) {
        if (window.shouldAutoFocusOnInputs) this.searchbar.setFocus();
        if (!this.hasFocus && this.focusChecks < 5) {
          this.focusChecks++;
          this.focusLoop(x + 333);
        }
      }
    }, x);
  }

  onInput(event) {
    if (event.target.value !== undefined) {
      this.messages.newSearchQuery(event.target.value);
    } else {
      this.messages.newSearchQuery("");
    }
  }

  onCancel(event) { }

  ngDoCheck() {
    if (this.searchQuery !== this.inputSearchQuery) {
      this.searchQuery = this.inputSearchQuery;
      setTimeout(() => {
        this.messages.newSearchQuery(this.searchQuery);
      }, 500);
    }
  }

  ngOnDestroy() {
    if (this.searchClicked$) this.searchClicked$.unsubscribe();
  }
}
