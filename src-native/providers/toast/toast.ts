import { Injectable } from '@angular/core';
import { ToastController } from "ionic-angular";

// CordovaOnly
import { Toast } from '@ionic-native/toast';
// CordovaOnly

declare let window;

@Injectable()
export class ToastProvider {
  message;
  duration;
  position;
  showCloseButton;
  toastTime;

  constructor(
    // CordovaOnly
    private toastNative: Toast,
    // CordovaOnly
    private toastBrowser: ToastController
  ) {
  }

  create(options) {
    if (options.message) {
      this.message = options.message;
    } else {
      this.message = 'Thanks for using Music Blobs!';
    }
    if (options.duration) {
      this.duration = options.duration;
    } else {
      this.duration = 8000;
    }
    if (options.position) {
      this.position = options.position;
    } else {
      this.position = 'top';
    }
    if (options.showCloseButton) {
      this.showCloseButton = options.showCloseButton;
    } else {
      this.showCloseButton = true;
    }
    this.present();
  }

  present() {
    // BrowserOnly
    if (!window.cordova) {
      let toast = this.toastBrowser.create({
        message: this.message,
        duration: this.duration,
        position: this.position,
        showCloseButton: this.showCloseButton
      });
      toast.present();
      window.shiftToasts();
      setTimeout(() => {
        window.shiftToasts();
      }, this.duration + 50);
    }
    // BrowserOnly
    // CordovaOnly
    if (!!window.cordova) {
      if (window.nativeToast$) window.nativeToast$.unsubscribe();
      let options = window.defaultNativeToastOptions;
      options.duration = this.duration;
      options.position = 'center';
      window.nativeToast$ = this.toastNative.showWithOptions(Object.assign({ message: this.message }, options)).subscribe(
        () => {
          this.toastTime = new Date().getTime();
        }
      );
    }
    // CordovaOnly
  }

  // CordovaOnly
  hide() {
    this.toastNative.hide();
  }
  // CordovaOnly


}
