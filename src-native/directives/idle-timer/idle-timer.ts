import { Directive, OnDestroy, OnInit, NgZone } from "@angular/core";

// CordovaOnly
import { ToastProvider } from "../../providers/toast/toast";
// CordovaOnly

declare let $;
declare let window;

@Directive({
  selector: "[idle-timer]"
})
export class IdleTimerDirective implements OnInit, OnDestroy {
  idleTime: number = 0;
  idleTimer;
  isIdle: boolean = false;

  constructor(
    // CordovaOnly
    private toast: ToastProvider,
    // CordovaOnly
    private zone: NgZone
  ) { }

  ngOnInit() {
    this.zone.runOutsideAngular(() => {
      $(document).ready(() => {
        this.idleTimer = setInterval(() => {
          this.idleTime = this.idleTime + 1;
          window.idleTime = this.idleTime;
          if (this.idleTime === 3) {
            $(window).trigger("veryShortIdle");
          } else if (this.idleTime === 10) {
            $(window).trigger("shortIdle");
            this.isIdle = true;
          } else if (this.idleTime === 60 * 180) {
            $(window).trigger("longIdle");
            this.isIdle = true;
            setTimeout(() => {
              window.location.reload(false);
            }, 5000);
          }
        }, 1000); // 1 second
        $(document).bind(
          "mousedown keydown touchstart mousemove scroll click",
          (e) => {
            if(e.type === 'click') {
              window.noUserActivity = false;
            }
            if (window.nativeToast$) {
              // CordovaOnly
              this.toast.hide();
              // CordovaOnly
              window.nativeToast$.unsubscribe();
            }
            this.idleTime = 0;
            window.idleTime = this.idleTime;
            if (this.isIdle) {
              this.isIdle = false;
              $(window).trigger("wakeUp");
            }
          }
        );
      });
    });
  }

  ngOnDestroy() {
    clearInterval(this.idleTimer);
  }
}
