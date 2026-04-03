import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnInit,
  OnDestroy
} from "@angular/core";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";
import { PushProvider } from "../../providers/push/push";

declare let $;

@Component({
  selector: "nav-buttons",
  templateUrl: "nav-buttons.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavButtonsComponent implements OnInit, OnDestroy {
  messages$;

  constructor(
    private cd: ChangeDetectorRef,
    public messages: MessagesProvider,
    public actionSheet: ActionSheetProvider,
    public authProvider: LoginProvider,
    public cast: CastProvider,
    private pushNotifications: PushProvider
  ) {}

  ngOnInit() {
    this.messages$ = this.messages.watchUpdateLoginMenu().subscribe(() => {
      this.refresh();
    });
  }

  refresh() {
    this.cd.markForCheck();
  }

  toggleCast() {
    this.pushNotifications.subscribeToTopic('caster');
    $("#google-cast").click();
  }

  toggleSearch() {
    this.messages.searchClicked();
    if (window.location.pathname.substring(0, 7) !== "/search") {
      this.messages.changePage({
        page: "search"
      });
    }
  }

  openLogin() {
    if(this.authProvider.signedIn) {
      this.authProvider.logout();
    } else {
      this.messages.openEmailLogin();
    }
  }

  ngOnDestroy() {
    if (this.messages$) this.messages$.unsubscribe();
  }
}
