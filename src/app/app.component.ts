import { Component, ViewChild, OnInit, ChangeDetectorRef } from "@angular/core";
import {
  Nav,
  Platform,
  MenuController,
  AlertController
} from "ionic-angular";

import { AngularFireAuth } from "@angular/fire/auth";
import { Subscription } from "rxjs";
import * as firebase from "firebase/app";
// CordovaOnly
import { StatusBar } from "@ionic-native/status-bar";
import { InAppBrowser } from "@ionic-native/in-app-browser";
import { AppAvailability } from "@ionic-native/app-availability";
import { DeviceFeedback } from '@ionic-native/device-feedback';
import { BackgroundMode } from '@ionic-native/background-mode';
import { Deeplinks } from '@ionic-native/deeplinks';
import { CopyrightPage } from "../pages/copyright/copyright";
import { CopyrightReportPage } from "../pages/copyright-report/copyright-report";
import { CustomHomePage } from "../pages/custom-home/custom-home";
import { FavoritesPage } from "../pages/favorites/favorites";
import { HistoryPage } from "../pages/history/history";
import { HomePage } from "../pages/home/home";
import { MusicListPage } from "../pages/music-list/music-list";
import { PrivacyPolicyPage } from "../pages/privacy-policy/privacy-policy";
import { SearchPage } from "../pages/search/search";
import { SettingsPage } from "../pages/settings/settings";
import { TermsOfServicePage } from "../pages/terms-of-service/terms-of-service";
import { UnsubscribePage } from "../pages/unsubscribe/unsubscribe";
import { UploadsPage } from "../pages/uploads/uploads";
import { UserUploadsPage } from "../pages/user-uploads/user-uploads";
import { VisualizerPage } from "../pages/visualizer/visualizer";
import { HeaderColor } from '@ionic-native/header-color';
import { SplashScreen } from '@ionic-native/splash-screen';
// CordovaOnly

import { AngularFirestore } from '@angular/fire/firestore';

import { ToastProvider } from "../providers/toast/toast";
import { FirebaseMusicProvider } from "../providers/firebase-music/firebase-music";
import { AudioPlayerProvider } from "../providers/audio-player/audio-player";
import { ActionSheetProvider } from "../providers/action-sheet/action-sheet";
import { MessagesProvider } from "../providers/messages/messages";
import { TrackingProvider } from "../providers/tracking/tracking";
import { CHANNELS } from "../constants/channels";
import { CastProvider } from "../providers/cast/cast";
import { ShareProvider } from "../providers/share/share";
import { LoginProvider } from "../providers/login/login";

declare let window;
declare let navigator;
declare let $;
declare let fontSpy;
declare let BroadcastChannel;

if (
  typeof window.orientation !== 'undefined'
) {
  window.isProbablyMobile = true;
}

window.noUserActivity = true;
window.defaultNativeToastOptions = {
  duration: 8000,
  position: "top",
  styling: {
    opacity: 0.85, // 0.0 (transparent) to 1.0 (opaque). Default 0.8
    backgroundColor: '#000000', // make sure you use #RRGGBB. Default #333333
    textColor: '#FFFFFF', // Ditto. Default #FFFFFF
    textSize: 15, // Default is approx. 13.
    cornerRadius: 50, // minimum is 0 (square). iOS default 20, Android default 100
    horizontalPadding: 43, // iOS default 16, Android default 50
    verticalPadding: 24 // iOS default 12, Android default 30
  }
}

if ('ontouchstart' in document.documentElement || !!window.cordova) {
  window.shouldAutoFocusOnInputs = false;
} else {
  window.shouldAutoFocusOnInputs = true;
}
$.ajaxSetup({
  cache: true
});
window.inAppBrowserOptions = {
  location: 'no',
  zoom: 'no',
  hardwareback: 'no',
  hidenavigationbuttons: 'yes',
  hideurlbar: 'yes'
}
window.splashRemoved = false;
window.removeWebSplash = function () {
  window.headerSegment = $("#header-segment");
  $("head").append(
    "<style> #header-segment {padding-right: " +
    ($(".ion-page ion-content").width() - $("#inner-segment").width()) +
    "px !important;}</style>"
  );
  if (!window.splashRemoved) {
    fontSpy("Montserrat", {
      glyphs: "\ue81a\ue82d\ue823",
      success: function () {
        window.splashRemoved = true;
        const splash = $("#web-splash");
        splash.addClass("animated fadeOut");
        setTimeout(() => {
          splash.remove();
        }, 3000);
      },
      failure: function () {
        console.error("Font failed to load");
        window.splashRemoved = true;
        const splash = $("#web-splash");
        splash.addClass("animated fadeOut");
        setTimeout(() => {
          splash.remove();
        }, 3000);
      }
    });
  }
};
window.toastsRunning = 0;
window.shiftToasts = function () {
  let toasts = [];
  let totalHeight = 0;
  let index = 0;
  window.toastsRunning++;
  setTimeout(() => {
    const elements = $("ion-toast > .toast-wrapper");
    elements.each(function () {
      const currHeight = $(this).height();
      totalHeight += currHeight;
      toasts.push({
        height: currHeight,
        selector: $(this),
        totalHeight: totalHeight,
        index: elements.length - 1 - index
      });
      index++;
    });
    for (let toast of toasts) {
      const translate = totalHeight - toast.totalHeight + 5 * toast.index;
      toast.selector.css("transform", "translateY(" + translate + "px)");
    }
    setTimeout(() => {
      window.toastsRunning--;
    }, window.toastsRunning * 3000);
  }, window.toastsRunning * 500);
};

window.allowPlayerUpdate = true;

if (window.innerWidth < 401) {
  window.virtScrollItemHeight = 60;
} else if (window.innerWidth < 501) {
  window.virtScrollItemHeight = 70;
} else {
  window.virtScrollItemHeight = 80;
}

async function supportsWebp() {
  if (!self.createImageBitmap) return false;

  const webpData =
    "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=";
  const blob = await fetch(webpData).then(r => r.blob());
  return createImageBitmap(blob).then(() => true, () => false);
}

(async () => {
  if (await supportsWebp()) {
    window.webpSupported = true;
  } else {
    window.webpSupported = false;
  }
})();

function getScrollbarWidth() {
  var outer = document.createElement("div");
  outer.style.visibility = "hidden";
  outer.style.width = "100px";
  outer.style.msOverflowStyle = "scrollbar"; // needed for WinJS apps

  document.body.appendChild(outer);

  var widthNoScroll = outer.offsetWidth;
  // force scrollbars
  outer.style.overflow = "scroll";

  // add innerdiv
  var inner = document.createElement("div");
  inner.style.width = "100%";
  outer.appendChild(inner);

  var widthWithScroll = inner.offsetWidth;

  // remove divs
  outer.parentNode.removeChild(outer);

  return widthNoScroll - widthWithScroll;
}

window.scrollbarWidth = getScrollbarWidth();
window.favoritesMap = {};

@Component({
  templateUrl: "app.html"
})
export class MyApp implements OnInit {
  @ViewChild(Nav) nav: Nav;
  @ViewChild("meter") meter;
  rootPage: any = "home";
  channels;
  changePageSubscription: Subscription;
  hideHearts: boolean = false;
  hideHeartsOnMobile: boolean = true;
  alreadyBroadcastedFinish: boolean = false;
  currentSlug: string = "home";
  menuClicked: boolean = false;
  isViz: boolean = false;
  hideMenuAnim: boolean = false;
  xed: boolean = false;
  makeFull: boolean = false;
  makeZ: boolean = false;
  year;
  persistance: boolean = false;
  _isViz;
  _volumeScreen;
  shuffle: any = false;
  volumeScreenActive: boolean = false;
  muted: boolean = false;
  volumeAction: string = "play";
  volumeContainerActive = false;
  isAndroid: boolean = false;
  isIOS: boolean = false;
  appBannerMessage: string = "";
  swoopOut: boolean = false;
  showBanner: boolean = false;
  segment = "latest";
  sortByIcon;
  sortByText;
  emailLoginFadeIn: boolean = true;
  emailLoginActive: boolean = false;
  openEmailSubscription;
  passwordResetActive = false;
  passwordResetFadeIn = false;
  _volumeContainer;
  missingUsernameActive: boolean = false;
  missingUsernameFadeIn: boolean = true;
  missingUsernameRequestedData;
  settingsEmailLoginFadeIn: boolean = true;
  settingsEmailLoginActive: boolean = false;
  settingsPhoneLoginFadeIn: boolean = true;
  settingsPhoneLoginActive: boolean = false;
  openAvatarCropperFadeIn: boolean = true;
  openAvatarCropperActive: boolean = false;
  submitLinkActive: boolean = false;
  submitLinkFadeIn: boolean = true;
  songMetaFadeIn: boolean = true;
  songMetaActive: boolean = false;
  uploadTrackFadeIn: boolean = true;
  uploadTrackActive: boolean = false;
  songMetaTrack;
  automatedClickFix: boolean = false;
  submitLinkData;

  errorMessages = {
    "auth/expired-action-code":
      "The link you used to confirm your e-mail address is expired. We just resent you another verification e-mail. It will arrive shortly.",
    "auth/invalid-action-code":
      "The link you used to confirm your e-mail address is invalid. It may be malformed or has already been used.",
    "auth/user-disabled":
      "The account associated with the confirmation link you used has been disabled. Try contacting support for further help.",
    "auth/user-not-found":
      "There is no user associated with the confirmation link you used. The account may have been deleted due to a long period of inactivity.",
    "unknown-error":
      "An unknown error occurred while attempting to confirm your e-mail address. The issue has been reported to our technical support team."
  };

  constructor(
    public cast: CastProvider,
    public tracking: TrackingProvider,
    public messages: MessagesProvider,
    public actionSheet: ActionSheetProvider,
    public platform: Platform,
    private afAuth: AngularFireAuth,
    public authProvider: LoginProvider,
    private toast: ToastProvider,
    music: FirebaseMusicProvider,
    public audioPlayer: AudioPlayerProvider,
    public db: AngularFirestore,
    //private db: AngularFirestore,
    private cd: ChangeDetectorRef,
    public menuCtrl: MenuController,
    private alert: AlertController,
    private shareProvider: ShareProvider,
    // CordovaOnly
    public feedback: DeviceFeedback,
    private deeplinks: Deeplinks,
    private splash: SplashScreen,
    private backgroundMode: BackgroundMode,
    public statusBar: StatusBar,
    private iab: InAppBrowser,
    private appAvailability: AppAvailability,
    private headerColor: HeaderColor
    // CordovaOnly
  ) {
    this.db.firestore.settings({ timestampsInSnapshots: true });
    /*this.db.firestore
      .enablePersistence()
      .then(() => {
        this.persistance = true;
      })
      .catch(error => {
        console.warn(
          "App might not work - only one tab is allowed open at a time."
        );
        console.error(error);
      });*/
    this.year = new Date().getFullYear();
  }

  closeSettingsEmailLogin() {
    setTimeout(() => {
      window.pageToOpenAfterLogin = "";
    }, 30000);
    this.settingsEmailLoginFadeIn = false;
    $("#email-login-background").unbind("click.settingse");
    setTimeout(() => {
      this.settingsEmailLoginActive = false;
      this.settingsEmailLoginFadeIn = true;
    }, 667);
  }

  closeAvatarCropper() {
    this.openAvatarCropperFadeIn = false;
    $("#email-login-background").unbind("click.avatarcrop");
    setTimeout(() => {
      this.openAvatarCropperActive = false;
      this.openAvatarCropperFadeIn = true;
    }, 667);
  }

  closeSongMeta() {
    this.songMetaFadeIn = false;
    $("#email-login-background").unbind("click.songmeta");
    setTimeout(() => {
      this.songMetaActive = false;
      this.songMetaFadeIn = true;
    }, 667);
  }

  closeSettingsPhoneLogin() {
    this.settingsPhoneLoginFadeIn = false;
    $("#email-login-background").unbind("click.settingsphone");
    setTimeout(() => {
      this.settingsPhoneLoginActive = false;
      this.settingsPhoneLoginFadeIn = true;
      this.messages.updateSettingsProviders();
    }, 667);
  }

  closeSubmitLink() {
    this.submitLinkFadeIn = false;
    $('#email-login-background').unbind('click.submitlink');
    setTimeout(() => {
      this.submitLinkFadeIn = true;
      this.submitLinkActive = false;
      this.submitLinkData = null;
    }, 667);
  }

  closeUploadTrack() {
    this.uploadTrackFadeIn = false;
    $("#email-login-background").unbind("click.uploadtrack");
    setTimeout(() => {
      this.uploadTrackActive = false;
      this.uploadTrackFadeIn = true;
    }, 667);
  }

  isSoundCloudLink(link) {
    if (link.substring(0, 'https://soundcloud.com'.length) === 'https://soundcloud.com') {
      return true;
    } else {
      return false;
    }
  }

  getChannelLink(channel) {
    if (channel.slug === "popular") {
      return "https://musicblobs.com/chart/hypem/" + channel.slug;
    } else if (channel.slug === "home") {
      return "https://musicblobs.com/home";
    } else if (channel.slug === "uploads") {
      return "https://musicblobs.com/uploads";
    } else {
      return "https://musicblobs.com/chart/soundcloud/" + channel.slug;
    }
  }

  ngOnInit() {
    if (localStorage.getItem('swipeReminderTime') === null) {
      setTimeout(() => {
        localStorage.setItem('swipeReminderTime', new Date().getTime().toString());
        this.toast.create({
          message: "Swipe right or left on a song for more options."
        })
      }, 15000);
    }
    window.getView = () => {
      return this.nav.getActive().name;
    }
    window.openLink = (url) => {
      this.openLink(url);
    };
    // CordovaOnly
    if (!!window.cordova) {
      window.openSystem = window.open;
      delete window.open;
      window.open = (x) => {
        window.iab = this.iab.create(x, '_iab', window.inAppBrowserOptions);
      }
    }
    this.messages.watchOpenAppLink().subscribe(() => {
      this.openAppLink();
    });
    // CordovaOnly
    this.messages.watchUploadTrack().subscribe(() => {
      this.uploadTrackActive = true;
      setTimeout(() => {
        $("#email-login-background").bind("click.uploadtrack", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
          } else {
            this.closeUploadTrack();
          }
        });
      }, 500);
    });
    this.messages.watchOpenAvatarCropper().subscribe(() => {
      this.openAvatarCropperActive = true;
      setTimeout(() => {
        $("#email-login-background").bind("click.avatarcrop", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
            //
          } else {
            this.closeAvatarCropper();
          }
        });
      }, 500);
    });
    this.messages.watchSongMeta().subscribe(track => {
      this.songMetaActive = true;
      this.songMetaTrack = track;
      setTimeout(() => {
        $("#email-login-background").bind("click.songmeta", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
            //
          } else {
            this.closeSongMeta();
          }
        });
      }, 500);
    });
    this.messages.watchOpenContactForm().subscribe(data => {
      this.db.collection("users").doc(this.authProvider.uid).update({
        dmca: true
      }).catch(e => {
        console.error('app.component.ts 463', e);
      });
      //this.songMetaActive = true;
      //this.songMetaTrack = track;
      this.messages.changePage({
        page: "copyright-report"
      });
    });
    this.messages.watchOpenSettingsEmailLogin().subscribe(() => {
      this.settingsEmailLoginActive = true;
      setTimeout(() => {
        $("#email-login-background").bind("click.settingse", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
            //
          } else {
            this.closeSettingsEmailLogin();
          }
        });
      }, 500);
    });
    this.messages.watchSubmitLink().subscribe((data) => {
      this.submitLinkActive = true;
      this.submitLinkData = data;
      setTimeout(() => {
        $("#email-login-background").bind("click.submitlink", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
            //
          } else {
            this.closeSubmitLink();
          }
        });
      }, 500);
    });
    this.messages.watchOpenSettingsPhoneLogin().subscribe(() => {
      this.settingsPhoneLoginActive = true;
      setTimeout(() => {
        $("#email-login-background").bind("click.settingsphone", e => {
          if ($(e.target).closest("#email-login-container").length > 0) {
            //
          } else {
            this.closeSettingsPhoneLogin();
          }
        });
      }, 500);
    });
    if (window.firebaseCustomAuth) {
      if (window.firebaseCustomAuth.mode === "resetPassword") {
        this.passwordResetActive = true;
        this.passwordResetFadeIn = true;
        setTimeout(() => {
          $("#password-background").bind("click.passwordreset", e => {
            if ($(e.target).closest("#password-container").length > 0) {
              //
            } else {
              this.passwordResetFadeIn = false;
              $("#password-background").unbind("click.passwordreset");
              setTimeout(() => {
                this.passwordResetActive = false;
                this.passwordResetFadeIn = true;
              }, 667);
            }
          });
        }, 500);
      } else if (window.firebaseCustomAuth.mode === "verifyEmail") {
        this.afAuth.auth
          .applyActionCode(window.firebaseCustomAuth.oobCode)
          .then(() => {
            this.toast.create({
              message:
                "Your e-mail address was successfully verified. Happy music hunting!",
              duration: 11000,
              position: "top",
              showCloseButton: true
            });
          })
          .catch(e => {
            const errorCode = e.code;
            if (this.errorMessages.hasOwnProperty(errorCode)) {
              this.toast.create({
                message: this.errorMessages[errorCode],
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
            } else {
              this.toast.create({
                message: this.errorMessages["unknown-error"],
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
              console.error(
                "Error applying action code for e-mail verification",
                e
              );
            }
          });
      }
    }
    // BrowserOnly
    const ua = navigator.userAgent.toLowerCase();
    this.isAndroid = ua.indexOf("android") > -1;
    this.isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    if (this.isIOS) {
      let iosSucks = this.alert.create({
        title: "We Don't Support Apple",
        message: 'It looks like you\'re using iOS. We currently don\'t support iOS. Things may not work as expected.',
        buttons: [
          {
            text: "Ok",
            handler: () => {

            }
          }
        ]
      });
      iosSucks.present();
    }
    // BrowserOnly
    // CordovaOnly
    if (this.platform.is('ios')) {
      this.isIOS = true;
    } else if (this.platform.is('android')) {
      this.isAndroid = true;
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      setTimeout(() => {
        if (
          (new Date().getTime() -
            parseInt(localStorage.getItem("appBannerCloseTime")) >
            604800000 || isNaN(parseInt(localStorage.getItem("appBannerCloseTime")))) &&
          (this.isIOS || this.isAndroid)
        ) {
          this.showAppBanner();
        }
      }, 6900);
    }
    // BrowserOnly
    window.enableAllAnimations = true;
    window.hideHearts = this.hideHearts;
    window.hideHeartsOnMobile = this.hideHeartsOnMobile;
    if ("BroadcastChannel" in self) {
      const updatesChannel = new BroadcastChannel("app-update");
      updatesChannel.addEventListener("message", async event => {
        const { cacheName, updatedUrl } = event.data.payload;
        const cache = await caches.open(cacheName);
        const updatedResponse = await cache.match(updatedUrl);
        const updatedText = await updatedResponse.text();
        console.log("------updatesChannel-----");
        console.log(cacheName);
        console.log(updatedUrl);
        console.log(cache);
        console.log(updatedResponse);
        console.log(updatedText);
      });
    }
    if (window.location.pathname.substring(0, 11) !== "/visualizer") {
      $("ion-footer").css("opacity", 1);
    }
    window.favoriteType = {};
    this.initializeApp();
    this.channels = CHANNELS.LIST;
    this.openEmailSubscription = this.messages
      .watchOpenEmailLogin()
      .subscribe(() => {
        this.emailLoginActive = true;
        setTimeout(() => {
          $("#email-login-background").bind("click.email", e => {
            if ($(e.target).closest("#email-login-container").length > 0) {
              return false;
            } else {
              this.closeEmailLogin();
            }
          });
        }, 500);
      });
    this.messages.watchMissingUsername().subscribe(data => {
      setTimeout(() => {
        if (!firebase.auth().currentUser.isAnonymous) {
          this.missingUsernameActive = true;
          this.missingUsernameRequestedData = data;
          this.missingUsernameFadeIn = true;
          setTimeout(() => {
            $("#missing-username-background").bind("click.username", e => {
              if ($(e.target).closest("#missing-username-container").length > 0) {
                return false;
              } else {
                this.closeMissingUsername();
              }
            });
          }, 500);
        }
      }, 5000);
    });
    this.changePageSubscription = this.messages
      .watchChangePageRequests()
      .subscribe(message => {
        $("html").removeClass("sticky-bar");
        if (message.page === 'copyright-report') {
          this.nav.setRoot(
            "copyright-report",
            {},
            {
              animate: true,
              direction: "forward"
            }
          );
        } else if (
          message.page === "favorites" ||
          message.page === "history" ||
          message.page === "user-uploads"
        ) {
          this.nav.setRoot(
            message.page,
            {
              uid: message.uid
            },
            {
              animate: true,
              direction: "back",
              animation: "ios-transition"
            }
          );
        } else if (message.page === "home") {
          this.nav.setRoot(
            message.page,
            {},
            {
              animate: true,
              animation: "wp-transition",
              direction: "back"
            }
          );
        } else if (message.page === "visualizer") {
          if ($("ion-split-pane").hasClass("split-pane-visible")) {
            window.changingToViz = true;
            setTimeout(() => {
              window.changingToViz = false;
            }, 3000);
          }
          if (this.splitPane()) {
            this.closeChannels();
            setTimeout(() => {
              this.cd.detectChanges();
              if (!message.song) {
                this.nav.setRoot(
                  message.page,
                  {
                    song: this.audioPlayer.trackData.id
                  },
                  {
                    animate: true,
                    animation: "wp-transition",
                    direction: "forward"
                  }
                );
              } else {
                this.nav.setRoot(
                  message.page,
                  {
                    song: message.song
                  },
                  {
                    animate: true,
                    animation: "wp-transition",
                    direction: "forward"
                  }
                );
              }
            }, 450);
            this._isViz = setTimeout(() => {
              this.isViz = true;
            }, 2400);
          } else {
            setTimeout(() => {
              this.nav.setRoot(
                message.page,
                {
                  song: this.audioPlayer.trackData.id
                },
                {
                  animate: true,
                  animation: "wp-transition",
                  direction: "forward"
                }
              );
            }, 140);
            this._isViz = setTimeout(() => {
              this.isViz = true;
            }, 2400);
          }
        } else if (message.page === "search") {
          let term, autoplay;
          if (message.term) {
            term = message.term;
          } else {
            term = 'query';
          }
          if (message.autoplay) {
            autoplay = true;
          } else {
            autoplay = false;
          }
          this.nav.setRoot(
            message.page,
            {
              term: term,
              autoplay: autoplay
            },
            {
              animate: true,
              direction: "forward"
            }
          );
        } else if (
          message.page === "privacy-policy" ||
          message.page === "terms-of-service" ||
          message.page === "contact" ||
          message.page === "copyright" ||
          message.page === "settings"
        ) {
          this.nav.setRoot(
            message.page,
            {},
            {
              animate: true,
              direction: "forward"
            }
          );
        } else if (message.page === "customhome") {
          this.nav.setRoot(
            message.page,
            {
              uid: message.uid
            },
            {
              animate: true,
              direction: "back",
              animation: "ios-transition"
            }
          );
        } else if (message.page === "customhome_notransition") {
          this.nav.setRoot("customhome", {
            uid: message.uid
          });
        } else if (message.page === "chart") {
          this.nav.setRoot(
            "chart",
            {
              service: message.service.toLowerCase(),
              slug: message.slug
            },
            {
              animate: true,
              direction: "forward",
              animation: "ios-transition"
            }
          );
        } else if (message.page === "uploads") {
          this.nav.setRoot(
            "uploads",
            {},
            {
              animate: true,
              direction: "forward",
              animation: "ios-transition"
            }
          );
        }
        if (message.page !== "visualizer") {
          setTimeout(() => {
            $("ion-footer").css("opacity", 1);
          }, 1000);
          clearTimeout(this._isViz);
          this.isViz = false;
        }
      });
    this.messages.watchWaitUntilNextTrack().subscribe(message => {
      this.alreadyBroadcastedFinish = false;
    });
    this.messages.watchCloseLogin().subscribe(() => {
      this.closeEmailLogin();
    });
  }

  closeEmailLogin() {
    this.emailLoginFadeIn = false;
    $("#email-login-background").unbind("click.email");
    setTimeout(() => {
      this.emailLoginActive = false;
      this.emailLoginFadeIn = true;
    }, 667);
  }

  getPlayerHeight() {
    return $('audio-control-bar').height();
  }

  pauseSong() {
    this.audioPlayer.pauseSong();
  }

  closeMissingUsername() {
    this.missingUsernameFadeIn = false;
    $("#missing-username-background").unbind("click.username");
    setTimeout(() => {
      this.missingUsernameActive = false;
      this.missingUsernameFadeIn = true;
    }, 667);
  }

  getPageLink(page) {
    let tag;
    if (this.authProvider.userData && this.authProvider.userData.displayName) {
      tag = this.authProvider.userData.displayName;
    } else {
      tag = this.authProvider.uid;
    }
    if (page === 'dashboard') {
      return "https://musicblobs.com/home/" + tag;
    } else if (page === 'favorites') {
      return "https://musicblobs.com/favorites/" + tag;
    } else if (page === 'history') {
      return "https://musicblobs.com/history/" + tag;
    } else if (page === 'user-uploads') {
      return "https://musicblobs.com/uploads/" + tag;
    }
  }

  sidebarChangePage(page) {
    this.messages.changePage({
      page: page
    });
  }

  initializeApp() {
    // CordovaOnly
    this.platform.ready().then(() => {
      if (!!window.cordova) {
        this.splash.hide();
        this.headerColor.tint('#62D6B8');
        this.deeplinks.routeWithNavController(this.nav, {
          '/copyright': CopyrightPage,
          '/copyright/report': CopyrightReportPage,
          '/home/:uid': CustomHomePage,
          '/favorites/:uid': FavoritesPage,
          '/history/:uid': HistoryPage,
          '/home': HomePage,
          '/chart/:service/:slug': MusicListPage,
          '/privacy-policy': PrivacyPolicyPage,
          '/search/:term': SearchPage,
          '/settings': SettingsPage,
          '/terms-of-service': TermsOfServicePage,
          '/unsubscribe': UnsubscribePage,
          '/uploads': UploadsPage,
          '/uploads/:uid': UserUploadsPage,
          '/visualizer/:song': VisualizerPage
        }).subscribe(match => {
          console.log('Successfully matched deeplink route.', match);
        }, (nomatch) => {
          console.error('Got a deeplink that did not match.', nomatch);
        });
        this.statusBar.overlaysWebView(false);
        this.statusBar.styleLightContent();
        this.statusBar.backgroundColorByHexString('#375276');
        if (this.platform.is('android') || this.platform.is('ios')) {
          this.platform.registerBackButtonAction(() => {
            const actionSheet = $('.action-sheet-wrapper');
            const customModal = $('.custom-modal');
            const menu = $('.split-pane-side.show-menu');
            const ionicModal = $('ion-alert');
            if (actionSheet.length || customModal.length || menu.length || ionicModal.length) {
              if (menu.length) {
                $('ion-backdrop').click();
              } else if (customModal.length) {
                $('#email-login-background').click();
              } else if (actionSheet.length) {
                $('ion-backdrop').click();
              } else if (ionicModal.length) {
                $('ion-backdrop').click();
              }
            } else if (this.backgroundMode.isEnabled()) {
              this.backgroundMode.moveToBackground();
            } else {
              this.platform.exitApp();
            }
          });
        }
      }
    });
    // CordovaOnly
  }

  segmentChanged(event) {
    if (!window.ignoreHistorySegmentChange) {
      if (event.value === "popular") {
        $("#inner-segment > ion-segment-button:nth-child(2)").click();
      } else if (event.value === "latest") {
        $("#inner-segment > ion-segment-button:nth-child(1)").click();
      } else {
        $("#inner-segment > ion-segment-button:nth-child(3)").click();
      }
      window.dispatchEvent(new Event("segmentClicked"));
    } else {
      window.ignoreHistorySegmentChange = false;
    }
  }

  showAppBanner() {
    if (!window.cordova) {
      if (navigator.userAgent.match(/Android/i)) {
        this.appBannerMessage = "FREE in the Google Play Store";
        this.showBanner = true;
      } else if (navigator.userAgent.match(/iPhone|iPad|iPod/i)) {
        this.appBannerMessage = "FREE in the iTunes Store";
        this.showBanner = true;
      }
    }
  }

  closeAppBanner() {
    this.swoopOut = true;
    setTimeout(() => {
      $("#mobile-app-banner").remove();
    }, 3000);
    localStorage.setItem("appBannerCloseTime", new Date().getTime().toString());
  }

  openAppLink() {
    if (this.isAndroid) {
      if (!!window.cordova) {
        window.openSystem("market://details?id=com.musicblobs.android", "_system");
      } else {
        window.open(
          "https://play.google.com/store/apps/details?id=com.musicblobs.android", "_blank"
        );
      }
    } else if (this.isIOS) {
      if (!!window.cordova) {
        window.openSystem(
          "itms-apps://itunes.apple.com/us/app/apple-store/id499829904?mt=12", "_system"
        );
      } else {
        window.open(
          "https://itunes.apple.com/us/app/coming-soon/id499829904?mt=12", "_blank"
        );
      }
    } else {
      let appConfusedAlert = this.alert.create({
        title: "Android or iOS?",
        message: 'It does not look like you are on an Android or iOS system. Which app do you want to check out?',
        buttons: [
          {
            text: "Android",
            handler: () => {
              if (!!window.cordova) {
                window.openSystem("market://details?id=com.musicblobs.android", "_system");
              } else {
                window.open(
                  "https://play.google.com/store/apps/details?id=com.musicblobs.android", "_blank"
                );
              }
            }
          },
          {
            text: 'iOS',
            handler: () => {
              if (!!window.cordova) {
                window.openSystem(
                  "itms-apps://itunes.apple.com/us/app/apple-store/id499829904?mt=12", "_system"
                );
              } else {
                window.open(
                  "https://itunes.apple.com/us/app/coming-soon/id499829904?mt=12", "_blank"
                );
              }
            }
          }
        ]
      });
      appConfusedAlert.present();
    }
  }

  openMegabyte() {
    window.open('https://megabyte.space', '_blank');
  }

  splitPane() {
    if (
      window.location.pathname.substring(0, 12) === "/visualizer/" ||
      this.isViz
    ) {
      return false;
    } else if (this.menuClicked === true) {
      return false;
    } else if (window.innerWidth < 1000) {
      return false;
    } else if (this.xed) {
      return false;
    } else {
      return true;
    }
  }

  openLink(track, isTrack = true) {
    if (!track) {
      track = this.audioPlayer.trackData;
    }
    if (isTrack && track.soundcloud) {
      // CordovaOnly
      if (!!window.cordova) {
        let app;
        if (this.platform.is('ios')) {
          app = 'soundcloud://';
        } else if (this.platform.is('android')) {
          app = 'com.soundcloud.android';
        }
        this.appAvailability.check(app).then((yes: boolean) => {
          if (track.nativeLink) {
            window.openSystem(track.nativeLink, "_system");
          } else {
            this.iab.create(track.soundcloud, '_openLink', window.inAppBrowserOptions);
          }
        }, (no: boolean) => {
          this.iab.create(track.soundcloud, '_openLink', window.inAppBrowserOptions);
        });
      }
      // CordovaOnly
      // BrowserOnly
      if (!window.cordova) {
        const win = window.open(track.postURL[0], '_openLink');
        win.focus();
      }
      // BrowserOnly
    } else {
      // CordovaOnly
      if (!!window.cordova) {
        window.open(track);
      }
      // CordovaOnly
      // BrowserOnly
      if (!window.cordova) {
        const win = window.open(track, '_blank');
        win.focus();
      }
      // BrowserOnly
    }
  }

  closeChannels() {
    if (!this.xed && window.innerWidth > 999) {
      requestAnimationFrame(() => this.closeChannelAnimation());
    } else {
      this.menuCtrl.close();
    }
  }

  closeChannelAnimation() {
    this.makeZ = true;
    this.cd.detectChanges();
    requestAnimationFrame(() => this.makeFullAnimation());
  }

  makeFullAnimation() {
    this.makeFull = true;
    this.cd.detectChanges();
    this.messages.updateHomeSlider();
    requestAnimationFrame(() => this.closeMenu());
  }

  closeMenu() {
    this.hideMenuAnim = true;
    this.cd.detectChanges();
    setTimeout(() => {
      requestAnimationFrame(() => this.turnOffPanel());
    }, 333);
  }

  turnOffPanel() {
    this.xed = true;
    this.cd.detectChanges();
  }

  promptForLogin() {
    this.actionSheet.switchToLoginMenu();
  }

  async openPage(channel) {
    const user = await this.authProvider.forceGetUser();
    let uid;
    if (user) {
      uid = user.uid;
    }
    if (channel === "history") {
      if (user.isAnonymous) {
        window.pageToOpenAfterLogin = "history";
        return this.promptForLogin();
      }
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      this.nav.setRoot(
        "history",
        {
          uid: uid
        },
        {
          animate: true,
          direction: "back",
          animation: "ios-transition"
        }
      );
      //return;
    } else if (channel === "favorites") {
      if (user.isAnonymous) {
        window.pageToOpenAfterLogin = "favorites";
        return this.promptForLogin();
      }
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      this.nav.setRoot(
        "favorites",
        {
          uid: uid
        },
        {
          animate: true,
          direction: "back",
          animation: "ios-transition"
        }
      )
    } else if (channel === "user-uploads") {
      if (user.isAnonymous) {
        window.pageToOpenAfterLogin = "user-uploads";
        return this.promptForLogin();
      }
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      this.nav.setRoot(
        "user-uploads",
        {
          uid: uid
        },
        {
          animate: true,
          direction: "back",
          animation: "ios-transition"
        }
      );
      return;
    } else if (channel.slug === "uploads") {
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      this.nav.setRoot(
        "uploads",
        {},
        {
          animate: true,
          direction: "forward",
          animation: "ios-transition"
        }
      );
      return;
    } else if (channel === "dashboard") {
      if (user.isAnonymous) {
        window.pageToOpenAfterLogin = "dashboard";
        return this.promptForLogin();
      }
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      this.nav.setRoot(
        "customhome",
        {
          uid: uid
        },
        {
          animate: true,
          direction: "back",
          animation: "ios-transition"
        }
      );
      return;
    }
    if (channel.slug !== "home") {
      $("html").removeClass("sticky-bar");
      $("ion-footer").css("opacity", 1);
      if (channel.service && channel.slug) {
        this.nav.setRoot(
          "chart",
          {
            service: channel.service.toLowerCase(),
            slug: channel.slug,
            time: new Date().getTime()
          },
          {
            animate: true,
            direction: "forward",
            animation: "ios-transition"
          }
        );
      }
    } else {
      if (window.location.pathname !== "/home") {
        $("html").removeClass("sticky-bar");
        $("ion-footer").css("opacity", 1);
        this.nav.setRoot(
          "home",
          {},
          {
            animate: true,
            direction: "back",
            animation: "wp-transition"
          }
        );
      }
    }
  }

  getChannelIconSrc(service: string) {
    let serviceLowercase = service.toLowerCase();
    if (serviceLowercase === "hypem") {
      return "/assets/icon/hypem.png";
    } else if (serviceLowercase === "soundcloud") {
      return "/assets/icon/soundcloud.png";
    }
  }

  handleVolume(action) {
    //this.volumeScreenActive = true;
    //this.volumeContainerActive = true;
    if (action === "mute") {
      this.audioPlayer.mutedVolume = this.audioPlayer.getVolume();
      this.muted = true;
      window.lastVolume = 0;
      this.audioPlayer.fadeOutVolume(
        Math.floor(this.audioPlayer.getVolume() * 100)
      );
      window.lastVolume = 0;
      this.volumeAction = "mute";
    } else if (action === "play") {
      this.muted = false;
      this.audioPlayer.fadeInVolume(
        Math.floor(this.audioPlayer.mutedVolume * 100)
      );
      window.lastVolume = this.audioPlayer.mutedVolume;
      this.volumeAction = "play";
    } else if (action === "up") {
      let newVolume = this.audioPlayer.getVolume() + 0.1;
      if (newVolume > 1) {
        newVolume = 1;
      }
      window.lastVolume = newVolume;
      this.audioPlayer.setVolume(newVolume);
      this.volumeAction = "up";
    } else if (action === "down") {
      let newVolume = this.audioPlayer.getVolume() - 0.1;
      if (newVolume < 0) {
        newVolume = 0;
      }
      window.lastVolume = newVolume;
      this.audioPlayer.setVolume(newVolume);
      this.volumeAction = "down";
    }
    /*clearTimeout(this._volumeScreen);
    clearTimeout(this._volumeContainer);
    this._volumeScreen = setTimeout(() => {
      this.volumeScreenActive = false;
      this._volumeContainer = setTimeout(() => {
        this.volumeContainerActive = false;
      }, 667);
    }, 1000);*/
  }

  getVolumeWidth() {
    return (
      this.meter.nativeElement.offsetWidth * this.audioPlayer.getVolume() + "px"
    );
  }

  shufflePlaylist() {
    this.audioPlayer.shufflePlaylist();
    this.messages.shufflePlaylist();
    this.toast.create({
      message:
        "The viewable list has been shuffled. Play a song from the list to set it as your active playlist.",
      duration: 11000,
      position: "top",
      showCloseButton: true
    });
    localStorage.setItem("firstShuffle", "false");
  }

  share(service) {
    if (window.location.pathname.substring(0, 12) !== "/visualizer/") {
      let alert = this.alert.create({
        title: "What do you want to share?",
        message:
          "Do you want to share the current song or a link to this page?",
        buttons: [
          {
            text: "Current Song",
            handler: () => {
              const url =
                "https://musicblobs.com/visualizer/" +
                encodeURIComponent(window.lastTrackPlayed.id);
              if (service === "facebook") {
                this.shareProvider.shareFacebook(url, 'track', window.lastTrackPlayed);
              } else if (service === "twitter") {
                this.shareProvider.shareTwitter(url, 'track', window.lastTrackPlayed);
              } else if (service === "googleplus") {
                this.shareProvider.shareGooglePlus(url, 'track', window.lastTrackPlayed);
              }
            }
          },
          {
            text: "This Page",
            handler: () => {
              let data: any = {};
              data.title = $("meta[property='og:title']").attr("content");
              data.shorturl = $('link[rel="shortlink"]').attr("href");
              if (service === "facebook") {
                data.image = $('meta[property="og:image"]').attr('content');
                this.shareProvider.shareFacebook(window.location.href, 'page', data);
              } else if (service === "twitter") {
                data.image = $("meta[name='twitter:image'").attr("content");
                this.shareProvider.shareTwitter(window.location.href, 'page', data);
              } else if (service === "googleplus") {
                data.image = $('meta[itemprop="image"]').attr("content");
                this.shareProvider.shareGooglePlus(window.location.href, 'page', data);
              }
            }
          }
        ]
      });
      alert.present();
    } else {
      const url =
        "https://musicblobs.com/visualizer/" +
        encodeURIComponent(window.lastTrackPlayed.id);
      if (service === "facebook") {
        this.shareProvider.shareFacebook(url, 'track', window.lastTrackPlayed);
      } else if (service === "twitter") {
        this.shareProvider.shareTwitter(url, 'track', window.lastTrackPlayed);
      } else if (service === "googleplus") {
        this.shareProvider.shareGooglePlus(url, 'track', window.lastTrackPlayed);
      }
    }
  }

  openTrackMeta() {
    this.messages.openSongMeta(window.lastTrackPlayed);
  }

  ngDoCheck() {
    //this.automatedClickFix = window.automatedClickFix;
    if (this.actionSheet.sortBy === "highestscore") {
      this.segment = "popular";
    } else if (this.actionSheet.sortBy === "oldest") {
      this.segment = "latest";
    } else {
      this.segment = "sort";
    }
    this.sortByIcon = window.sortByIcon;
    this.sortByText = window.sortByText;
    if (window.location.pathname.substring(0, 6) === "/chart") {
      if (window.location.pathname.substring(6, 17) === "/soundcloud") {
        this.currentSlug = window.location.pathname.substring(18);
        if (this.currentSlug.indexOf("/") !== -1) {
          this.currentSlug = this.currentSlug.substring(
            0,
            this.currentSlug.indexOf("/")
          );
        }
      } else {
        this.currentSlug = "popular";
      }
    } else if (window.location.pathname === "/home") {
      this.currentSlug = "home";
    } else if (
      window.location.pathname.substring(0, 9) === "/history/" &&
      !window.isOtherUser
    ) {
      this.currentSlug = "history";
    } else if (
      window.location.pathname.substring(0, 11) === "/favorites/" &&
      !window.isOtherUser
    ) {
      this.currentSlug = "favorites";
    } else if (
      window.location.pathname.substring(0, 6) === "/home/" &&
      !window.isOtherUser
    ) {
      this.currentSlug = "dashboard";
    } else if (window.location.pathname.substring(0, 9) === "/uploads/" && !window.isOtherUser) {
      this.currentSlug = "user-uploads";
    } else if (window.location.pathname.substring(0, 8) === "/uploads") {
      this.currentSlug = "uploads";
    } else {
      this.currentSlug = "not-in-menu";
    }
    if (this.audioPlayer.isTrackFinished() && !this.alreadyBroadcastedFinish) {
      this.alreadyBroadcastedFinish = true;
      localStorage.setItem("isPlaying", "false");
      this.tracking.trackFinish(
        this.audioPlayer.getCurrentTrackDetails(),
        this.audioPlayer.getFullTrackDetails()
      );
      this.messages.trackFinished();
    }
  }
}
