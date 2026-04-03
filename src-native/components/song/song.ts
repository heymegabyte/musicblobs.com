import {
  Component,
  Input,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy,
  OnInit,
  ViewChild,
  Output,
  EventEmitter
} from "@angular/core";
import { AngularFireAuth } from "@angular/fire/auth";

import { ToastProvider } from "../../providers/toast/toast";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { ShareProvider } from "../../providers/share/share";
import { CHANNELS, CHANNELTABLE } from "../../constants/channels";

declare let window;
declare let $;

@Component({
  selector: "song",
  templateUrl: "song.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SongComponent implements OnInit, OnDestroy {
  isFavorite;
  @Input("trackInfo") track: any;
  @Input("songIndex") songIndex: number;
  @Output("swipeLeft") swipeLeft = new EventEmitter<any>();
  @Output("swipeRight") swipeRight = new EventEmitter<any>();
  @ViewChild("row") row;
  disableTransition: boolean = false;
  isAnimated: boolean = true;
  mouseOver: boolean = false;
  delayedExecution = null;
  toggleFinished: boolean = true;
  favoriteType;
  uniqueKey;
  refresh$;
  favorites$;
  sort$;
  data$;
  $html;
  contentScroll$;
  toggleFavoriteBinding;
  genres = [];
  albumArt;

  constructor(
    public actionSheet: ActionSheetProvider,
    public messages: MessagesProvider,
    private cd: ChangeDetectorRef,
    public toastCtrl: ToastProvider,
    public authService: LoginProvider,
    public afAuth: AngularFireAuth,
    public audioPlayer: AudioPlayerProvider,
    public favorites: FavoritesProvider,
    public share: ShareProvider
  ) { }

  ngOnInit() {
    this.albumArt = this.getAlbumArt();
    let genres = [];
    for (const on of Object.keys(this.track.on)) {
      const genre = on.substring(on.indexOf(" - ") + 3);
      if (genre === "All Music") {
        genres.push({
          service: "SoundCloud",
          chart: "All Music",
          title: "SoundCloud"
        });
      } else if (genre === "Popular") {
        genres.push({
          service: "HypeM",
          chart: "Popular",
          title: "HypeM"
        });
      } else if (genre === 'All Uploads') {
        genres.push({
          service: "Music Blobs",
          chart: "User Uploads",
          title: "Uploads"
        });
      } else {
        genres.push({
          service: "SoundCloud",
          chart: genre,
          title: genre
        });
      }
    }
    this.genres = genres;
    this.toggleFavoriteBinding = this.toggleFavorite;
    window.addEventListener("newFavoriteTrack", e =>
      this.checkForNewFavorite(e)
    );
    this.$html = $("html");
    this.uniqueKey =
      "_" +
      Math.random()
        .toString(36)
        .substr(2, 9);
    window._sortAnim = setTimeout(() => {
      this.isAnimated = false;
      this.cd.markForCheck();
    }, 2400);
    this.sort$ = this.messages.watchSortChange().subscribe(() => {
      setTimeout(() => {
        if (this.authService.signedIn) {
          this.isFavorite = this.favorites.favoritesMap[this.track.id];
        }
        this.isAnimated = false;
        this.cd.markForCheck();
      }, 0);
      this.isAnimated = false;
      this.cd.markForCheck();
      window._sortAnimFirst = setTimeout(() => {
        this.isAnimated = true;
        this.cd.markForCheck();
        window._segmentAnim = setTimeout(() => {
          this.$html.removeClass("sort-transition");
        }, 1000);
      }, 333);
      window._sortAnim = setTimeout(() => {
        this.isAnimated = false;
        this.cd.markForCheck();
      }, 1900);
    });
    this.data$ = this.messages.watchDataLoaded().subscribe(() => {
      setTimeout(() => {
        if (this.authService.signedIn) {
          this.isFavorite = this.favorites.favoritesMap[this.track.id];
        }
        this.cd.markForCheck();
      }, 0);
      if (this.songIndex - (this.songIndex % 14) > window.dataLength) {
        window._sortAnimFirst = setTimeout(() => {
          this.isAnimated = true;
          this.cd.markForCheck();
          window._segmentAnim = setTimeout(() => {
            this.$html.removeClass("sort-transition");
          }, 1000);
        }, 333);
        this.cd.markForCheck();
        window._sortAnim = setTimeout(() => {
          this.isAnimated = false;
          this.cd.markForCheck();
        }, 1900);
      }
    });
    this.refresh$ = this.messages.watchSongRefresh().subscribe(() => {
      this.refresh();
    });
    if (this.authService.signedIn) {
      this.isFavorite = this.favorites.favoritesMap[this.track.id];
    }
    this.favorites$ = this.messages.watchFavoritesUpdates().subscribe(() => {
      if (this.authService.signedIn) {
        if (this.isFavorite !== this.favorites.favoritesMap[this.track.id]) {
          this.isFavorite = this.favorites.favoritesMap[this.track.id];
          this.cd.markForCheck();
        }
      }
    });
  }

  getGenreLink(genre) {
    if (genre.service === "HypeM") {
      return "https://musicblobs.com/chart/hypem/popular";
    } else if (genre.service === "Music Blobs") {
      return "https://musicblobs.com/uploads";
    } else {
      return "https://musicblobs.com/chart/soundcloud/" + this.getSlugFromChart(genre.chart);
    }
  }

  getSlugFromChart(chart) {
    return CHANNELTABLE[chart].slug;
  }

  getLink() {
    return "https://musicblobs.com/visualizer/" + encodeURIComponent(this.track.id);
  }

  showShareMenu() {
    window.socialMenuShowClose = true;
    this.actionSheet.openShareMenu('track', this.track);
  }

  checkForNewFavorite(event) {
    if (!event) return;
    if (event.detail.id === this.track.id) {
      this.isFavorite = event.detail.isFavorite;
      this.cd.markForCheck();
    }
  }

  changeToGenre(genre) {
    for (const channel of CHANNELS.LIST) {
      if (channel.chart === genre.chart) {
        if (genre.chart === "User Uploads") {
          this.messages.changePage({
            page: "uploads"
          });
        } else {
          this.messages.changePage({
            page: "chart",
            service: channel.service.toLowerCase(),
            slug: channel.slug
          });
        }
      }
    }
  }

  openMeta() {
    this.messages.openSongMeta(this.track);
  }

  absoluteValue(value) {
    return Math.abs(value);
  }

  isCurrentSong() {
    let audioPlaying = this.audioPlayer.trackData;
    if (this.track && audioPlaying.id === this.track.id) {
      if (
        this.audioPlayer.playlistMeta.service === "History" &&
        this.actionSheet.sortBy === "history-override"
      ) {
        if (
          typeof audioPlaying.ts === "object" &&
          audioPlaying.ts.getTime() === this.track.ts.getTime()
        ) {
          return true;
        } else {
          return false;
        }
      }
      return true;
    }
    return false;
  }

  isSortedByHours() {
    return (
      this.actionSheet.sortBy === "mosthours" ||
      this.actionSheet.sortBy === "leasthours"
    );
  }

  isSortedByDate() {
    return (
      this.actionSheet.sortBy === "newest" ||
      this.actionSheet.sortBy === "oldest"
    );
  }

  isHistoryPage() {
    return window.location.pathname.substring(0, 9) === "/history/";
  }

  isPlaying() {
    if (this.isCurrentSong() && this.audioPlayer.isSongPlaying()) {
      return true;
    }
    return false;
  }

  public toggleFavorite() {
    if (this.authService.signedIn) {
      if (this.isFavorite) {
        this.isFavorite = false;
        if (this.track.favorites) {
          this.track.favorites--;
        } else {
          this.track.favorites = 0;
        }
        this.dispatchFavoriteEvent();
        if (!this.toggleFinished) {
          if (window.favoriteType[this.track.id] === "remove") return;
          clearTimeout(this.delayedExecution);
          this.toggleFinished = false;
          this.delayedExecution = setTimeout(() => {
            window.favoriteType[this.track.id] = "remove";
            this.favorites.removeFavorite(this.track).then(() => {
              this.delayedExecution = null;
              this.isFavorite = this.favorites.favoritesMap[this.track.id];
              this.dispatchFavoriteEvent();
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
            this.dispatchFavoriteEvent();
          });
        }
      } else {
        this.isFavorite = true;
        if (this.track.favorites) {
          this.track.favorites++;
        } else {
          this.track.favorites = 1;
        }
        this.dispatchFavoriteEvent();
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
              this.dispatchFavoriteEvent();
            });
          }, 1000);
        } else {
          if (window.favoriteType[this.track.id] === "add") return;
          this.toggleFinished = false;
          window.favoriteType[this.track.id] = "add";
          this.favorites.addFavorite(this.track).then(() => {
            if (this.delayedExecution !== null) return;
            this.toggleFinished = true;
            this.isFavorite = this.favorites.favoritesMap[this.track.id];
            this.dispatchFavoriteEvent();
          });
        }
      }
    } else {
      this.toastCtrl.create({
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

  emulateSwipeLeft() {
    this.swipeLeft.emit();
  }

  emulateSwipeRight() {
    this.swipeRight.emit();
  }

  getDate(time) {
    if (time) {
      return time.toDate();
    } else {
      return '';
    }
  }

  getAlbumArt() {
    if (this.track.lastEditedArt && (new Date().getTime() - this.track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (this.track.artcors !== "" && this.track.artcors) {
        return this.track.artcors;
      } else {
        return "/assets/images/placeholder-100.png";
      }
    }
    let version = 26;
    if (this.track.lastEditedArt) {
      version = this.track.lastEditedArt.toDate().getTime();
    }
    if (this.track && this.track.artcors !== "" && this.track.artcors) {
      if (window.webpSupported) {
        if (window.innerWidth > 400) {
          /*return this.track.artcors
            .replace("music-blobs-original-images", "music-blobs-webp-thumb")
            .replace(".jpg", ".webp");*/
          return (
            "https://thumb-webp.musicblobs.com/" +
            this.track.fileid +
            ".webp?v=" + version
          );
        } else {
          /*return this.track.artcors
            .replace("music-blobs-original-images", "music-blobs-webp-mobile")
            .replace(".jpg", ".webp");*/
          return (
            "https://mobile-thumb-webp.musicblobs.com/" +
            this.track.fileid +
            ".webp?v=" + version
          );
        }
      } else {
        if (window.innerWidth > 400) {
          /*return this.track.artcors.replace(
            "music-blobs-original-images",
            "music-blobs-image-thumb"
          );*/
          return (
            "https://thumb.musicblobs.com/" +
            this.track.fileid +
            ".jpg?v=" + version
          );
        } else {
          /*return this.track.artcors.replace(
            "music-blobs-original-images",
            "music-blobs-image-mobile"
          );*/
          return (
            "https://mobile-thumb.musicblobs.com/" +
            this.track.fileid +
            ".jpg?v=" + version
          );
        }
      }
    } else {
      return "/assets/images/placeholder-100.png";
    }
  }

  dispatchFavoriteEvent() {
    window.dispatchEvent(
      new CustomEvent("newFavoriteTrackFromSong", {
        detail: {
          isFavorite: this.isFavorite,
          id: this.track.id,
          index: this.songIndex
        }
      })
    );
  }

  mouseLeave() {
    this.mouseOver = false;
    return true;
  }
  refresh() {
    this.cd.markForCheck();
  }

  ngOnDestroy() {
    this.refresh$.unsubscribe();
    this.favorites$.unsubscribe();
    this.sort$.unsubscribe();
    this.data$.unsubscribe();
    if (this.contentScroll$) this.contentScroll$.unsubscribe();
    clearTimeout(window._segmentAnim);
    clearTimeout(window.foucFix);
    window.removeEventListener("newFavoriteTrack", e =>
      this.checkForNewFavorite(e)
    );
  }
}
