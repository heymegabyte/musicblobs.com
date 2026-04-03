import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LoginProvider } from "../../providers/login/login";

@Component({
  selector: 'notify-panel',
  templateUrl: 'notify-panel.html'
})
export class NotifyPanelComponent {
  @Input("notifyTitle") title;
  @Input("notifyIcon") icon;
  @Input("notifyMessage") message;
  @Input("messageId") messageId;
  @Output("onDismiss") dismiss = new EventEmitter<any>();
  isExitting: boolean = false;

  constructor(private authProvider: LoginProvider) {
  }

  closeNotification() {
    this.isExitting = true;
    if(this.messageId) {
      this.authProvider.dismissMessagePermanently(this.messageId);
    }
    setTimeout(() => {
      this.dismiss.emit();
    }, 667);
  }

}
