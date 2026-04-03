import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
  ViewChild
} from "@angular/core";
import { Platform } from "ionic-angular";
import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { DeviceFeedback } from "@ionic-native/device-feedback";

declare let window;

@Component({
  selector: "audio-control-bar",
  templateUrl: "audio-control-bar.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AudioControlBarComponent implements OnInit, OnDestroy {
  @Input("track")
  track: any = {
    id: ""
  };
  @Input("updater") updater: any;
  @ViewChild("toggle") toggle;
  delayedExecution;
  deferProgress: boolean = false;
  isFavorite: boolean = false;
  mouseProgress: number = 0;
  toggleFinished: boolean = true;
  _updater;
  favorites$;
  mouseOver: boolean = false;
  progressWid: number = 0;
  _deferProgress;
  lastProgress;
  ignoreSeek: boolean = false;
  ignoreSeekProgress: boolean = false;
  _ignoreSeekProgress;

  text: string;

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private favorites: FavoritesProvider,
    private authService: LoginProvider,
    private messages: MessagesProvider,
    private toast: ToastProvider,
    private cd: ChangeDetectorRef,
    private feedback: DeviceFeedback,
    private platform: Platform
  ) { }

  ngOnInit() {
    window.addEventListener("newFavoriteTrackFromSong", e =>
      this.checkForNewFavorite(e)
    );
    this.isFavorite = this.favorites.favoritesMap[this.track.id];
    this.favorites$ = this.messages.watchFavoritesUpdates().subscribe(() => {
      if (this.authService.signedIn) {
        if (this.isFavorite !== this.favorites.favoritesMap[this.track.id]) {
          this.isFavorite = this.favorites.favoritesMap[this.track.id];
        }
      }
    });
  }

  vibrate() {
    if (!!window.cordova && this.platform.is('android')) {
      this.feedback.haptic(1);
    }
  }

  getProgress() {
    return this.audioPlayer.getProgress();
  }

  logTap() {
    this.vibrate();
    this.ignoreSeekProgress = true;
    clearTimeout(this._ignoreSeekProgress);
    setTimeout(() => {
      this.ignoreSeekProgress = false;
    }, 140);
  }

  setProgress(event: MouseEvent) {
    if (!this.ignoreSeek && !this.ignoreSeekProgress) {
      this.vibrate();
      this.audioPlayer.seekTo(this.progressMouseDown(event));
    }
  }

  progressMouseDown(event: MouseEvent) {
    this.deferProgress = true;
    let thumbnailWidth = this.toggle.nativeElement.offsetHeight;
    let completeProgress = window.innerWidth - thumbnailWidth;
    let currentProgress = event.clientX - thumbnailWidth;
    this.mouseProgress =
      (currentProgress / completeProgress) * this.getDuration();
    return this.mouseProgress;
  }

  mouseLeave() {
    this.mouseOver = false;
    return true;
  }

  mouseOverButton() {
    this.mouseOver = true;
  }

  progressWidth() {
    if (!this.audioPlayer.isSongPlaying() || this.deferProgress) {
      return this.mouseProgress / this.getDuration();
    } else {
      this.mouseProgress = this.getProgress();
      return this.getProgress() / this.getDuration();
    }
  }

  getDuration() {
    return this.audioPlayer.getDuration();
  }

  prevSong() {
    this.audioPlayer.previousTrack();
  }

  nextSong() {
    this.audioPlayer.nextTrack();
  }

  currentTime() {
    const time = this.audioPlayer.getDuration() * this.progressWidth();
    if (!isNaN(time)) {
      window.playerCurrentTime = time;
      return time;
    } else {
      return window.playerCurrentTime;
    }
  }

  totalTime() {
    return this.audioPlayer.getDuration();
  }

  toggleFavorite() {
    if (this.authService.signedIn) {
      if (this.isFavorite) {
        this.isFavorite = false;
        this.dispatchFavoriteEvent();
        if (!this.toggleFinished) {
          if (window.favoriteType[this.audioPlayer.trackData.id] === "remove")
            return;
          clearTimeout(this.delayedExecution);
          this.toggleFinished = false;
          this.delayedExecution = setTimeout(() => {
            window.favoriteType[this.audioPlayer.trackData.id] = "remove";
            this.favorites
              .removeFavorite(this.audioPlayer.trackData)
              .then(() => {
                this.delayedExecution = null;
                this.toggleFinished = true;
                this.isFavorite = this.favorites.favoritesMap[
                  this.audioPlayer.trackData.id
                ];
                this.dispatchFavoriteEvent();
              });
          }, 1000);
        } else {
          if (window.favoriteType[this.audioPlayer.trackData.id] === "remove")
            return;
          this.toggleFinished = false;
          window.favoriteType[this.audioPlayer.trackData.id] = "remove";
          this.favorites.removeFavorite(this.audioPlayer.trackData).then(() => {
            if (this.delayedExecution !== null) return;
            this.toggleFinished = true;
            this.isFavorite = this.favorites.favoritesMap[
              this.audioPlayer.trackData.id
            ];
            this.dispatchFavoriteEvent();
          });
        }
      } else {
        this.isFavorite = true;
        this.dispatchFavoriteEvent();
        if (!this.toggleFinished) {
          if (window.favoriteType[this.audioPlayer.trackData.id] === "add")
            return;
          clearTimeout(this.delayedExecution);
          this.toggleFinished = false;
          this.delayedExecution = setTimeout(() => {
            window.favoriteType[this.audioPlayer.trackData.id] = "add";
            this.favorites.addFavorite(this.audioPlayer.trackData).then(() => {
              this.delayedExecution = null;
              this.toggleFinished = true;
              this.isFavorite = this.favorites.favoritesMap[
                this.audioPlayer.trackData.id
              ];
              this.dispatchFavoriteEvent();
            });
          }, 1000);
        } else {
          if (window.favoriteType[this.audioPlayer.trackData.id] === "add")
            return;
          this.toggleFinished = false;
          window.favoriteType[this.audioPlayer.trackData.id] = "add";
          this.favorites.addFavorite(this.audioPlayer.trackData).then(() => {
            if (this.delayedExecution !== null) return;
            this.toggleFinished = true;
            this.isFavorite = this.favorites.favoritesMap[
              this.audioPlayer.trackData.id
            ];
            this.dispatchFavoriteEvent();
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
  }

  checkForNewFavorite(event) {
    if (!event) return;
    if (event.detail.id === this.track.id) {
      this.isFavorite = event.detail.isFavorite;
      this.cd.markForCheck();
    }
  }

  dispatchFavoriteEvent() {
    window.dispatchEvent(
      new CustomEvent("newFavoriteTrack", {
        detail: {
          isFavorite: this.isFavorite,
          id: this.track.id
        }
      })
    );
  }

  ngDoCheck() {
    if (this.audioPlayer.isSongPlaying() && this.deferProgress) {
      let delay;
      const minutes = this.getDuration() / 60;
      if (minutes < 3) {
        delay = 500;
      } else if (minutes < 6) {
        delay = 667;
      } else if (minutes < 20) {
        delay = 1400;
      } else {
        delay = 100 * minutes;
      }
      if (this.lastProgress !== this.deferProgress) {
        clearTimeout(this._deferProgress);
      }
      this.lastProgress = this.deferProgress;
      this._deferProgress = setTimeout(() => {
        this.deferProgress = false;
      }, delay);
    }
  }

  ngOnDestroy() {
    this.favorites$.unsubscribe();
    window.removeEventListener("newFavoriteTrackFromSong", e =>
      this.checkForNewFavorite(e)
    );
  }
}
