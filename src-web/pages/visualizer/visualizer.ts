import {
  Component,
  ViewChild,
  ChangeDetectorRef,
  ChangeDetectionStrategy
} from "@angular/core";
import {
  App,
  IonicPage,
  NavController,
  NavParams
} from "ionic-angular";
import * as firebaseEncode from "firebase-encode";

import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { MessagesProvider } from "../../providers/messages/messages";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";
import { PushProvider } from "../../providers/push/push";

declare let window;
declare let $;

let breakpoints = {
  400: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 0
    }
  },
  450: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 10
    }
  },
  500: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 20
    }
  },
  600: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 30
    }
  },
  700: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 69
    }
  },
  800: {
    slidesPerView: 1,
    coverflowEffect: {
      stretch: 140
    }
  }
};
for (var i = 900; i < 4000; i = i + 100) {
  breakpoints[i] = {
    slidesPerView: 2,
    coverflowEffect: {
      stretch: i / -6.9
    }
  };
}

@IonicPage({
  name: "visualizer",
  segment: "visualizer/:song"
})
@Component({
  selector: "page-visualizer",
  templateUrl: "visualizer.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VisualizerPage {
  @ViewChild("carousel") carousel;
  @ViewChild("swiper") swiper;
  backgroundInterval;
  ignoreSeek: boolean = false;
  mouseDown: boolean = false;
  mouseProgress: number;
  showVisualizer: boolean = false;
  trackDetails;
  loaded: boolean = false;
  doNotLoad: boolean = true;
  fadeIn: boolean = false;
  songChange$;
  songFromURL$;
  lastIndex;
  music$;
  dnr: boolean = true;
  carouselPosition = 0;
  slowMotion: boolean = false;
  disableTransition: boolean = false;
  art;
  override;
  favorites$;
  isPlaying: boolean = false;
  isLoading: boolean = false;
  loadingOpacity: string = "0";
  prevScale: number = 0.67;
  nextScale: number = 0.67;
  mainScale: number = 1;
  iconsIn: boolean = false;
  showIcons: boolean = false;
  isFavorite = {};
  ignorePlaylistFeature: boolean = false;
  delayedExecution;
  isIdle: boolean = false;
  colors;
  _unsubscriber;
  _enableAllAnimations;
  config: any = {
    effect: "coverflow",
    slidesPerView: 2,
    //init: false,
    centeredSlides: true,
    shortSwipes: true,
    coverflowEffect: {
      rotate: 0,
      stretch: -600, // Stretch space between slides (in px) -320 at 1850px -400 at 2400px
      depth: 140, // Depth offset in px (slides translate in Z axis)
      modifier: 1, // Effect multipler
      slideShadows: false // Enables slides shadows
    },
    breakpoints: breakpoints
  };
  step;
  colorIndices;
  gradientSpeed;
  backgroundSelector;
  forceParticles: boolean = false;
  swiperWorking: boolean = true;
  swiperTimeout;
  dateTrigger;
  $wplayingSong;
  $wtrackPlaying;

  constructor(
    public app: App,
    public tracking: TrackingProvider,
    public navCtrl: NavController,
    public audioPlayer: AudioPlayerProvider,
    private messages: MessagesProvider,
    private navParams: NavParams,
    private musicProvider: FirebaseMusicProvider,
    private toast: ToastProvider,
    private cd: ChangeDetectorRef,
    private favorites: FavoritesProvider,
    private meta: MetaProvider,
    public cast: CastProvider,
    private pushNotifications: PushProvider
  ) { }

  ionViewDidLoad() {
    let shouldLoadWebPlayer = !window.cordova;
    if (localStorage.getItem('enableExperimentalWebAudioAPI') === 'enabled') {
      shouldLoadWebPlayer = !window.cordova || !!(window.AudioContext || window.webkitAudioContext);
    }
    this.showVisualizer = shouldLoadWebPlayer;
  }

  playingSongFunc() {
    this.fadeIn = false;
    this.forceParticles = true;
    this.cd.detectChanges();
  }

  trackPlayingFunc() {
    this.fadeIn = true;
    this.forceParticles = true;
    this.cd.detectChanges();
  }

  ionViewDidEnter() {
    this.pushNotifications.subscribeToTopic('visualizer');
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
    $("ion-footer").css("opacity", 0);
    window.swipr = this.swiper;
    window.allowPlayerUpdate = false;
    this.forceParticles = false;
    window.addEventListener("playingSong", this.playingSongFunc());
    window.addEventListener("trackPlaying", this.trackPlayingFunc());
    this.colors = new Array(
      [62, 35, 255],
      [60, 255, 60],
      [255, 35, 98],
      [45, 175, 230],
      [255, 0, 255],
      [255, 128, 0]
    );
    this.step = 0;
    this.colorIndices = [0, 1, 2, 3];
    this.gradientSpeed = 0.002;
    this.backgroundSelector = $(".visualizer");
    if (!this.audioPlayer.isMobile) {
      this.runBackgroundAnimation();
    }
    this.songChange$ = this.messages.watchSongChange().subscribe(() => {
      window.history.replaceState(
        "Visualizer",
        "Visualizer",
        "/visualizer/" + this.audioPlayer.trackData.id.replace("?", "qmark")
      );
      this.meta.refreshMeta();
    });
    this.tracking.trackPage("Visualizer");
    this.isFavorite = this.favorites.favoritesMap;
    this.favorites$ = this.messages.watchFavoriteUpdates().subscribe(() => {
      this.isFavorite = this.favorites.favoritesMap;
    });
    $(window).on("shortIdle", () => {
      this.isIdle = true;
    });
    $(window).on("wakeUp", () => {
      this.isIdle = false;
    });
    setTimeout(() => {
      $("player swiper, #mini-waveform, html").addClass("isviz");
      setTimeout(() => {
        $("visualizer-progress").addClass("show");
      }, 333);
    }, 500);
    /*$(document).ready(() => {
      this.loaded = true;
      if (false && !this.audioPlayer.isMobile) {
        if (window.particlesJSLoaded) {
          setTimeout(() => {
            $(".particles-js-canvas-el")
              .detach()
              .appendTo("#particles-js");
            window.pJSDom[0].pJS.particles.move.enable = true;
            window.pJSDom[0].pJS.interactivity.events.onhover.enable = true;
            window.pJSDom[0].pJS.interactivity.events.onclick.enable = true;
            window.pJSDom[0].pJS.fn.particlesRefresh();
            this.fadeIn = true;
          }, 140);
        } else {
          window.particlesJS.load(
            "particles-js",
            "/assets/particles.json",
            () => {
              this.fadeIn = true;
              window.particlesJSLoaded = true;
            }
          );
        }
      }
    });*/
  }

  setTranslate(event) {
    this.swiperWorking = true;
    clearTimeout(this.swiperTimeout);
    this.swiperTimeout = setTimeout(() => {
      this.swiperWorking = false;
      this.indexChange(this.lastIndex);
    }, 0);
  }
  indexChange(event, update = true) {
    let eventIndex;
    if (this.lastIndex === 0 && this.dnr) {
      eventIndex = 0;
      this.dnr = false;
    } else {
      eventIndex = event;
      this.dnr = true;
    }
    if (typeof eventIndex === "number") {
      if (update) {
        this.dateTrigger = new Date().getTime();
      }
      this.lastIndex = eventIndex;
      if (
        window.lastTrackPlayed &&
        this.audioPlayer.playlist[eventIndex].id !== window.lastTrackPlayed.id
      ) {
        if (!this.swiperWorking) {
          this.audioPlayer.playSong(
            this.audioPlayer.playlist[eventIndex],
            false,
            false,
            eventIndex
          );
          this.meta.updateSongMeta(this.audioPlayer.playlist[eventIndex]);
          this.swiperWorking = true;
          this.dateTrigger = new Date().getTime();
        } else {
          clearTimeout(this.swiperTimeout);
          this.swiperTimeout = setTimeout(() => {
            this.swiperWorking = false;
            this.indexChange(this.lastIndex, false);
          }, 100);
        }
      }
      if (eventIndex === this.audioPlayer.playlist.length - 3) {
        this.loadMore();
      }
    }
  }

  isFavoriteTrack() {
    if (this.audioPlayer.playlist[this.audioPlayer.playlistIndex]) {
      return this.isFavorite[
        this.audioPlayer.playlist[this.audioPlayer.playlistIndex].id
      ];
    } else {
      return false;
    }
  }

  changeFavorite(event) {
    this.isFavorite[event.id] = event.favorite;
  }

  ionViewWillEnter() {
    this.doNotLoad = true;
    const tag = window.location.pathname.substring(0, 12);
    let id;
    if (tag === "/visualizer/") {
      id = decodeURIComponent(
        window.location.pathname.substring(12).replace(/%252E/g, ".").replace(/%2523/g, "#").replace(/%252F/g, '/')
      );
    } else {
      id = this.navParams.get("song");
    }
    if (id === "" || id === "undefined") {
      setTimeout(() => {
        this.messages.changePage({
          page: "search"
        });
      }, 50);
    } else if (!this.audioPlayer.hasInit) {
      this.loadSongByID(id);
    }
    window.removeWebSplash();
  }

  loadSongByID(id) {
    this.songFromURL$ = this.musicProvider
      .getSongByID(firebaseEncode.encode(id))
      .subscribe(track => {
        if (!track) {
          this.toast.create({
            message:
              "Are you sure the URL is right? We couldn't find that song. Loading our most popular music instead..",
            duration: 10000,
            position: "bottom"
          });
          this.musicProvider.changeFilter("highestscore");
          this.music$ = this.musicProvider
            .getMusic("All", "All", false)
            .subscribe(data => {
              if (this.audioPlayer.hasInit === false) {
                this.audioPlayer.setPlaylist(data);
                this.audioPlayer.playlistDate = new Date();
                this.audioPlayer.playlistMeta.service = "All";
                this.audioPlayer.playlistMeta.channel = "All";
                this.cd.markForCheck();
                this.audioPlayer.playerOpen = true;
                this.audioPlayer.playSong(data[0], false);
                this.meta.updateSongMeta(data[0]);
                window.history.replaceState(
                  "Visualizer",
                  "Visualizer",
                  "/visualizer/" +
                  this.audioPlayer.trackData.id.replace("?", "qmark")
                );
              }
            }, err => {
              console.error('visualizer.ts 381', err);
            });
        } else {
          this.initPlay(track);
        }
      }, err => {
        console.error('visualizer.ts 385', err);
      });
  }

  initPlay(track) {
    if (
      this.audioPlayer.getCurrentTrackDetails().src === "" &&
      this.audioPlayer.hasInit === false
    ) {
      this.audioPlayer.playerOpen = true;
      this.audioPlayer.playSong(track, false);
      window.history.replaceState(
        "Visualizer",
        "Visualizer",
        "/visualizer/" + this.audioPlayer.trackData.id.replace("?", "qmark")
      );
      this.meta.updateSongMeta(track);
      this.audioPlayer.setPlaylist([track]);
      this.audioPlayer.playlistDate = new Date();
      this.audioPlayer.playlistMeta.service = false;
      this.audioPlayer.playlistMeta.channel = false;
      const firstKey = Object.keys(track.on)[0];
      const service = firstKey.substring(0, firstKey.indexOf(" - "));
      const channel = firstKey.substring(firstKey.indexOf(" - ") + 3);
      this.music$ = this.musicProvider
        .getMusic(service, channel, false)
        .subscribe((data: any) => {
          let addToData = true;
          for (var i = 0; i < data.length; i++) {
            if (data[i].srccors === track.srccors) {
              data.splice(i, 1);
              data.unshift(track);
              addToData = false;
            }
          }
          if (addToData) {
            data.unshift(track);
          }
          this.audioPlayer.setPlaylist(data);
          this.audioPlayer.playlistDate = new Date();
          this.audioPlayer.playlistMeta.service = service;
          this.audioPlayer.playlistMeta.channel = channel;
          this.cd.detectChanges();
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
          console.error('visualizer.ts 446', err);
        });
    }
  }

  loadMore() {
    // todo later
  }

  runBackgroundAnimation() {
    this.backgroundInterval = requestAnimationFrame(() =>
      this.updateGradient()
    );
  }

  updateGradient() {
    if (window.enableAllAnimations) {
      if ($ === undefined) return;

      var c0_0 = this.colors[this.colorIndices[0]];
      var c0_1 = this.colors[this.colorIndices[1]];
      var c1_0 = this.colors[this.colorIndices[2]];
      var c1_1 = this.colors[this.colorIndices[3]];

      var istep = 1 - this.step;
      var r1 = Math.round(istep * c0_0[0] + this.step * c0_1[0]);
      var g1 = Math.round(istep * c0_0[1] + this.step * c0_1[1]);
      var b1 = Math.round(istep * c0_0[2] + this.step * c0_1[2]);
      var color1 = "rgb(" + r1 + "," + g1 + "," + b1 + ")";

      var r2 = Math.round(istep * c1_0[0] + this.step * c1_1[0]);
      var g2 = Math.round(istep * c1_0[1] + this.step * c1_1[1]);
      var b2 = Math.round(istep * c1_0[2] + this.step * c1_1[2]);
      var color2 = "rgb(" + r2 + "," + g2 + "," + b2 + ")";

      this.backgroundSelector
        .css({
          background:
            "-webkit-gradient(linear, left top, right top, from(" +
            color1 +
            "), to(" +
            color2 +
            "))"
        })
        .css({
          background:
            "-moz-linear-gradient(left, " +
            color1 +
            " 0%, " +
            color2 +
            " 100%)"
        });

      this.step += this.gradientSpeed;
      if (this.step >= 1) {
        this.step %= 1;
        this.colorIndices[0] = this.colorIndices[1];
        this.colorIndices[2] = this.colorIndices[3];

        //pick two new target color indices
        //do not pick the same as the current one
        this.colorIndices[1] =
          (this.colorIndices[1] +
            Math.floor(1 + Math.random() * (this.colors.length - 1))) %
          this.colors.length;
        this.colorIndices[3] =
          (this.colorIndices[3] +
            Math.floor(1 + Math.random() * (this.colors.length - 1))) %
          this.colors.length;
      }
      this.backgroundInterval = requestAnimationFrame(() =>
        this.updateGradient()
      );
    } else {
      this._enableAllAnimations = setTimeout(() => {
        this.backgroundInterval = requestAnimationFrame(() =>
          this.updateGradient()
        );
      });
    }
  }

  ionViewCanLeave() {
    window.allowPlayerUpdate = true;
    /*if (!this.doNotLoad) {
      if (this.loaded && !this.audioPlayer.isMobile) {
        window.pJSDom[0].pJS.particles.move.enable = false;
        window.pJSDom[0].pJS.interactivity.events.onhover.enable = false;
        window.pJSDom[0].pJS.interactivity.events.onclick.enable = false;
        window.pJSDom[0].pJS.fn.particlesRefresh();
        $(".particles-js-canvas-el")
          .detach()
          .appendTo("#massive-blackhole");
      } else {
        this.doNotLoad = true;
      }
    }*/
  }

  ionViewDidLeave() {
    $("player swiper, #mini-waveform, html").removeClass("isviz");
    cancelAnimationFrame(this.backgroundInterval);
  }

  ionViewWillLeave() {
    clearTimeout(this._unsubscriber);
    clearTimeout(this._enableAllAnimations);
    if (this.songChange$) this.songChange$.unsubscribe();
    if (this.songFromURL$) this.songFromURL$.unsubscribe();
    if (this.music$) this.music$.unsubscribe();
    if(this.favorites$) this.favorites$.unsubscribe();
    window.removeEventListener("playingSong", this.playingSongFunc());
    window.removeEventListener("trackPlaying", this.trackPlayingFunc());
  }
}
