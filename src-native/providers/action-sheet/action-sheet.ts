import { Injectable } from "@angular/core";
import {
  ActionSheetController,
  AlertController,
  Platform
} from "ionic-angular";

import { LoginProvider } from "../login/login";
import { MessagesProvider } from "../messages/messages";
import { FirebaseMusicProvider } from "../firebase-music/firebase-music";
import { SearchProvider } from "../search/search";
import { ShareProvider } from "../share/share";
import { ToastProvider } from "../../providers/toast/toast";

// CordovaOnly
import { DeviceFeedback } from '@ionic-native/device-feedback';
// CordovaOnly
// CordovaOnly
//import { ActionSheet, ActionSheetOptions } from '@ionic-native/action-sheet';
// CordovaOnly

declare let window: any;
declare let navigator;
declare let $;

@Injectable()
export class ActionSheetProvider {
  actionSheet;
  public _sortBy: string = localStorage.getItem("defaultSortBy") === null ? "highestscore" : localStorage.getItem("defaultSortBy");
  popupHeight;
  popupWidth;
  _sortAnim;
  loginAlert;
  disableOpenSortBy: boolean = false;

  constructor(
    public messages: MessagesProvider,
    public authProvider: LoginProvider,
    public actionsheetCtrl: ActionSheetController,
    public musicProvider: FirebaseMusicProvider,
    private searchProvider: SearchProvider,
    private toast: ToastProvider,
    private share: ShareProvider,
    private feedback: DeviceFeedback,
    private platform: Platform,
    //private platform: Platform,
    // CordovaOnly
    //private actionSheetNative: ActionSheet,
    // CordovaOnly
    private alert: AlertController
  ) { }

  sortTransition(scrollTop = true, callback = null) {
    if (callback) callback();
  }

  vibrateOnAndroid() {
    if (!!window.cordova && this.platform.is('android')) {
      this.feedback.haptic(1);
    }
  }

  get sortBy() {
    return this._sortBy;
  }

  set sortBy(value: string) {
    this._sortBy = value;
    if (value !== 'history-override' && value !== 'dragndrop') {
      localStorage.setItem("defaultSortBy", value);
    }
  }

  getPrettyName() {
    if (this.sortBy === "lowestscore") {
      return {
        text: "Score",
        icon: "arrow-dropup"
      };
    } else if (this.sortBy === "highestscore") {
      return {
        text: "Score",
        icon: "arrow-dropdown"
      };
    } else if (this.sortBy === "mosthours") {
      return {
        text: "Hours #1",
        icon: "arrow-dropdown"
      };
    } else if (this.sortBy === "leasthours") {
      return {
        text: "Hours #1",
        icon: "arrow-dropup"
      };
    } else if (this.sortBy === "mostplays") {
      return {
        text: "Plays",
        icon: "arrow-dropdown"
      };
    } else if (this.sortBy === "leastplays") {
      return {
        text: "Plays",
        icon: "arrow-dropup"
      };
    } else if (this.sortBy === "newest") {
      return {
        text: "Oldest",
        icon: ""
      };
    } else if (this.sortBy === "oldest") {
      return {
        text: "Newest",
        icon: ""
      };
    } else if (this.sortBy === "artistnameza") {
      return {
        text: "Artist (Z-A)",
        icon: ""
      };
    } else if (this.sortBy === "artistnameaz") {
      return {
        text: "Artist (A-Z)",
        icon: ""
      };
    } else if (this.sortBy === "songnameaz") {
      return {
        text: "Title (A-Z)",
        icon: ""
      };
    } else if (this.sortBy === "songnameza") {
      return {
        text: "Title (Z-A)",
        icon: ""
      };
    } else if (this.sortBy === "mostfavorites") {
      return {
        text: "Favorites",
        icon: "arrow-dropdown"
      };
    } else if (this.sortBy === "leastfavorites") {
      return {
        text: "Favorites",
        icon: "arrow-dropup"
      };
    } else if (this.sortBy === "dragndrop") {
      return {
        text: "Drag 'N Drop",
        icon: "move"
      }
    } else {
      return {
        text: "",
        icon: ""
      };
    }
  }

  /*nativeOpenSortMenu(scrollTop, callback) {
    if (
      window.location.pathname.substring(0, 7) !== "/search" &&
      window.location.pathname.substring(0, 11) !== "/visualizer"
    ) {
      const options: ActionSheetOptions = {
        title: "How would you like to sort the music?",
        subtitle: 'Select a sorting method.',
        buttonLabels: [this.sortBy === "highestscore"
          ? "List songs with lowest score first"
          : "List songs with highest score first", this.sortBy === "mosthours"
          ? "List songs with least hours #1 first"
          : "List songs with the most hours #1 first", this.sortBy === "mostplays"
          ? "List songs with the least plays first"
          : "List songs with the most plays first", this.sortBy === "mostfavorites"
          ? "List songs with the least favorites first"
          : "List songs with most favorites first", this.sortBy === "newest"
          ? "List newest songs first"
          : "List oldest songs first", this.sortBy === "artistnameaz"
          ? "Sort by artist name (Z-A)"
          : "Sort by artist name (A-Z)", this.sortBy === "songnameaz"
          ? "Sort by song name (Z-A)"
          : "Sort by song name (A-Z)"],
        androidTheme: 4
      };
      this.actionSheetNative.show(options).then((buttonIndex: number) => {
        console.log('sort dialog', buttonIndex);
        setTimeout(() => {
          if (buttonIndex === 1) {
            this.sortBy === "highestscore"
              ? (this.sortBy = "lowestscore")
              : (this.sortBy = "highestscore");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 2) {
            this.sortBy === "mosthours"
              ? (this.sortBy = "leasthours")
              : (this.sortBy = "mosthours");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 3) {
            this.sortBy === "mostplays"
              ? (this.sortBy = "leastplays")
              : (this.sortBy = "mostplays");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 4) {
            this.sortBy === "mostfavorites"
              ? (this.sortBy = "leastfavorites")
              : (this.sortBy = "mostfavorites");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 5) {
            this.sortBy === "newest"
              ? (this.sortBy = "oldest")
              : (this.sortBy = "newest");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 6) {
            this.sortBy === "artistnameaz"
              ? (this.sortBy = "artistnameza")
              : (this.sortBy = "artistnameaz");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 7) {
            this.sortBy === "songnameaz"
              ? (this.sortBy = "songnameza")
              : (this.sortBy = "songnameaz");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          }
        }, 100);
      });
    } else if (window.location.pathname.substring(0, 11) === '/favorites/') {
      const options: ActionSheetOptions = {
        title: "Select a Sorting Method",
        subtitle: 'Re-order the music playlists using a new sorting order',
        buttonLabels: ['My custom drag and drop order', this.sortBy === "highestscore"
          ? "List songs with lowest score first"
          : "List songs with highest score first", this.sortBy === "mosthours"
            ? "List songs with least hours #1 first"
            : "List songs with the most hours #1 first", this.sortBy === "mostplays"
            ? "List songs with the least plays first"
            : "List songs with the most plays first", this.sortBy === "mostfavorites"
            ? "List songs with the least favorites first"
            : "List songs with most favorites first", this.sortBy === "newest"
            ? "List newest songs first"
            : "List oldest songs first", this.sortBy === "artistnameaz"
            ? "Sort by artist name (Z-A)"
            : "Sort by artist name (A-Z)", this.sortBy === "songnameaz"
            ? "Sort by song name (Z-A)"
            : "Sort by song name (A-Z)"],
        androidTheme: 4
      };
      this.actionSheetNative.show(options).then((buttonIndex: number) => {
        setTimeout(() => {
          if (buttonIndex === 1) {
            this.sortBy = 'dragndrop';
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 2) {
            this.sortBy === "highestscore"
              ? (this.sortBy = "lowestscore")
              : (this.sortBy = "highestscore");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 3) {
            this.sortBy === "mosthours"
              ? (this.sortBy = "leasthours")
              : (this.sortBy = "mosthours");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 4) {
            this.sortBy === "mostplays"
              ? (this.sortBy = "leastplays")
              : (this.sortBy = "mostplays");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 5) {
            this.sortBy === "mostfavorites"
              ? (this.sortBy = "leastfavorites")
              : (this.sortBy = "mostfavorites");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 6) {
            this.sortBy === "newest"
              ? (this.sortBy = "oldest")
              : (this.sortBy = "newest");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 7) {
            this.sortBy === "artistnameaz"
              ? (this.sortBy = "artistnameza")
              : (this.sortBy = "artistnameaz");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          } else if (buttonIndex === 8) {
            this.sortBy === "songnameaz"
              ? (this.sortBy = "songnameza")
              : (this.sortBy = "songnameaz");
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          }
        }, 100);
      });
    } else if (window.location.pathname.substring(0, 7) === "/search") {
      this.toast.create(Object.assign({ message: "Sorting is not available in search mode." }, window.defaultNativeToastOptions));
    } else {
      this.toast.create(Object.assign({ message: "Sorting is not available on the visualizer page." }, window.defaultNativeToastOptions));
    }
  }*/

  openSortMenu(scrollTop = true, callback = null) {
    if (this.disableOpenSortBy) {
      return;
    }
    // CordovaOnly
    /*if (!!window.cordova) {
      const segmentClickedFunction = () => {
        window.removeEventListener("segmentClicked", segmentClickedFunction);
        this.nativeOpenSortMenu(scrollTop, callback);
      }
      window.addEventListener("segmentClicked", segmentClickedFunction);
      setTimeout(() => {
        window.removeEventListener("segmentClicked", segmentClickedFunction);
        this.nativeOpenSortMenu(scrollTop, callback);
      }, 500);
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {*/
    if (
      window.location.pathname.substring(0, 7) !== "/search" &&
      window.location.pathname.substring(0, 11) !== "/visualizer"
    ) {
      let actionSheetObject = {
        title: "How would you like to sort?",
        cssClass: "action-sheets-basic-page",
        buttons: [
          {
            text:
              this.sortBy === "highestscore"
                ? "Lowest score first"
                : "Highest score first",
            icon: "trending-up",
            handler: () => {
              this.sortBy === "highestscore"
                ? (this.sortBy = "lowestscore")
                : (this.sortBy = "highestscore");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "mosthours"
                ? "Least hours #1 first"
                : "Most hours #1 first",
            icon: "flame",
            handler: () => {
              this.sortBy === "mosthours"
                ? (this.sortBy = "leasthours")
                : (this.sortBy = "mosthours");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "mostplays"
                ? "Least plays first"
                : "Most plays first",
            icon: "play",
            handler: () => {
              this.sortBy === "mostplays"
                ? (this.sortBy = "leastplays")
                : (this.sortBy = "mostplays");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "mostfavorites"
                ? "Least favorites first"
                : "Most favorites first",
            icon: "heart",
            handler: () => {
              this.sortBy === "mostfavorites"
                ? (this.sortBy = "leastfavorites")
                : (this.sortBy = "mostfavorites");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "newest"
                ? "Newest songs first"
                : "Oldest songs first",
            icon: "time",
            handler: () => {
              this.sortBy === "newest"
                ? (this.sortBy = "oldest")
                : (this.sortBy = "newest");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "artistnameaz"
                ? "Artist name (Z-A)"
                : "Artist name (A-Z)",
            icon: "people",
            handler: () => {
              this.sortBy === "artistnameaz"
                ? (this.sortBy = "artistnameza")
                : (this.sortBy = "artistnameaz");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text:
              this.sortBy === "songnameaz"
                ? "Song name (Z-A)"
                : "Song name (A-Z)",
            icon: "musical-notes",
            handler: () => {
              this.sortBy === "songnameaz"
                ? (this.sortBy = "songnameza")
                : (this.sortBy = "songnameaz");
              this.vibrateOnAndroid();
              this.musicProvider.changeFilter(this.sortBy);
              this.searchProvider.changeFilter(this.sortBy);
              this.sortTransition(scrollTop, callback);
            }
          },
          {
            text: "Close",
            role: "cancel", // will always sort to be on the bottom
            icon: "close",
            handler: () => {
              this.vibrateOnAndroid();
            }
          }
        ]
      };
      if (window.location.pathname.substring(0, 11) === '/favorites/') {
        actionSheetObject.buttons.unshift({
          text: 'My custom drag and drop order',
          icon: 'move',
          handler: () => {
            this.sortBy = 'dragndrop';
            this.vibrateOnAndroid();
            this.musicProvider.changeFilter(this.sortBy);
            this.searchProvider.changeFilter(this.sortBy);
            this.sortTransition(scrollTop, callback);
          }
        });
      }
      let actionSheet = this.actionsheetCtrl.create(actionSheetObject);
      actionSheet.present();
    } else {
      if (window.location.pathname.substring(0, 7) === "/search") {
        this.toast.create({
          message: "Sorting is not available in search mode.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      } else {
        this.toast.create({
          message: "Sorting is not available on the visualizer page.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      }
    }
    // BrowserOnly
  }

  openLoggedInMenu() {
    // CordovaOnly
    // THEME_TRADITIONAL | THEME_HOLO_DARK | THEME_HOLO_LIGHT | THEME_DEVICE_DEFAULT_DARK | THEME_DEVICE_DEFAULT_LIGHT
    /*if (!!window.cordova) {
      let logInLabel = (this.authProvider.signedIn ? "Logout" : "Login");
      if (logInLabel === 'Logout') {
        logInLabel = logInLabel + " - Signed in as " + this.authProvider.userDisplayName;
      }
      const options: ActionSheetOptions = {
        title: "What would you like to do?",
        subtitle: 'Select an action.',
        buttonLabels: [logInLabel, 'View Dashboard', 'View Favorites', 'View Play History', 'View and manage Uploads', 'Visualize Music', 'Share', 'Manage Settings'],
        androidTheme: 4
      };
      this.actionSheetNative.show(options).then((buttonIndex: number) => {
        if (buttonIndex === 2) {
          this.openHome();
        } else if (buttonIndex === 3) {
          this.openFavorites();
        } else if (buttonIndex === 4) {
          this.openHistory();
        } else if (buttonIndex === 5) {
          this.openUploads();
        } else if (buttonIndex === 6) {
          this.openVisualizer();
        } else if (buttonIndex === 7) {
          if (window.trackData) {
            this.confirmShare();
          } else {
            this.switchToShareMenu('page');
          }
        } else if (buttonIndex === 8) {
          this.openSettings();
        } else if (buttonIndex === 1) {
          this.loginLogout();
        }
      });
    }*/
    // CordovaOnly
    // BrowserOnly
    //if (!window.cordova) {
    window.enableAllAnimations = false;
    setTimeout(() => {
      window.enableAllAnimations = true;
    }, 667);
    this.actionSheet = this.actionsheetCtrl.create({
      title:
        typeof this.authProvider.userName === "undefined"
          ? "Signed in anonymously"
          : "Signed in as " + this.authProvider.userDisplayName,
      cssClass: "logged-in-action-sheet",
      buttons: [
        {
          text: this.authProvider.signedIn ? "Logout" : "Login",
          icon: this.authProvider.signedIn ? "log-out" : "log-in",
          handler: () => {
            this.vibrateOnAndroid();
            this.loginLogout();
          }
        },
        {
          text: "Dashboard",
          icon: "home",
          handler: () => {
            this.vibrateOnAndroid();
            this.openHome();
          }
        },
        {
          text: "Favorites",
          icon: "heart",
          handler: () => {
            this.vibrateOnAndroid();
            this.openFavorites();
          }
        },
        {
          text: "History",
          icon: "time",
          handler: () => {
            this.vibrateOnAndroid();
            this.openHistory();
          }
        },
        {
          text: "Uploads",
          icon: "cloud-upload",
          handler: () => {
            this.vibrateOnAndroid();
            this.openUploads();
          }
        },
        {
          text: "Submit Link",
          icon: "add-circle",
          handler: () => {
            this.vibrateOnAndroid();
            this.submitLink();
          }
        },
        {
          text: "Visualizer",
          icon: "stats",
          handler: () => {
            this.vibrateOnAndroid();
            this.openVisualizer();
          }
        },
        {
          text: "Share",
          icon: "share-alt",
          handler: () => {
            this.vibrateOnAndroid();
            if (window.trackData) {
              this.confirmShare();
            } else {
              this.switchToShareMenu('page');
            }
          }
        },
        {
          text: "Settings",
          icon: "settings",
          handler: () => {
            this.vibrateOnAndroid();
            this.openSettings();
          }
        },
        {
          text: "Close",
          role: "cancel", // will always sort to be on the bottom
          icon: "close",
          handler: () => {
            this.vibrateOnAndroid();
          }
        }
      ]
    });
    setTimeout(() => {
      this.actionSheet.present();
    }, 200);
    //}
    // BrowserOnly
  }

  openHome() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      if (this.authProvider.userData && this.authProvider.userData.displayName) {
        this.messages.changePage({
          page: "customhome",
          uid: this.authProvider.userData.displayName
        });
      } else {
        this.messages.changePage({
          page: "customhome",
          uid: this.authProvider.uid
        });
      }
    } else {
      window.pageToOpenAfterLogin = "dashboard";
      this.switchToLoginMenu();
    }
  }

  openFavorites() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      if (this.authProvider.userData && this.authProvider.userData.displayName) {
        this.messages.changePage({
          page: "favorites",
          uid: this.authProvider.userData.displayName
        });
      } else {
        this.messages.changePage({
          page: "favorites",
          uid: this.authProvider.uid
        });
      }
    } else {
      window.pageToOpenAfterLogin = "favorites";
      this.switchToLoginMenu();
    }
  }

  submitLink() {
    this.messages.openSubmitLink();
  }

  openHistory() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      if (this.authProvider.userData && this.authProvider.userData.displayName) {
        this.messages.changePage({
          page: "history",
          uid: this.authProvider.userData.displayName
        });
      } else {
        this.messages.changePage({
          page: "history",
          uid: this.authProvider.uid
        });
      }
    } else {
      window.pageToOpenAfterLogin = "history";
      this.switchToLoginMenu();
    }
  }

  openUploads() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      if (this.authProvider.userData && this.authProvider.userData.displayName) {
        this.messages.changePage({
          page: "user-uploads",
          uid: this.authProvider.userData.displayName
        });
      } else {
        this.messages.changePage({
          page: "user-uploads",
          uid: this.authProvider.uid
        });
      }
    } else {
      window.pageToOpenAfterLogin = "user-uploads";
      this.switchToLoginMenu();
    }
  }

  openVisualizer() {
    if (window.songHasInit) {
      this.messages.changePage({
        page: "visualizer"
      });
    } else {
      this.toast.create({
        message: "First play a song to use the visualizer.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
    }
  }

  openSettings() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      this.messages.changePage({
        page: 'settings'
      });
    } else {
      this.toast.create({
        message: "You must be logged in to access your settings.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
      setTimeout(() => {
        this.messages.openEmailLogin();
      }, 444);
    }
  }

  loginLogout() {
    if (
      this.authProvider.signedIn &&
      typeof this.authProvider.userName !== "undefined"
    ) {
      this.authProvider.logout();
    } else {
      this.messages.openEmailLogin();
    }
  }

  openShareMenu(type, trackData?) {
    window.enableAllAnimations = false;
    setTimeout(() => {
      window.enableAllAnimations = true;
    }, 667);
    let url;
    let data: any = {};
    let caption;
    let title;
    if (type === "track") {
      if (trackData) {
        data = trackData
      } else {
        data = window.lastTrackPlayed;
      }
      url = "https://musicblobs.com/visualizer/" +
        encodeURIComponent(data.id);
      caption = "Check out this neat little tune I listened to on https://musicblobs.com";
      title = 'Listen to ' + window.lastTrackPlayed.title;
      if (window.lastTrackPlayed.artist) {
        title = title + ' by ' + window.lastTrackPlayed.artist;
      }
      title = title + ' | Music Blobs';
    } else if (type === "page") {
      url = window.location.href;
      data.title = $("meta[property='og:title']").attr("content");
      title = $("meta[property='og:title']").attr("content");
      data.shorturl = $('link[rel="shortlink"]').attr("href");
      caption = $("meta[property='og:description']").attr("content");
    } else if (type === "profile") {
      url = window.shareProfileLink;
      caption = window.shareProfileMessage;
      title = "Check out my personalized page on Music Blobs!"
    }

    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.share.share(url, type, data);
      // CordovaRemove
    }
    // CordovaOnly
    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      if (navigator.share !== undefined) {
        navigator.share({
          'title': title,
          'text': caption,
          'url': url
        }).then(function () {
        }).catch(function (error) {
          console.error('Error sharing via navigator:', error)
        });
      } else {
        setTimeout(() => {
          let actionSheet = this.actionsheetCtrl.create({
            title: "Where would you like to share?",
            cssClass: "social-share-action-sheet",
            buttons: [
              {
                text: "Facebook",
                icon: "logo-facebook",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.shareFacebook(url, type, data);
                }
              },
              {
                text: "Twitter",
                icon: "logo-twitter",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.shareTwitter(url, type, data);
                }
              },
              {
                text: "Reddit",
                icon: "logo-reddit",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.shareReddit(url, type, data);
                }
              },
              {
                text: "Google Plus",
                icon: "logo-googleplus",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.shareGooglePlus(url, type, data);
                }
              },
              {
                text: "Pinterest",
                icon: "logo-pinterest",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.sharePinterest(url, type, data);
                }
              },
              {
                text: "Tumblr",
                icon: "logo-tumblr",
                handler: () => {
                  this.vibrateOnAndroid();
                  this.share.shareTumblr(url, type, data);
                }
              },
              {
                text: window.socialMenuShowClose ? "Close" : "Back",
                role: "cancel",
                icon: window.socialMenuShowClose ? "close" : "arrow-back",
                handler: () => {
                  this.vibrateOnAndroid();
                  if (!window.socialMenuShowClose) {
                    setTimeout(() => {
                      this.openLoggedInMenu();
                    }, 444);
                  }
                  window.socialMenuShowClose = false;
                }
              }
            ]
          });
          actionSheet.present();
        }, 200);
      }
      // BrowserRemove
    }
    // BrowserOnly
  }

  switchToLoginMenu() {
    this.toast.create({
      message: "Login for advanced features.",
      duration: 4300,
      position: "top",
      showCloseButton: true
    });
    setTimeout(() => {
      this.messages.openEmailLogin();
    }, 444);
  }

  confirmShare() {
    setTimeout(() => {
      let alert = this.alert.create({
        title: "What do you want to share?",
        message:
          "Do you want to share the current song or a link to this page?",
        buttons: [
          {
            text: "Current Song",
            handler: () => {
              this.vibrateOnAndroid();
              this.switchToShareMenu('track');
            }
          },
          {
            text: "This Page",
            handler: () => {
              this.vibrateOnAndroid();
              this.switchToShareMenu('page');
            }
          }
        ]
      });
      alert.present();
    }, 444);
  }

  switchToShareMenu(type) {
    setTimeout(() => {
      this.toast.create({
        message:
          "Thanks for supporting us! We hope your friends like the app too.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
      this.openShareMenu(type);
    }, 444);
  }
}
