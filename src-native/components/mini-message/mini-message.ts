import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'mini-message',
  templateUrl: 'mini-message.html'
})
export class MiniMessageComponent {
  @Input('title') title;
  @Input('icon') icon;
  @Input('iconBackgroundColor') iconBackgroundColor;
  @Input('text') text;
  @Output('destroyMe') destroyMe = new EventEmitter<any>();
  flipOutX: boolean = false;

  constructor() {
  }

  destroyElement() {
    this.flipOutX = true;
    setTimeout(() => {
      this.destroyMe.emit(true);
    }, 667);
  }

}
