import { Directive, HostListener } from "@angular/core";

declare let $: any;

export enum KEY_CODE {
  RIGHT_ARROW = 39,
  LEFT_ARROW = 37,
  UP_ARROW = 38,
  DOWN_ARROW = 40,
  ENTER = 13,
  SPACE = 32,
  ESCAPE = 27
}

@Directive({
  selector: "[app-keyboard]" // Attribute selector
})
export class AppKeyboardDirective {
  constructor() { }

  @HostListener("window:keydown", ["$event"])
  keyEvent(event: KeyboardEvent) {
    switch (event.keyCode) {
      case KEY_CODE.ESCAPE:
        $("#hash-logo").click();
        break;
    }
  }
}
