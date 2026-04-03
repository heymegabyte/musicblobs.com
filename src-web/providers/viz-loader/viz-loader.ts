import { Injectable } from '@angular/core';
import { AngularFirestore } from "@angular/fire/firestore";

import { AudioPlayerProvider } from "../audio-player/audio-player";
import { ToastProvider } from "../toast/toast";
import { MessagesProvider } from "../messages/messages";
import { MetaProvider } from "../meta/meta";
import { FirebaseMusicProvider } from "../firebase-music/firebase-music";

declare let window;
@Injectable()
export class VizLoaderProvider {
  track: any;
  music$;
  _unsubscriber;

  constructor(
    private db: AngularFirestore,
    private audioPlayer: AudioPlayerProvider,
    private toast: ToastProvider,
    private messages: MessagesProvider,
    private meta: MetaProvider,
    private musicProvider: FirebaseMusicProvider
  ) {
    this.messages.watchLoadTrack().subscribe(data => {
      this.loadTrackByID(data).then(() => {
        this.messages.changePage({
          page: "visualizer",
          song: data
        });
        this.meta.updateSongMeta(this.track);
        const firstKey = Object.keys(this.track.on)[0];
        const service = firstKey.substring(0, firstKey.indexOf(" - "));
        const channel = firstKey.substring(firstKey.indexOf(" - ") + 3);
        this.music$ = this.musicProvider
          .getMusic(service, channel, false)
          .subscribe((data: any) => {
            let addToData = true;
            for (var i = 0; i < data.length; i++) {
              if (data[i].srccors === this.track.srccors) {
                data.splice(i, 1);
                data.unshift(this.track);
                addToData = false;
              }
            }
            if (addToData) {
              data.unshift(this.track);
            }
            this.audioPlayer.setPlaylist(data);
            this.audioPlayer.playlistDate = new Date();
            this.audioPlayer.playlistMeta.service = service;
            this.audioPlayer.playlistMeta.channel = channel;
            if (!window.similarMusicAdded) {
              window.similarMusicAdded = true;
              this.toast.create({
                message: "Similar music has been added to the playlist. Enjoy!",
                duration: 6767,
                position: "bottom"
              });
            }
            if (data.length === 14) {
              this.music$.unsubscribe();
            }
            clearTimeout(this._unsubscriber);
            this._unsubscriber = setTimeout(() => {
              if (this.music$) this.music$.unsubscribe();
            }, 1400);
          }, err => {
            console.error('viz-loader.ts 69', err);
          });
      });
    });
  }

  loadTrackByID(id) {
    return new Promise(resolve => {
      this.db.collection("music").doc(id).ref.get().then(async doc => {
        if (doc.exists) {
          this.track = doc.data();
          this.track.id = doc.id;
          this.playSong(this.track);
          resolve();
        } else {
          this.toast.create({
            message: "Error loading track."
          });
          console.error('Error loading track by ID for ' + id);
          resolve();
        }
      }).catch(e => {
        console.error('viz-loader.ts 89', e);
      });;
    });
  }

  loadTrackWithTrack(track) {
    return new Promise(resolve => {
      this.playSong(track);
      this.messages.changePage({
        page: "visualizer",
        song: track.id
      });
      this.track = track;
      this.meta.updateSongMeta(this.track);
      const firstKey = Object.keys(this.track.on)[0];
      const service = firstKey.substring(0, firstKey.indexOf(" - "));
      const channel = firstKey.substring(firstKey.indexOf(" - ") + 3);
      this.music$ = this.musicProvider
        .getMusic(service, channel, false)
        .subscribe((data: any) => {
          let addToData = true;
          for (var i = 0; i < data.length; i++) {
            if (data[i].srccors === this.track.srccors) {
              data.splice(i, 1);
              data.unshift(this.track);
              addToData = false;
            }
          }
          if (addToData) {
            data.unshift(this.track);
          }
          this.audioPlayer.setPlaylist(data);
          this.audioPlayer.playlistDate = new Date();
          this.audioPlayer.playlistMeta.service = service;
          this.audioPlayer.playlistMeta.channel = channel;
          if (!window.similarMusicAdded) {
            window.similarMusicAdded = true;
            this.toast.create({
              message: "Similar music has been added to the playlist. Enjoy!",
              duration: 6767,
              position: "bottom"
            });
          }
          if (data.length === 14) {
            this.music$.unsubscribe();
          }
          clearTimeout(this._unsubscriber);
          this._unsubscriber = setTimeout(() => {
            if (this.music$) this.music$.unsubscribe();
          }, 1400);
        }, err => {
          console.error('viz-loader.ts 142', err);
        });
      resolve();
    });
  }

  playSong(track) {
    this.audioPlayer.setPlaylist([track]);
    this.audioPlayer.playSong(track, false, false, 0, true);
    this.audioPlayer.playlistDate = new Date();
    const firstKey = Object.keys(track.on)[0];
    const service = firstKey.substring(0, firstKey.indexOf(" - "));
    const channel = firstKey.substring(firstKey.indexOf(" - ") + 3);
    this.audioPlayer.playlistMeta.service = service;
    this.audioPlayer.playlistMeta.channel = channel;
    this.audioPlayer.playerOpen = true;
  }

  ngOnDestroy() {
    if (this.music$) this.music$.unsubscribe();
  }

}
