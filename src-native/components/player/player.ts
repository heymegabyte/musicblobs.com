import {
  Component,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  OnDestroy,
  OnInit,
  ViewChild
} from "@angular/core";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MessagesProvider } from "../../providers/messages/messages";

declare let window;

@Component({
  selector: "player",
  templateUrl: "player.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlayerComponent implements OnInit, OnDestroy {
  @ViewChild("swiper") swiper;
  favoritesUpdate: boolean = false;
  open: boolean = false;
  favorites$;
  songChange$;
  trackFinished$;
  _updater;
  fadeIn;
  isVisible;
  playlistIndex;
  active: boolean = false;
  config: any = {
    effect: "slide",
    slidesPerView: 1,
    //init: false,
    centeredSlides: true,
    shortSwipes: true
  };

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private messages: MessagesProvider,
    private cd: ChangeDetectorRef
  ) {
    this.open = this.audioPlayer.playerOpen;
  }

  ngOnInit() {
    this._updater = setInterval(() => {
      this.cd.markForCheck();
    }, 200);
    this.trackFinished$ = this.messages.watchTrackFinished().subscribe(data => {
      this.cd.markForCheck();
    });
    this.songChange$ = this.messages.watchSongChange().subscribe(() => {
      this.cd.markForCheck();
    });
    this.favorites$ = this.messages.watchFavoritesUpdates().subscribe(() => {
      setTimeout(() => {
        this.favoritesUpdate = true;
        this.cd.markForCheck();
        setTimeout(() => {
          this.favoritesUpdate = false;
        }, 0);
      }, 0);
    });
  }

  handleFade(event) {
    setTimeout(() => {
      this.fadeIn = event;
    }, 50);
  }

  getLink(track) {
    return "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
  }

  getAlbumArt(track) {
    if (track.lastEditedArt && (new Date().getTime() - track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (track.artcors !== "" && track.artcors) {
        return track.artcors;
      } else {
        return "/assets/images/placeholder-100.png";
      }
    }
    let version = 26;
    if (track.lastEditedArt) {
      version = track.lastEditedArt.toDate().getTime();
    }
    if (track && track.artcors && track.artcors !== "") {
      if (window.webpSupported) {
        if (window.innerWidth > 400) {
          /*return track.artcors
            .replace("music-blobs-original-images", "music-blobs-webp-thumb")
            .replace(".jpg", ".webp");*/
          return (
            "https://thumb-webp.musicblobs.com/" +
            track.fileid +
            ".webp?v=" + version
          );
        } else {
          /*return track.artcors
            .replace("music-blobs-original-images", "music-blobs-webp-mobile")
            .replace(".jpg", ".webp");*/
          return (
            "https://mobile-thumb-webp.musicblobs.com/" +
            track.fileid +
            ".webp?v=" + version
          );
        }
      } else {
        if (window.innerWidth > 400) {
          /*return track.artcors.replace(
            "music-blobs-original-images",
            "music-blobs-image-thumb"
          );*/
          return (
            "https://thumb.musicblobs.com/" +
            track.fileid +
            ".jpg?v=" + version
          );
        } else {
          /*return track.artcors.replace(
            "music-blobs-original-images",
            "music-blobs-image-mobile"
          );*/
          return (
            "https://mobile-thumb.musicblobs.com/" +
            track.fileid +
            ".jpg?v=" + version
          );
        }
      }
    } else {
      return "/assets/images/placeholder-100.png";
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
      /*return track.artcors.replace(
        "music-blobs-original-images",
        "music-blobs-image-tv"
      );*/
      if (window.webpSupported) {
        return (
          "https://hd-art-webp.musicblobs.com/" +
          track.fileid +
          ".webp?v=" + version
        );
      } else {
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

  getPinterestURL(track) {
    return "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
  }

  shouldShow(index) {
    if (
      this.audioPlayer.playlistIndex + 2 > index &&
      this.audioPlayer.playlistIndex - 2 < index
    ) {
      return true;
    } else {
      return false;
    }
  }

  indexChange(event) {
    if (
      this.audioPlayer.playlist[event].id !== window.lastTrackPlayed.id &&
      window.location.pathname.substring(0, 12) !== "/visualizer/"
    ) {
      setTimeout(() => {
        this.audioPlayer.playSong(
          this.audioPlayer.playlist[event],
          false,
          false,
          event
        );
      }, 0);
    }
    this.fadeIn = false;
  }

  update(track) {
    let id;
    if (track) {
      id = track.id;
    } else {
      return;
    }
    if (
      (window.allowPlayerUpdate && id === this.audioPlayer.trackData.id) ||
      this.favoritesUpdate
    ) {
      return new Date().getTime();
    }
  }

  openVisualizer() {
    setTimeout(() => {
      this.messages.changePage({
        page: "visualizer"
      });
    }, 333);
  }

  ngDoCheck() {
    if (window.location.pathname.substring(0, 12) === "/visualizer/") {
      window.playerOnVizPage = true;
      if (this.active !== false) {
        this.active = false;
        this.cd.markForCheck();
      }
    } else {
      if (window.playerOnVizPage) {
        this.fadeIn = true;
      }
      window.playerOnVizPage = false;
      if (this.active !== true) {
        this.active = true;
        this.cd.markForCheck();
      }
    }
  }

  isWaveformVisible() {
    if (this.active && !this.isVisible) {
      setTimeout(() => {
        this.isVisible = true;
      }, 500);
    }
    if (this.active && this.isVisible) {
      return "visible";
    } else {
      this.isVisible = false;
      return "hidden";
    }
  }

  ngOnDestroy() {
    clearInterval(this._updater);
    this.favorites$.unsubscribe();
    this.songChange$.unsubscribe();
    this.trackFinished$.unsubscribe();
  }
}
