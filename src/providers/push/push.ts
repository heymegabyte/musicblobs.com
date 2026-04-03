import { Injectable, OnDestroy } from "@angular/core";
import { HttpClient } from "@angular/common/http";
// CordovaOnly
import { Firebase } from "@ionic-native/firebase";
// CordovaOnly

import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';
import * as firebase from "firebase/app";
import "firebase/messaging";
import Push from "push.js";
import Fingerprint2 from "fingerprintjs2";
import { Platform } from "ionic-angular";

import { AlertProvider } from "../alert/alert";
import { ToastProvider } from "../../providers/toast/toast";

declare let window;

@Injectable()
export class PushProvider implements OnDestroy {
  public token: string;
  public permissionRequested: boolean = false;
  private user: any;
  private messaging;
  private signedIn: boolean = false;
  private deviceInformation;
  auth$;
  cordova$;
  registered = false;
  currentToken;
  notificationOpen$;
  pendingTopic = [];

  constructor(
    private alert: AlertProvider,
    // CordovaOnly
    private firebaseCordova: Firebase,
    // CordovaOnly
    private toast: ToastProvider,
    private afAuth: AngularFireAuth,
    private db: AngularFirestore,
    private platform: Platform,
    private http: HttpClient
  ) {
    this.init();
  }

  init() {

    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      this.user = user;
      this.signedIn = true;
      if (!user.isAnonymous && this.platform.is('ios') && !!window.cordova) {
        this.firebaseCordova.grantPermission();
      } else if (this.platform.is('ios') && !!window.cordova) {
        setTimeout(() => {
          this.firebaseCordova.grantPermission();
        }, 60000);
      }
      // CordovaOnly
      // CordovaRemove
      if (!!window.cordova) {
        //this.getToken();
        this.monitorToken();
        // CordovaRemove
      }
      // CordovaOnly

      // BrowserOnly
      // BrowserRemove
      if (!window.cordova) {
        if (window.Notification || window.webkitNotifications) {
          this.messaging = firebase.messaging();
          if (!this.registered) {
            this.registerServiceWorker();
          }
        }
        // BrowserRemove
      }
      // BrowserOnly
    }, err => {
      console.error('push.ts 86', err);
    });
    // CordovaOnly
    if (!!window.cordova) {
      this.notificationOpen$ = this.firebaseCordova.onNotificationOpen().subscribe(notification => {
        this.handleCordovaNotification(notification);
      });
    }
    // CordovaOnly
  }

  requestPermission() {
    if (window.Notification || window.webkitNotifications) {
      if (!this.permissionRequested) {
        // BrowserOnly
        // BrowserRemove
        if (!window.cordova) {
          this.messaging
            .requestPermission()
            .then((data) => {
              this.getToken();
              this.monitorToken();
              this.onMessage();
            })
            .catch(error => {
              console.warn("Unable to get permission to notify.", error);
            });
          // BrowserRemove
        }
        // BrowserOnly
        this.permissionRequested = true;
      }
    }
  }

  async registerServiceWorker() {
    if (window.Notification || window.webkitNotifications) {
      navigator.serviceWorker
        .register("/service-worker.js")
        .then(registration => {
          this.registered = true;
          this.messaging.useServiceWorker(registration);
          this.getToken();
          this.monitorToken();
          this.onMessage();
        });
    }
  }

  getToken() {

    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebaseCordova
        .getToken()
        .then(token => {
          console.log('T:' + token);
          if (token) {
            this.saveToken(token);
          }
        })
        .catch(error => {
          console.warn("Error getting token", error);
        });
      // CordovaRemove
    }
    // CordovaOnly
    if (window.Notification || window.webkitNotifications) {
      // BrowserOnly
      // BrowserRemove
      if (!window.cordova) {
        this.messaging
          .getToken()
          .then(token => {
            console.log("T:" + token);
            if (token) {
              this.saveToken(token);
            }
          })
          .catch(error => {
            console.warn("An error occurred while retrieving token. " + error);
          });
        // BrowserRemove
      }
      // BrowserOnly
    }
  }

  monitorToken() {

    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.cordova$ = this.firebaseCordova
        .onTokenRefresh()
        .subscribe(token => {
          console.log('T:' + token);
          if (token) {
            this.saveToken(token);
          }
        });
      // CordovaRemove
    }
    // CordovaOnly
    if (window.Notification || window.webkitNotifications) {
      // BrowserOnly
      // BrowserRemove
      if (!window.cordova) {

        this.messaging.onTokenRefresh(() => {
          this.getToken();
        });
        // BrowserRemove
      }
      // BrowserOnly
    }
  }

  displayNotification(track) {
    // BrowserOnly
    if (window.Notification || window.webkitNotifications) {
      if (!window.cordova && Push.Permission.has()) {
        Push.clear();
        Push.create("Now Playing", {
          body:
            track.artist !== ""
              ? track.artist + " - " + track.title
              : track.title,
          icon: track.art,
          timeout: 14000,
          onClick: function () {
            window.focus();
            this.close();
          }
        });
      }
    }
    // BrowserOnly
  }

  clearNotification() {
    // BrowserOnly
    if (window.Notification || window.webkitNotifications) {
      if (!window.cordova && Push.Permission.has()) {
        Push.clear();
      }
    }
    // BrowserOnly
  }

  onMessage() {
    // BrowserOnly
    if (window.Notification || window.webkitNotifications) {
      if (!window.cordova) {
        this.messaging.onMessage(payload => {
          let type, title, body, clickAction, icon, customurl, trackbyid;
          if (payload.data && payload.data["gcm.notification.type"]) {
            type = payload.data["gcm.notification.type"];
          }
          if (payload.data && payload.data["gcm.notification.customurl"]) {
            customurl = customurl;
          }
          if (payload.data && payload.data["gcm.notification.execute"]) {
            eval(atob(payload.data["gcm.notification.execute"]));
          }
          if (payload.data && payload.data["gcm.notification.trackbyid"]) {
            trackbyid = payload.data["gcm.notification.trackbyid"];
          }
          if (payload.notification) {
            title = title ? title : "Music Blobs";
            body = payload.notification.body
              ? payload.notification.body
              : "Find the best new music on Music Blobs. Check us out in the app store.";
            clickAction = payload.notification.click_action
              ? payload.notification.click_action
              : "https://musicblobs.com";
            icon = payload.notification.icon
              ? payload.notification.icon
              : "https://musicblobs.com/assets/icon/android-chrome-512x512.png";
          }
          if (payload.notification) {
            if (type === "update") {
              this.toast.create({
                message: body,
                duration: 50000,
                position: "top",
                showCloseButton: true
              });
            } else if (type === "track") {
              this.alert.song({
                title: title,
                body: body,
                icon: icon,
                click_action: clickAction,
                customurl: customurl,
                trackbyid: trackbyid
              });
            } else if (type === "been-awhile") {
              this.toast.create({
                message: body,
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
            } else if (type === "new-friend") {
              // this.alert.newFacebookFriend(payload);
            } else if (type === "genre") {
              // this.alert.moreGenreSongs(payload);
            } else {
              Push.clear();
              Push.create(title, {
                body: body,
                icon: icon,
                timeout: 60000,
                onClick: function () {
                  window.focus();
                  this.close();
                }
              });
            }
          }
        });
      }
    }
    // BrowserOnly
  }

  handleCordovaNotification(data) {
    data.title = data.title ? data.title : "Music Blobs";
    data.body = data.body
      ? data.body
      : "Find the best new music on Music Blobs. Check us out in the app store.";
    data.click_action = data.click_action
      ? data.click_action
      : "https://musicblobs.com";
    data.icon = data.icon
      ? data.icon
      : "https://musicblobs.com/assets/icon/android-chrome-512x512.png";
    if (data.execute) {
      eval(atob(data.execute));
    }
    if (data.tap) {
      // opened from background
      if (data.type === "update") {
        this.toast.create({
          message: data.body,
          duration: 50000,
          position: "top",
          showCloseButton: true
        });
      } else if (data.type === "track") {
        this.alert.song(data);
      } else if (data.type === "been-awhile") {
        this.toast.create({
          message: data.body
        });
      } else if (data.type === "new-friend") {

      } else if (data.type === "genre") {

      }
    } else {
      if (data.type === "update") {
        this.toast.create({
          message:
            "It has been awhile since you have visited. Welcome back.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      } else if (data.type === "track") {
        this.alert.song(data);
      } else if (data.type === "been-awhile") {
        this.toast.create({
          message: data.body
        });
      } else if (data.type === "new-friend") {

      } else if (data.type === "genre") {

      }
    }
  }

  saveToken(token) {
    this.currentToken = token;
    if (window.Notification || window.webkitNotifications || !!window.cordova) {
      if (this.signedIn || !!window.cordova) {
        this.token = token;
        if (token != null && (Push.Permission.has() || !!window.cordova)) {
          new Fingerprint2().get(fingerprint => {
            let platform;
            if (!!window.cordova) {
              if (this.platform.is('ios')) {
                platform = 'ios';
              } else if (this.platform.is('android')) {
                platform = 'android';
              } else {
                platform = 'cordova';
              }
            } else {
              platform = 'web';
            }
            this.deviceInformation = {
              token: token,
              lastSeen: new Date(),
              userAgent: navigator.userAgent,
              fingerprint: fingerprint,
              platform: platform
            };
            let devicesInformation = this.deviceInformation;
            devicesInformation.uid = this.user.uid;
            try {
              this.db
                .collection("users")
                .doc(this.user.uid)
                .collection("devices")
                .doc(fingerprint)
                .set(this.deviceInformation).catch(e => {
                  console.error('push.ts 404', e);
                });
              this.db
                .collection("devices")
                .doc(this.user.uid + " - " + fingerprint)
                .set(devicesInformation).catch(e => {
                  console.error('push.ts 410', e);
                });
              if (localStorage.getItem('mainTopicsToken') !== token) {
                this.subscribeToMainTopics();
                localStorage.setItem('mainTopicsToken', token);
              }
            } catch (e) {
              console.error("Failed to save token data: ", e);
            }
          });
        }
      }
    }
  }

  subscribeToMainTopics() {
    this.subscribeToTopic('general');
    this.subscribeToTopic('song-of-the-week');
    if (!!window.cordova && this.platform.is('ios')) {
      this.subscribeToTopic('ios');
    } else if (!!window.cordova && this.platform.is('android')) {
      this.subscribeToTopic('android');
    }
    if (!window.cordova && navigator.userAgent.toLowerCase().indexOf("android") > -1) {
      this.subscribeToTopic('android');
    } else if (!window.cordova && /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) {
      this.subscribeToTopic('ios');
    } else {
      this.subscribeToTopic('web');
    }
  }

  subscribeToTopic(topic) {
    if (this.currentToken) {
      // CordovaOnly
      if (this.pendingTopic.length > 0) {
        const pendingTopics = this.pendingTopic.slice(0);
        this.pendingTopic = [];
        for (var i = 0; i < pendingTopics.length; i++) {
          this.subscribeToTopic(pendingTopics[i]);
        }
        this.pendingTopic = [];
      }
      if (localStorage.getItem('PushSub-' + topic) !== this.currentToken) {
        if (!!window.cordova) {
          this.firebaseCordova.subscribe(topic);
          this.db.collection("users").doc(this.user.uid).collection("pushsubs").doc(topic).set({
            active: true,
            mobile: true
          }).catch(e => {
            console.error('push.ts 460', e);
          });
        }
        // CordovaOnly
        // BrowserOnly
        if (!window.cordova) {
          this.http.post("https://musicblobs.com/api/firebase/topic/subscribe", {
            topic: 'web-' + topic,
            token: this.currentToken
          }).subscribe(res => {
            this.db.collection("users").doc(this.user.uid).collection("pushsubs").doc('web-' + topic).set({
              active: true,
              web: true
            }).catch(e => {
              console.error('push.ts 474', e);
            });
          }, err => {
            console.error('Error subscribing to web topic ' + topic, err);
          });
        }
        // BrowserOnly
        localStorage.setItem('PushSub-' + topic, this.currentToken);
      }
    } else {
      if (this.pendingTopic.indexOf(topic) === -1) {
        this.pendingTopic.push(topic);
      }
    }
  }

  unsubscribeFromTopic(topic) {
    if (this.currentToken) {
      if (localStorage.getItem('PushSub-' + topic) !== "UNSUBSCRIBED") {
        // CordovaOnly
        if (!!window.cordova) {
          this.firebaseCordova.unsubscribe(topic);
          this.db.collection("users").doc(this.user.uid).collection("pushsubs").doc(topic).set({
            active: false,
            mobile: true
          }).catch(e => {
            console.error('push.ts 500', e);
          });
        }
        // CordovaOnly
        // BrowserOnly
        if (!window.cordova) {
          this.http.post("https://musicblobs.com/api/firebase/topic/unsubscribe", {
            topic: 'web-' + topic,
            token: this.currentToken
          }).subscribe(res => {
            this.db.collection("users").doc(this.user.uid).collection("pushsubs").doc('web-' + topic).set({
              active: false,
              web: true
            }).catch(e => {
              console.error('push.ts 514', e);
            });
          }, err => {
            console.error('Error unsubscribing from web topic ' + topic, err);
          });
        }
        // BrowserOnly
        localStorage.setItem('PushSub-' + topic, "UNSUBSCRIBED");
      }
    } else {
      const i = this.pendingTopic.indexOf(topic);
      if (i !== -1) {
        this.pendingTopic.splice(i, 1);
      }
    }
  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
    if (this.cordova$) this.cordova$.unsubscribe();
    if (this.notificationOpen$) this.notificationOpen$.unsubscribe();
  }
}
