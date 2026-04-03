import {
  Component,
  Input,
  Output,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  OnInit,
  OnDestroy,
  EventEmitter
} from "@angular/core";

import { Platform } from "ionic-angular";

import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { LoginProvider } from "../../providers/login/login";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { MessagesProvider } from "../../providers/messages/messages";
import { DeviceFeedback } from "@ionic-native/device-feedback";

declare let window;

@Component({
  selector: "music-card",
  templateUrl: "music-card.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MusicCardComponent implements OnInit, OnDestroy {
  @Input("track") track;
  @Input("index") i;
  @Input("favorites") isFavorite;
  @Input("dateTrigger") dateTrigger;
  @Output() changeFavorite = new EventEmitter<any>();
  delayedExecution;
  toggleFinished: boolean = true;
  _refresher;
  _refresherTimeout;
  mouseOver: boolean = false;
  pulsingHeart: boolean = false;
  favorites$;

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private cd: ChangeDetectorRef,
    private authService: LoginProvider,
    private favorites: FavoritesProvider,
    private toast: ToastProvider,
    private actionSheet: ActionSheetProvider,
    private messages: MessagesProvider,
    private feedback: DeviceFeedback,
    private platform: Platform
  ) { }

  ngOnInit() {
    this.isFavorite = this.favorites.favoritesMap[this.track.id];
    this.favorites$ = this.messages.watchFavoriteUpdates().subscribe(() => {
      this.isFavorite = this.favorites.favoritesMap[this.track.id];
      this.changeFavorite.emit({
        favorite: this.isFavorite,
        id: this.track.id
      });
    });
  }

  vibrateDevice() {
    if(!!window.cordova && this.platform.is("android")) {
      this.feedback.haptic(1);
    }
  }

  togglePlay(track, index) {
    this.vibrateDevice();
    if (index !== this.audioPlayer.playlistIndex) {
      this.audioPlayer.playSong(track, false, false, index);
    } else {
      this.audioPlayer.togglePlay();
    }
    this.cd.detectChanges();
  }

  goPrevTrack(index) {
    this.vibrateDevice();
    if (index > 0) {
      this.audioPlayer.playSong(
        this.audioPlayer.playlist[index - 1],
        false,
        false,
        index - 1
      );
    } else {
      this.audioPlayer.playSong(
        this.audioPlayer.playlist[this.audioPlayer.playlist.length - 1],
        false,
        false,
        this.audioPlayer.playlist.length - 1
      );
    }
    this.cd.detectChanges();
  }

  goNextTrack(index) {
    this.vibrateDevice();
    if (index < this.audioPlayer.playlist.length - 1) {
      this.audioPlayer.playSong(
        this.audioPlayer.playlist[index + 1],
        false,
        false,
        index + 1
      );
    } else {
      this.audioPlayer.playSong(this.audioPlayer.playlist[0], false, false, 0);
    }
    this.cd.detectChanges();
  }

  share() {
    this.vibrateDevice();
    this.actionSheet.openShareMenu('track');
  }

  playIcon(track, index) {
    if (track.id === window.lastTrackPlayed.id) {
      return this.audioPlayer.isSongPlaying() ? "pause" : "play";
    } else {
      return "play";
    }
  }

  mouseLeave() {
    this.mouseOver = false;
    this.pulsingHeart = false;
    return true;
  }

  isTrackFavorite(track) {
    return this.isFavorite;
  }

  toggleFavorite(track) {
    this.vibrateDevice();
    if (this.authService.signedIn) {
      if (this.isFavorite) {
        this.isFavorite = false;
        this.cd.markForCheck();
        if (!this.toggleFinished) {
          if (window.favoriteType[this.track.id] === "remove") return;
          clearTimeout(this.delayedExecution);
          this.toggleFinished = false;
          this.delayedExecution = setTimeout(() => {
            window.favoriteType[this.track.id] = "remove";
            this.favorites.removeFavorite(this.track).then(() => {
              this.delayedExecution = null;
              this.toggleFinished = true;
              this.isFavorite = this.favorites.favoritesMap[this.track.id];
              this.changeFavorite.emit({
                favorite: this.isFavorite,
                id: this.track.id
              });
              this.cd.markForCheck();
            });
          }, 1000);
        } else {
          if (window.favoriteType[this.track.id] === "remove") return;
          this.toggleFinished = false;
          window.favoriteType[this.track.id] = "remove";
          this.favorites.removeFavorite(this.track).then(() => {
            if (this.delayedExecution !== null) return;
            this.toggleFinished = true;
            this.isFavorite = this.favorites.favoritesMap[this.track.id];
            this.changeFavorite.emit({
              favorite: this.isFavorite,
              id: this.track.id
            });
            this.cd.markForCheck();
          });
        }
      } else {
        this.isFavorite = true;
        this.cd.markForCheck();
        if (!this.toggleFinished) {
          if (window.favoriteType[this.track.id] === "add") return;
          clearTimeout(this.delayedExecution);
          this.toggleFinished = false;
          this.delayedExecution = setTimeout(() => {
            window.favoriteType[this.track.id] = "add";
            this.favorites.addFavorite(this.track).then(() => {
              this.delayedExecution = null;
              this.toggleFinished = true;
              this.isFavorite = this.favorites.favoritesMap[this.track.id];
              this.changeFavorite.emit({
                favorite: this.isFavorite,
                id: this.track.id
              });
              this.cd.markForCheck();
            });
          }, 1000);
        } else {
          if (window.favoriteType[this.track.id] === "add") return;
          this.toggleFinished = false;
          window.favoriteType[this.track.id] = "add";
          this.favorites.addFavorite(this.audioPlayer.trackData).then(() => {
            if (this.delayedExecution !== null) return;
            this.toggleFinished = true;
            this.isFavorite = this.favorites.favoritesMap[this.track.id];
            this.changeFavorite.emit({
              favorite: this.isFavorite,
              id: this.track.id
            });
            this.cd.markForCheck();
          });
        }
      }
    } else {
      this.toast.create({
        message: "Must be logged in to add a favorite song",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
      setTimeout(() => {
        this.messages.openEmailLogin();
      }, 444);
    }
    this.changeFavorite.emit({
      favorite: this.isFavorite,
      id: this.track.id
    });
  }

  getArt(track) {
    if (track.lastEditedArt && (new Date().getTime() - track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (track.artcors !== "" && track.artcors) {
        return track.artcors;
      } else {
        return "/assets/images/placeholder.png";
      }
    }
    let version = 26;
    if (track.lastEditedArt) {
      version = track.lastEditedArt.toDate().getTime();
    }
    if (track.art !== "") {
      if (window.webpSupported) {
        /*return track.artcors
          .replace("music-blobs-original-images", "music-blobs-webp-viz")
          .replace(".jpg", ".webp");*/
        return (
          "https://art-webp.musicblobs.com/" +
          track.fileid +
          ".webp?v=" + version
        );
      } else {
        /*return track.artcors.replace(
          "music-blobs-original-images",
          "music-blobs-image-viz"
        );*/
        return (
          "https://art.musicblobs.com/" + track.fileid + ".jpg?v=" + version
        );
      }
    } else {
      return "/assets/images/placeholder.png";
    }
  }

  getTVArt(track) {
    if (track.lastEditedArt && (new Date().getTime() - track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (track.artcors !== "" && track.artcors) {
        return track.artcors;
      } else {
        return "/assets/images/placeholder.png";
      }
    }
    let version = 26;
    if (track.lastEditedArt) {
      version = track.lastEditedArt.toDate().getTime();
    }
    if (track.art !== "") {
      if (window.webpSupported) {
        return (
          "https://hd-art-webp.musicblobs.com/" +
          track.fileid +
          ".webp?v=" + version
        );
      } else {
        /*return track.artcors.replace(
          "music-blobs-original-images",
          "music-blobs-image-tv"
        );*/
        return (
          "https://hd-art.musicblobs.com/" +
          track.fileid +
          ".jpg?v=" + version
        );
      }
    } else {
      return "https://musicblobs.com/assets/images/placeholder.png";
    }
  }

  getPinterestURL() {
    return (
      "https://musicblobs.com/visualizer/" + encodeURIComponent(this.track.id)
    );
  }

  shouldShow() {
    if (
      this.audioPlayer.playlistIndex + 3 > this.i &&
      this.audioPlayer.playlistIndex - 3 < this.i
    ) {
      return true;
    } else {
      return false;
    }
  }

  ngOnChanges() {
    if (this.i === this.audioPlayer.playlistIndex) {
      this._refresherTimeout = setTimeout(() => {
        this._refresher = setInterval(() => {
          this.cd.markForCheck();
        }, 100);
      }, 100);
    } else {
      clearTimeout(this._refresherTimeout);
      clearInterval(this._refresher);
    }
  }

  ngOnDestroy() {
    if (this.favorites$) this.favorites$.unsubscribe();
  }
}
