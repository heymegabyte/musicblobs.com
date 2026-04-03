import { Injectable, OnDestroy } from "@angular/core";
import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';

import { LoginProvider } from "../login/login";
import { MessagesProvider } from "../messages/messages";
import { FirebaseMusicProvider } from "../firebase-music/firebase-music";
import { AudioPlayerProvider } from "../audio-player/audio-player";
import { PushProvider } from "../push/push";

declare let window;

@Injectable()
export class FavoritesProvider implements OnDestroy {
  favorites = [];
  otherUserFavorite = [];
  public favoritesMap = {};
  public otherUserFavoritesMap = {};
  favorites$;
  uid;
  auth$;
  noFavorites: boolean = true;
  noFavoritesOtherUser: boolean = true;
  otherUserFavorites$;
  indexAdds = 0;
  favoriteRequests$;
  currentFavoriteRequest;
  favoriteRequestDone: boolean = true;
  favoriteTrack;

  constructor(
    public messages: MessagesProvider,
    public authProvider: LoginProvider,
    public afAuth: AngularFireAuth,
    public db: AngularFirestore,
    private musicProvider: FirebaseMusicProvider,
    public audioPlayer: AudioPlayerProvider,
    private pushNotifications: PushProvider
  ) {
    this.init();
  }

  init() {
    this.favoriteRequests$ = this.messages.watchFavoriteRequests().subscribe(data => {
      this.favoriteTrack = window.lastTrackPlayed;
      if (data.message === 'music-controls-favorite' || data.message === 0) {
        this.currentFavoriteRequest = data.message;
        if (this.favoriteRequestDone) {
          window.favoriteRequestDone = false;
          this.addFavorite(this.favoriteTrack).then(() => {
            window.favoriteRequestDone = true;
          }).catch(e => {
            window.favoriteRequestDone = true;
          });
        }
      } else if (data.message === 'music-controls-unfavorite' || data.message === 1) {
        this.currentFavoriteRequest = data.message;
        if (this.favoriteRequestDone) {
          window.favoriteRequestDone = false;
          this.removeFavorite(this.favoriteTrack).then(() => {
            window.favoriteRequestDone = true;
          }).catch(e => {
            window.favoriteRequestDone = true;
          });
        }
      }
    });
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      this.uid = user.uid;
      this.favorites$ = this.db
        .collection("users")
        .doc(this.uid)
        .collection("favorites", ref =>
          ref.where("favorite", "==", true).orderBy("favoriteIndex", "desc")
        )
        .snapshotChanges()
        .subscribe(data => {
          if (data.length > 0) {
            this.noFavorites = false;
          }
          this.favorites = data.map(x => {
            return {
              favdoc: x.payload.doc,
              favdocid: x.payload.doc.id,
              ...x.payload.doc.data()
            };
          });
          this.favoritesMap = {};
          for (let i = 0; i < this.favorites.length; i++) {
            this.favoritesMap[this.favorites[i].id] = this.favorites[
              i
            ].favorite;
          }
          window.favoritesMap = this.favoritesMap;
          this.messages.songRefresh();
          this.messages.notifyFavoritesPage(true);
        }, err => {
          console.error('favorites.ts 101', err);
        });
    }, err => {
      console.error('favorites.ts 104', err);
    });
  }

  updateFavoriteIndex(docid, sortindex) {
    if (!sortindex || !isNaN(sortindex)) sortindex = 1;
    this.db.collection("users").doc(this.uid).collection("favorites").doc(docid).update({
      favoriteIndex: sortindex
    }).catch(e => {
      console.error('error updating favorite index', e);
    })
  }

  otherUserFavorites(uid) {
    return new Promise(resolve => {
      this.otherUserFavorites$ = this.db.collection("users").doc(uid).collection("favorites", ref =>
        ref.where("favorite", "==", true).orderBy("timeFavorited", "desc")
      )
        .valueChanges()
        .subscribe(data => {
          if (data.length > 0) {
            this.noFavoritesOtherUser = false;
          }
          this.otherUserFavorite = data;
          resolve(data);
          //this.messages.songRefresh();
          //this.messages.notifyFavoritesPage(true);
        }, err => {
          console.error('favorites.ts 128', err);
        });
    });
  }

  addFavorite(track, collection = "playStats") {
    if (this.authProvider.signedIn) {
      this.pushNotifications.subscribeToTopic('favoriter');
      if (collection !== "favorites") {
        this.addFavorite(track, "favorites");
      } else {
        if (window.location.pathname.substring(0, 12) === '/visualizer/') {
          if (track.id === this.audioPlayer.playlist[this.audioPlayer.playlistIndex].id) {
            if (this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites) {
              this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites++;
            } else {
              this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites = 1;
            }
          }
        }
      }
      return this.db
        .collection("users")
        .doc(this.uid)
        .collection(collection)
        .doc(track.id)
        .ref.get()
        .then(doc => {
          if (doc.exists) {
            let favoriteData = {
              lastUpdated: new Date(),
              favorite: true,
              timeFavorited: new Date(),
              favoriteIndex: this.authProvider.userData.favoriteIndex + 1
            };
            this.addToFavoriteIndex();
            return this.db
              .collection("users")
              .doc(this.uid)
              .collection(collection)
              .doc(track.id)
              .update(favoriteData)
              .then(
                (): any => {
                  if (collection === "playStats") {
                    this.musicProvider.addToFavoriteCount(track);
                    return this.db
                      .collection("music")
                      .doc(track.id)
                      .collection("usersWhoFavor")
                      .doc(this.uid)
                      .set({
                        lastModified: new Date(),
                        uid: this.uid,
                        favorite: true
                      }).catch(e => {
                        console.error('favorites.ts 182', e);
                      });
                  } else {
                    return new Promise(resolve => resolve());
                  }
                }
              ).catch(e => {
                console.error('favorites.ts 189', e);
              });
          } else {
            let favoriteData = {
              lastUpdated: new Date(),
              plays: 0,
              favorite: true,
              finishes: 0,
              id: track.id,
              timeFavorited: new Date(),
              favoriteIndex: this.authProvider.userData.favoriteIndex + 1
            };
            this.addToFavoriteIndex();
            return this.db
              .collection("users")
              .doc(this.uid)
              .collection(collection)
              .doc(track.id)
              .set(favoriteData)
              .then(
                (): any => {
                  if (collection === "playStats") {
                    this.musicProvider.addToFavoriteCount(track);
                    return this.db
                      .collection("music")
                      .doc(track.id)
                      .collection("usersWhoFavor")
                      .doc(this.uid)
                      .set({
                        lastModified: new Date(),
                        uid: this.uid,
                        favorite: true
                      }).catch(e => {
                        console.error('favorites.ts 218', e);
                      });
                  } else {
                    return new Promise(resolve => resolve());
                  }
                }
              ).catch(e => {
                console.error('favorites.ts 225', e);
              });
          }
        }).catch(e => {
          console.error('favorites.ts 225', e);
        });
    }
  }

  addToFavoriteIndex() {
    this.indexAdds++;
    const favoriteIndex = this.authProvider.userData.favoriteIndex + 1 + this.indexAdds;
    this.db.collection("users").doc(this.uid).update({
      favoriteIndex: favoriteIndex
    }).catch(e => {
      console.error('favorites.ts 244', e);
    });
  }

  removeFavorite(track, collection = "playStats") {
    if (this.authProvider.signedIn) {
      if (collection !== "favorites") {
        this.removeFavorite(track, "favorites");
      } else {
        if (this.audioPlayer.playlist[this.audioPlayer.playlistIndex] && this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites) {
          this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites--;
        } else {
          if (this.audioPlayer.playlist[this.audioPlayer.playlistIndex]) {
            this.audioPlayer.playlist[this.audioPlayer.playlistIndex].favorites = 0;
          }
        }
      }
      return this.db
        .collection("users")
        .doc(this.uid)
        .collection(collection)
        .doc(track.id)
        .ref.get()
        .then(doc => {
          if (doc.exists) {
            let favoriteData = {
              lastUpdated: new Date(),
              favorite: false
            };
            return this.db
              .collection("users")
              .doc(this.uid)
              .collection(collection)
              .doc(track.id)
              .update(favoriteData)
              .then(
                (): any => {
                  if (collection === "playStats") {
                    this.musicProvider.subtractFromFavoriteCount(track);
                    return this.db
                      .collection("music")
                      .doc(track.id)
                      .collection("usersWhoFavor")
                      .doc(this.uid)
                      .set({
                        lastModified: new Date(),
                        uid: this.uid,
                        favorite: false
                      }).catch(e => {
                        console.error('favorites.ts 293', e);
                      });
                  } else {
                    return new Promise(resolve => resolve());
                  }
                }
              ).catch(e => {
                console.error('favorites.ts 298', e);
              });
          } else {
            let favoriteData = {
              lastUpdated: new Date(),
              plays: 0,
              favorite: false,
              finishes: 0,
              id: track.id
            };
            return this.db
              .collection("users")
              .doc(this.uid)
              .collection(collection)
              .doc(track.id)
              .set(favoriteData)
              .then(
                (): any => {
                  if (collection === "playStats") {
                    return this.db
                      .collection("music")
                      .doc(track.id)
                      .collection("usersWhoFavor")
                      .doc(this.uid)
                      .set({
                        lastModified: new Date(),
                        uid: this.uid,
                        favorite: false
                      }).catch(e => {
                        console.error('favorites.ts 329', e);
                      });
                  } else {
                    return new Promise(resolve => resolve());
                  }
                }
              ).catch(e => {
                console.error('favorites.ts 336', e);
              });
          }
        }).catch(e => {
          console.error('favorites.ts 340', e);
        });
    }
  }

  ngOnDestroy() {
    if (this.otherUserFavorites$) this.otherUserFavorites$.unsubscribe();
    if (this.auth$) this.auth$.unsubscribe();
    if (this.favorites$) this.favorites$.unsubscribe();
    if (this.favoriteRequests$) this.favoriteRequests$.unsubscribe();
  }
}
