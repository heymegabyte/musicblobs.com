// https://coryrylan.com/blog/creating-a-custom-debounce-click-directive-in-angular

import { Directive, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { throttleTime } from 'rxjs/operators';
import { Platform } from "ionic-angular";

// CordovaOnly
import { DeviceFeedback } from '@ionic-native/device-feedback';
// CordovaOnly

declare let window;

@Directive({
  selector: '[appDebounceClick]' // Attribute selector
})
export class DebounceClickDirective implements OnInit, OnDestroy {
  @Input() throttleTime = 500;
  @Input() stopPropagation = false;
  @Input() preventDefault = false;
  @Input() disableHaptic = false;
  @Input() delayClick = 0;
  @Output() debounceClick = new EventEmitter();
  private clicks = new Subject();
  private subscription: Subscription;

  constructor(
    // CordovaOnly
    private deviceFeedback: DeviceFeedback,
    // CordovaOnly
    private platform: Platform) { }

  ngOnInit() {
    this.subscription = this.clicks.pipe(
      throttleTime(this.throttleTime)
    ).subscribe(e => {
      // CordovaOnly
      if (!!window.cordova && this.platform.is("android") && !this.disableHaptic) {
        this.deviceFeedback.haptic(1);
      }
      // CordovaOnly
      setTimeout(() => {
        this.debounceClick.emit(e);
      }, this.delayClick);
    });
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  @HostListener('click', ['$event'])
  clickEvent(event) {
    window.automatedClickFix = false;
    window.noUserActivity = false;
    if (this.stopPropagation) {
      event.stopPropagation();
    }
    if (this.preventDefault) {
      event.preventDefault();
    }
    this.clicks.next(event);
  }
}
