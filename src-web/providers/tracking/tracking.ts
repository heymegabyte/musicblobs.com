import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
// CordovaOnly
import { Firebase } from "@ionic-native/firebase";
// CordovaOnly
import { AngularFirestore } from '@angular/fire/firestore';
import Fingerprint2 from "fingerprintjs2";
import firebase from "firebase/app";
import "firebase/auth";

import { MessagesProvider } from "../messages/messages";

declare let window;

@Injectable()
export class TrackingProvider {
  fingerprint;
  locationData;
  loginTime;
  logoutTime;
  uid = "";
  geo$;
  _trackPlay;

  constructor(
    public db: AngularFirestore,
    // CordovaOnly
    public firebase: Firebase,
    // CordovaOnly
    private http: HttpClient,
    private messages: MessagesProvider
  ) {
    this.init();
  }

  init() {
    new Fingerprint2().get(fingerprint => {
      this.fingerprint = fingerprint;
    });
  }

  trackPage(page: string) {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebase.setScreenName(page);
      // CordovaRemove
    }
    // CordovaOnly

    // !window.cordova automatically tracked with Google Tag Manager
  }

  trackPlay(track, fullTrackInfo) {
    clearTimeout(this._trackPlay);
    this._trackPlay = setTimeout(() => {
      // CordovaOnly
      // CordovaRemove
      if (!!window.cordova) {
        this.firebase.logEvent("track_play", {
          track_title: track.title + " - " + track.artist
        });
        // CordovaRemove
      }
      // CordovaOnly

      // BrowserOnly
      if (!window.cordova) {
        window.dataLayer.push({
          event: "track_play",
          track_title: track.title + " - " + track.artist
        });
      }
      // BrowserOnly
      if (this.uid !== "") {
        let historyData = {
          ts: new Date(),
          loginTime: this.loginTime,
          uid: this.uid,
          action: "Played track",
          track: fullTrackInfo.id
        };
        if (window.favoritesMap[fullTrackInfo.id]) {
          this.db.collection("users").doc(this.uid).collection("favorites").doc(fullTrackInfo.id).ref.get().then((doc) => {
            if (doc.exists) {
              const plays = doc.data().plays + 1;
              this.db.collection("users").doc(this.uid).collection("favorites").doc(fullTrackInfo.id).update({
                plays: plays
              }).catch(e => {
                console.error('Error updating favorites fullTrackInfo', e);
              });
            } else {
              console.warn('Attempted to add to play count for UID ' + this.uid + ' favorite that does not exist ' + fullTrackInfo.id);
            }
          }).catch(e => {
            console.error('Error acquiring favorites fullTrackInfo', e);
          });
        }
        this.db
          .collection("users")
          .doc(this.uid)
          .collection("userHistory")
          .doc(new Date().getTime() + " - Played track")
          .set(historyData).catch(e => {
            console.error('Error setting historyData', e);
          });
        this.db
          .collection("users")
          .doc(this.uid)
          .collection("playStats")
          .doc(fullTrackInfo.id)
          .ref.get()
          .then(doc => {
            if (doc.exists) {
              const trackData = doc.data();
              const plays = trackData.plays + 1;
              let mediaData = {
                lastUpdated: new Date(),
                plays: plays
              };
              this.db
                .collection("users")
                .doc(this.uid)
                .collection("playStats")
                .doc(fullTrackInfo.id)
                .update(mediaData).catch(e => {
                  console.error('Error updating playStats', e);
                });
            } else {
              let mediaData = {
                lastUpdated: new Date(),
                plays: 1,
                finishes: 0,
                favorite: false,
                id: fullTrackInfo.id
              };
              this.db
                .collection("users")
                .doc(this.uid)
                .collection("playStats")
                .doc(fullTrackInfo.id)
                .set(mediaData).catch(e => {
                  console.error('Error setting playStats', e);
                });
            }
          }).catch(e => {
            console.error('Error getting playStats', e);
          });
      }
    }, 30000);
  }

  trackFinish(track, fullTrackInfo) {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebase.logEvent("track_finish", {
        track_title: track.title + " - " + track.artist
      });
      // CordovaRemove
    }
    // CordovaOnly
    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      window.dataLayer.push({
        event: "track_finish",
        track_title: track.title + " - " + track.artist
      });
      // BrowserRemove
    }



    // BrowserOnly
    if (this.uid !== "") {
      let historyData = {
        ts: new Date(),
        loginTime: this.loginTime,
        uid: this.uid,
        action: "Finished track",
        track: fullTrackInfo.id
      };
      if (window.favoritesMap[fullTrackInfo.id]) {
        this.db.collection("users").doc(this.uid).collection("favorites").doc(fullTrackInfo.id).ref.get().then((doc) => {
          if (doc.exists) {
            const finishes = doc.data().finishes + 1;
            this.db.collection("users").doc(this.uid).collection("favorites").doc(fullTrackInfo.id).update({
              finishes: finishes
            }).catch(e => {
              console.error('Error setting finishes', e);
            });
          } else {
            console.warn('Attempted to add to song finish count for UID ' + this.uid + ' favorite that does not exist ' + fullTrackInfo.id);
          }
        }).catch(e => {
          console.error('Error getting favorites fulltrackinfo', e);
        });
      }
      this.db
        .collection("users")
        .doc(this.uid)
        .collection("userHistory")
        .doc(new Date().getTime() + " - Finished track")
        .set(historyData).catch(e => {
          console.error('Error setting finished track', e);
        });
      this.db
        .collection("users")
        .doc(this.uid)
        .collection("playStats")
        .doc(fullTrackInfo.id)
        .ref.get()
        .then(doc => {
          if (doc.exists) {
            const trackData = doc.data();
            const finishes = trackData.finishes + 1;
            let mediaData = {
              lastUpdated: new Date(),
              finishes: finishes
            };
            this.db
              .collection("users")
              .doc(this.uid)
              .collection("playStats")
              .doc(fullTrackInfo.id)
              .update(mediaData).catch(e => {
                console.error('Error updating playStats', e);
              });
          } else {
            let mediaData = {
              lastUpdated: new Date(),
              favorite: false,
              finishes: 1,
              id: fullTrackInfo.id
            };
            this.db
              .collection("users")
              .doc(this.uid)
              .collection("playStats")
              .doc(fullTrackInfo.id)
              .set(mediaData).catch(e => {
                console.error('Error settings playStats', e);
              });
          }
        }).catch(e => {
          console.error('Error getting playStats 2', e);
        });
    }
  }

  setUserID(userID, uid) {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebase.setUserId(userID);
      // CordovaRemove
    }
    // CordovaOnly
    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      window.dataLayer.push({
        user_id: userID
      });
      // BrowserRemove
    }
    // BrowserOnly
    this.uid = uid;
  }

  trackLogin(userID, uid) {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebase.logEvent("user_logged_in", {
        user_id: userID
      });
      // CordovaRemove
    }
    // CordovaOnly

    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {

      window.dataLayer.push({
        event: "user_logged_in",
        user_id: userID
      });
      // BrowserRemove
    }

    // BrowserOnly
    this.loginTime = new Date();
    if (this.locationData) {
      let historyData = {
        geo: this.locationData,
        ts: new Date(),
        loginTime: this.loginTime,
        uid: uid,
        action: "Logged in"
      };
      this.db
        .collection("users")
        .doc(uid)
        .collection("userHistory")
        .doc(new Date().getTime() + " - Logged in")
        .set(historyData).catch(e => {
          console.error('Error setting historyData', e);
        });
    } else {
      setTimeout(() => {
        try {
          if (!firebase.auth().currentUser.isAnonymous) {
            if (this.locationData) {
              let historyData = {
                geo: this.locationData,
                ts: new Date(),
                loginTime: this.loginTime,
                uid: uid,
                action: "Logged in"
              };
              this.db
                .collection("users")
                .doc(uid)
                .collection("userHistory")
                .doc(new Date().getTime() + " - Logged in")
                .set(historyData).catch(e => {
                  console.error('Error setting historyData', e);
                });
            } else {
              let historyData = {
                ts: new Date(),
                loginTime: this.loginTime,
                uid: uid,
                action: "Logged in"
              };
              this.db
                .collection("users")
                .doc(uid)
                .collection("userHistory")
                .doc(new Date().getTime() + " - Logged in")
                .set(historyData).catch(e => {
                  console.error('Error setting historyData', e);
                });
            }
          }
        } catch (e) {
          console.warn('Failed to add data to Firestore - most likely the user signed out before data could be saved.', e);
        }
      }, 8000);
    }
  }

  trackLogout(userID, uid) {
    this.uid = "";
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.firebase.logEvent("user_logged_out", {
        user_id: userID
      });
      // CordovaRemove
    }
    // CordovaOnly

    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      window.dataLayer.push({
        event: "user_logged_out",
        user_id: userID
      });
      // BrowserRemove
    }
    // BrowserOnly
    this.logoutTime = new Date().getTime();
    if (this.locationData) {
      let historyData = {
        geo: this.locationData,
        ts: new Date(),
        logoutTime: this.logoutTime,
        loginTime: this.loginTime,
        uid: uid,
        action: "Logged out"
      };
      this.db
        .collection("users")
        .doc(uid)
        .collection("userHistory")
        .doc(new Date().getTime() + " - Logged out")
        .set(historyData).catch(e => {
          console.error('Error setting historyData', e);
        });
    } else {
      setTimeout(() => {
        try {
          if (this.locationData) {
            let historyData = {
              geo: this.locationData,
              ts: new Date(),
              logoutTime: this.logoutTime,
              loginTime: this.loginTime,
              uid: uid,
              action: "Logged out"
            };
            this.db
              .collection("users")
              .doc(uid)
              .collection("userHistory")
              .doc(new Date().getTime() + " - Logged out")
              .set(historyData).catch(e => {
                console.error('Error setting historyData', e);
              });
          } else {
            let historyData = {
              ts: new Date(),
              logoutTime: this.logoutTime,
              loginTime: this.loginTime,
              uid: uid,
              action: "Logged out"
            };
            this.db
              .collection("users")
              .doc(uid)
              .collection("userHistory")
              .doc(new Date().getTime() + " - Logged out")
              .set(historyData).catch(e => {
                console.error('Error setting historyData', e);
              });
          }
        } catch (e) {
          console.warn('Failed to add data to Firestore - most likely the user signed out before data could be saved.', e);
        }
      }, 8000);
    }
  }

  saveLocation(uid) {
    this.geo$ = this.http.get("https://ipinfo.io").subscribe((data: any) => {
      this.locationData = {
        country: data.country,
        city: data.city,
        geo: data.loc,
        region: data.region,
        ip: data.ip,
        updated: new Date(),
        fingerprint: this.fingerprint
      };
      const userCreated$ = this.messages
        .watchUserCreated()
        .subscribe(created => {
          if (created === true) {
            this.db
              .collection("users")
              .doc(uid)
              .update({ latestGeo: this.locationData }).catch(e => {
                console.error('Error updating latestGeo', e);
              });
            this.db
              .collection("users")
              .doc(uid)
              .collection("geo")
              .doc(data.ip)
              .set(this.locationData).catch(e => {
                console.error('Error setting locationData', e);
              });
          }
          userCreated$.unsubscribe();
        });
    }, err => {
      console.error('tracking.ts 473', err);
    });
  }

  ngOnDestroy() {
    if (this.geo$) this.geo$.unsubscribe();
  }
}
