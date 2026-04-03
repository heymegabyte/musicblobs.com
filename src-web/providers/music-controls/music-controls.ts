import { Injectable } from "@angular/core";

import { MessagesProvider } from "../messages/messages";
import { AndroidPermissionsProvider } from "../android-permissions/android-permissions";
//import { FavoritesProvider } from "../favorites/favorites";

// CordovaOnly
import { BackgroundMode } from '@ionic-native/background-mode';
import { ToastProvider } from "../toast/toast";
// CordovaOnly

declare let window;

@Injectable()
export class MusicControlsProvider {
  isPlaying: boolean = false;
  hasLoaded: boolean = false;
  hasInit: boolean = false;
  action;
  forceFavoriteId;
  forceFavorite;
  currentTrack;

  constructor(
    public messages: MessagesProvider,
    // CordovaOnly
    private backgroundMode: BackgroundMode,
    private androidPermissions: AndroidPermissionsProvider,
    private toast: ToastProvider
    // CordovaOnly
  ) {
  }

  init() {
    // CordovaOnly
    if (!!window.cordova) {
      window.favoriteRequestDone = true;
      this.hasInit = true;
      window.MediaSession.subscribe(action => {
        console.log('Music panel subscription action', action);
        this.action = action;
        const message = JSON.parse(action);
        if (message.message === 'music-controls-favorite' || message.message === 'music-controls-unfavorite') {
          if (!window.userCanFavorite) {
            this.closeDialogAndLogin();
          } else if (window.favoriteRequestDone) {
            this.messages.sendFavoriteRequest(message);
            if (message.message === 'music-controls-favorite') {
              this.forceFavoriteId = window.lastTrackPlayed.id;
              this.forceFavorite = true;
            } else {
              this.forceFavoriteId = window.lastTrackPlayed.id;
              this.forceFavorite = false;
            }
            this.createPanel(this.currentTrack);
          }
        } else if (message.message === 'music-controls-share') {
          this.messages.sendShareRequest(message);
        } else {
          this.messages.sendAudioPlayerCommand(message);
        }
      });
      window.MediaSession.listen();
      this.messages.watchAudioFavoriteRequests().subscribe(data => {
        const message = JSON.parse(data);
        if (!window.userCanFavorite) {
          this.closeDialogAndLogin();
        } else if (window.favoriteRequestDone) {
          this.messages.sendFavoriteRequest(message);
          if (message.rating === 0) {
            this.forceFavoriteId = window.lastTrackPlayed.id;
            this.forceFavorite = true;
          } else {
            this.forceFavoriteId = window.lastTrackPlayed.id;
            this.forceFavorite = false;
          }
          this.createPanel(this.currentTrack);
        }
      });
    }
    // CordovaOnly
  }

  isFavorite(track) {
    if (window.lastTrackPlayed.id === this.forceFavoriteId && window.userCanFavorite) {
      return this.forceFavorite;
    } else {
      if (window.userCanFavorite) {
        return window.favoritesMap[track.id] === true;
      } else {
        return false;
      }
    }
  }

  createPanel(track) {
    // CordovaOnly
    if (!!window.cordova) {
      this.currentTrack = track;
      this.androidPermissions.handlePermissions('controls', 'Music controls in the status bar will not work.', 'These permissions are necessary to provide control from the status bar.').then(enabled => {
        if (!this.hasInit) {
          this.init();
        }
        window.MediaSession.create(<any>{
          track: track.title, // optional, default : ''
          artist: track.artist, // optional, default : ''
          cover: track.artcors, // optional, default : nothing
          // cover can be a local path (use fullpath 'file:///storage/emulated/...', or only 'my_image.jpg' if my_image.jpg is in the www folder of your app)
          //			 or a remote url ('http://...', 'https://...', 'ftp://...')
          date: track.releaseDate,

          isPlaying: true, // optional, default : true
          dismissable: true, // optional, default : false
          trackid: track.fileid,
          genre: track.genre,
          mediauri: "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id),
          rating: this.isFavorite(track),
          // hide previous/next/close buttons:
          hasPrev: true, // show previous button, optional, default: true
          hasNext: true, // show next button, optional, default: true
          hasClose: false, // show close button, optional, default: false

          // iOS only, optional
          album: track.album, // optional, default: ''
          duration: (parseInt(track.duration) * 1000).toString(), // optional, default: 0
          elapsed: 0, // optional, default: 0
          hasSkipForward: false, //optional, default: false. true value overrides hasNext.
          hasSkipBackward: false, //optional, default: false. true value overrides hasPrev.
          skipForwardInterval: 15, //optional. default: 0.
          skipBackwardInterval: 15, //optional. default: 0.
          playIcon: 'media_play',
          pauseIcon: 'media_pause',
          prevIcon: 'media_prev',
          nextIcon: 'media_next',
          closeIcon: 'media_close',
          notificationIcon: 'notification',
          // Android only, optional
          // text displayed in the status bar when the notification (and the ticker) are updated
          ticker: "Shoutout to Luz"
        }, () => {
          this.hasLoaded = true;
        }, e => {
          console.error('Error creating music panel', e);
        });
      });
    }
    // CordovaOnly

  }

  closeDialogAndLogin() {
    // CordovaOnly
    if (!!window.cordova) {
      this.backgroundMode.moveToForeground();
      window.MediaSession.login(() => {
        this.toast.create({
          message: "Must be logged in to add a favorite song"
        });
        this.messages.openEmailLogin();
      }, (e) => {
        console.error('Error closing dialog and logging in', e);
      });
    }
    // CordovaOnly
  }

  setProgress(progress: number) {
    if (!!window.cordova && this.hasLoaded) {
      window.MediaSession.updatePosition(progress, () => { }, (e) => { console.error('Error updating progress.', e) });
    }
  }

  updateIsPlaying(playing: boolean) {
    // CordovaOnly
    if (playing !== this.isPlaying && !!window.cordova && this.hasLoaded) {
      window.MediaSession.updateIsPlaying(playing);
      this.isPlaying = playing;
    }
    // CordovaOnly
  }
}
