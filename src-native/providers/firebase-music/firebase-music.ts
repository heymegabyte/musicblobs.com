
import { map, switchMap } from 'rxjs/operators';
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { AngularFirestore } from '@angular/fire/firestore';
import * as firebase from "firebase/app";
import { combineLatest, BehaviorSubject, Observable } from "rxjs";
import { MessagesProvider } from "../messages/messages";

import { CONFIG } from "../../constants/config";

declare let window;
@Injectable()
export class FirebaseMusicProvider {
  allMusic = [];
  channels: Observable<any[]>;
  channel: Observable<any[]>;
  favorites: Observable<any[]>;
  filter$: BehaviorSubject<string | null> = new BehaviorSubject(localStorage.getItem("defaultSortBy") === null ? "highestscore" : localStorage.getItem("defaultSortBy"));
  musicCollection: string = "music";
  collection;
  _addToPlayCount;

  constructor(
    public firestore: AngularFirestore,
    private http: HttpClient,
    private messages: MessagesProvider
  ) { }


  getMusic(service: string, chart: string, startAfter: any) {
    return combineLatest(this.filter$).pipe(switchMap(([orderBy]) => {
      this.collection = this.firestore.collection(this.musicCollection, ref => {
        return this.generateQuery(
          ref,
          service,
          chart,
          orderBy,
          false,
          startAfter
        );
      });
      return this.collection.snapshotChanges().pipe(map((data: any) => {
        return data.map((x: any) => ({
          doc: x.payload.doc,
          id: x.payload.doc.id,
          ...x.payload.doc.data()
        }));
      }));
    }));
  }

  getAllMusic(startAfter = false) {
    return combineLatest(this.filter$).pipe(switchMap(([orderBy]) =>
      this.firestore
        .collection(this.musicCollection, ref => {
          return this.generateQuery(
            ref,
            "All",
            "All",
            orderBy,
            false,
            startAfter
          );
        })
        .snapshotChanges()
        .pipe(map(data => {
          return data.map((x: any) => ({
            doc: x.payload.doc,
            id: x.payload.doc.id,
            ...x.payload.doc.data()
          }));
        }))
    ));
  }

  getSongByID(id: string) {
    return this.firestore
      .collection(this.musicCollection)
      .doc(id)
      .snapshotChanges()
      .pipe(map((data: any) => {
        if (data.payload.exists) {
          return {
            id: data.payload.id,
            sortindex: 0,
            ...data.payload.data()
          };
        } else {
          return false;
        }
      }));
  }

  addToPlayCount(track) {
    if (!firebase.auth().currentUser) {
      throw new Error("Not authenticated. Can not add to play count.");
    }
    if (window.userData && window.userData.lastFMSessionKey && window.userData.lastFMUsername) {
      const nowPlayingData: any = {
        artist: track.artist,
        title: track.title,
        mbid: track.mbid,
        duration: track.duration,
        album: track.album,
        lastFMUsername: window.userData.lastFMUsername,
        lastFMSessionKey: window.userData.lastFMSessionKey
      }
      firebase
        .auth()
        .currentUser.getIdToken()
        .then(token => {
          const httpOptions = {
            headers: new HttpHeaders({
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            })
          };
          this.http
            .post(
              CONFIG.api + "/lastfm/nowplaying",
              JSON.stringify(nowPlayingData),
              httpOptions
            )
            .subscribe();
        });
    }
    clearTimeout(this._addToPlayCount);
    this._addToPlayCount = setTimeout(() => {
      return firebase
        .auth()
        .currentUser.getIdToken()
        .then(token => {
          const httpOptions = {
            headers: new HttpHeaders({
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            })
          };
          const playPostData: any = {
            id: track.id,
            chart: track.chart,
            service: track.service,
            artist: track.artist,
            album: track.album,
            title: track.title,
            mbid: track.mbid,
            duration: track.duration
          }
          if (window.userData && window.userData.lastFMSessionKey && window.userData.lastFMUsername) {
            playPostData.lastFMSessionKey = window.userData.lastFMSessionKey;
            playPostData.lastFMUsername = window.userData.lastFMUsername;
          }
          this.http
            .post(
              CONFIG.api + "/play/add",
              JSON.stringify(playPostData),
              httpOptions
            )
            .subscribe();
        });
    }, (track.duration * 1000 / 2) + 5000);
  }

  addToFavoriteCount(track) {
    if (!firebase.auth().currentUser) {
      throw new Error("Not authenticated. Can not add to favorite count.");
    }
    return firebase
      .auth()
      .currentUser.getIdToken()
      .then(token => {
        const httpOptions = {
          headers: new HttpHeaders({
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          })
        };
        const favoritePostData: any = {
          id: track.id,
          chart: track.chart,
          service: track.service,
          artist: track.artist,
          title: track.title
        }
        if (window.userData && window.userData.lastFMSessionKey && window.userData.lastFMUsername) {
          favoritePostData.lastFMSessionKey = window.userData.lastFMSessionKey;
          favoritePostData.lastFMUsername = window.userData.lastFMUsername;
        }
        this.http
          .post(
            CONFIG.api + "/favorite/add",
            JSON.stringify(favoritePostData),
            httpOptions
          )
          .subscribe();
      });
  }

  subtractFromFavoriteCount(track) {
    if (!firebase.auth().currentUser) {
      throw new Error(
        "Not authenticated. Can not subtract from favorite count."
      );
    }
    return firebase
      .auth()
      .currentUser.getIdToken()
      .then(token => {
        const httpOptions = {
          headers: new HttpHeaders({
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
          })
        };
        const favoritePostData: any = {
          id: track.id,
          chart: track.chart,
          service: track.service,
          artist: track.artist,
          title: track.title
        }
        if (window.userData && window.userData.lastFMSessionKey && window.userData.lastFMUsername) {
          favoritePostData.lastFMSessionKey = window.userData.lastFMSessionKey;
          favoritePostData.lastFMUsername = window.userData.lastFMUsername;
        }
        this.http
          .post(
            CONFIG.api + "/favorite/remove",
            JSON.stringify(favoritePostData),
            httpOptions
          )
          .subscribe();
      });
  }

  changeFilter(filter: string | null) {
    this.messages.sortChanged();
    this.filter$.next(filter);
  }

  generateQuery(
    ref,
    service: string,
    chart: string,
    orderBy: string,
    chartIsGenre: boolean,
    startAfter: any
  ) {
    let query: firebase.firestore.Query = ref;
    if (chartIsGenre) {
      query = query.where("genre", "==", chart);
    } else if (service === "All" && chart === "All") {
      // Do nothing
    } else if (service === "HypeM" && chart === "Popular") {
      query = query.where("on." + service + " - " + chart, "==", true);
    } else if (service === "SoundCloud" && chart === "All Music") {
      query = query.where("on." + service + " - " + chart, "==", true);
    } else if (service === "Music Blobs" && chart === "All Uploads") {
      query = query.where("on.Uploads - All Uploads", "==", true);
    } else {
      query = query.where("service", "==", service).where("chart", "==", chart);
    }

    query = query.where("available", "==", true);
    if (orderBy === "highestscore") {
      query = query.orderBy("musicblob", "desc");
    } else if (orderBy === "lowestscore") {
      query = query.orderBy("musicblob");
    } else if (orderBy === "mosthours") {
      query = query.orderBy("hoursNumberOne", "desc");
    } else if (orderBy === "leasthours") {
      query = query.orderBy("hoursNumberOne");
    } else if (orderBy === "mostplays") {
      query = query.orderBy("plays", "desc");
    } else if (orderBy === "leastplays") {
      query = query.orderBy("plays");
    } else if (orderBy === "mostfavorites") {
      query = query.orderBy("favorites", "desc");
    } else if (orderBy === "leastfavorites") {
      query = query.orderBy("favorites");
    } else if (orderBy === "songnameaz") {
      query = query.orderBy("title");
    } else if (orderBy === "songnameza") {
      query = query.orderBy("title", "desc");
    } else if (orderBy === "artistnameaz") {
      query = query.orderBy("artist");
    } else if (orderBy === "artistnameza") {
      query = query.orderBy("artist", "desc");
    } else if (orderBy === "newest") {
      query = query.orderBy("firstSeen");
    } else if (orderBy === "oldest") {
      query = query.orderBy("firstSeen", "desc");
    }
    query = query.limit(14);
    if (startAfter !== false) {
      query = query.startAfter(startAfter);
    }
    return query;
  }
}
