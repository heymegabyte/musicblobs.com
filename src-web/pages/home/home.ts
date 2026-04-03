import {
  Component,
  ViewChild,
  NgZone,
  ViewChildren,
  ChangeDetectorRef
} from "@angular/core";
import { Platform, NavController, IonicPage, Slides } from "ionic-angular";
import { AngularFireAuth } from "@angular/fire/auth";

// CordovaOnly
import { LaunchReview } from '@ionic-native/launch-review';
import { AppAvailability } from "@ionic-native/app-availability";
// CordovaOnly

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { MessagesProvider } from "../../providers/messages/messages";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { SearchProvider } from "../../providers/search/search";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";
import { VizLoaderProvider } from "../../providers/viz-loader/viz-loader";

declare let $;
declare let window;

@IonicPage({
  name: "home",
  segment: "home"
})
@Component({
  selector: "page-home",
  templateUrl: "home.html"
})
export class HomePage {
  @ViewChild(Slides) slides: Slides;
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChild("hero") hero;
  @ViewChildren("song") virtualSongs;
  date;
  disableSongFadeInAnimation = false;
  private disablePlay: boolean = false;
  isResizing: boolean = false;
  resizeFunction;
  tracks = [];
  $editorsPicks;
  backgroundInterval;
  hashLogo = window.hashLogo;
  shuffle: boolean = false;
  textLogo = window.textLogo;
  loaded: boolean = false;
  doNotLoad: boolean = true;
  fadeIn: boolean = false;
  heroWidth = 0;
  lastDoc;
  spacerHeight = 0;
  loadStep = 0;
  colors;
  isAndroid: boolean = false;
  isIOS: boolean = false;
  step;
  colorIndices;
  gradientSpeed;
  backgroundSelector;
  preloadTimeout;
  endOfList: boolean = false;
  infiniteTimeout;
  isCordova: boolean = false;
  playlistDate;
  shuffle$;
  pageInitTime;
  _segmentAnim;
  sort$;
  segment;
  tempTitle;
  sortByIcon;
  segmentReady: boolean = true;
  _segment;
  _segmentRetry;
  $html;
  $stickyBar;
  $scrollContent;
  offsetTop;
  uniqueKey;
  hasSticky: boolean = false;
  sidebarWidth: number = 0;
  hasSorted: boolean = false;
  _enableAllAnimations;
  $virtScroll;
  $whitePanel;
  _disableRipple;
  trackLoader;
  tracksProd = [];
  trackLoaderIndex = 0;
  loadStepInterval;
  touchItemIndex = -1;
  changingToViz: boolean = false;
  approxItemHeight = window.virtScrollItemHeight;
  contentScrollTimeout;
  tracksProdPiped;
  stickyHero;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  isUser;
  uid;
  auth$;
  watchSliderUpdates$;

  constructor(
    public tracking: TrackingProvider,
    public musicProvider: FirebaseMusicProvider,
    public audioPlayer: AudioPlayerProvider,
    public navCtrl: NavController,
    public messages: MessagesProvider,
    private ngZone: NgZone,
    public actionSheet: ActionSheetProvider,
    public searchProvider: SearchProvider,
    private cd: ChangeDetectorRef,
    private meta: MetaProvider,
    public cast: CastProvider,
    // CordovaOnly
    private review: LaunchReview,
    private appAvailability: AppAvailability,
    // CordovaOnly
    private afAuth: AngularFireAuth,
    private platform: Platform,
    public trackOpener: VizLoaderProvider
  ) { }

  previousSlide() {
    if (this.slides.isBeginning()) {
      this.slides.slideTo(this.slides.length() - 1);
    } else {
      this.slides.slidePrev();
    }
  }

  nextSlide() {
    if (this.slides.isEnd()) {
      this.slides.slideTo(0);
    } else {
      this.slides.slideNext();
    }
  }

  emulateSwipeLeft(slidingItem) {
    if (window.innerWidth > 850) {
      slidingItem._setOpenAmount($('.swipe-share').outerWidth());
    } else {
      slidingItem._setOpenAmount($('.swipe-share').outerWidth() + $('.swipe-favorite').outerWidth());
    }
  }

  emulateSwipeRight(slidingItem) {
    slidingItem._setOpenAmount(-$('.swipe-misc').outerWidth());
  }

  resizeSlides() {
    this.slides.resize();
  }

  uploadSong() {
    if (this.isUser) {
      this.messages.uploadTrack();
    } else {
      this.actionSheet.switchToLoginMenu();
    }
  }

  openShare() {
    this.actionSheet.openShareMenu('page');
  }

  openSubmitLink() {
    this.messages.openSubmitLink();
  }

  openPlayStore() {
    if (!!window.cordova) {
      window.openSystem("market://details?id=com.musicblobs.android", "_system");
    } else {
      window.open(
        "https://play.google.com/store/apps/details?id=com.musicblobs.android", "_blank"
      );
    }
  }

  openiTunes() {
    if (!!window.cordova) {
      window.openSystem(
        "itms-apps://itunes.apple.com/us/app/apple-store/id499829904?mt=12", "_system"
      );
    } else {
      window.open(
        "https://itunes.apple.com/us/app/coming-soon/id499829904?mt=12", "_blank"
      );
    }
  }

  openLogin() {
    this.messages.openEmailLogin();
  }

  openSearch() {
    this.messages.changePage({
      page: "search"
    });
  }

  openSettings() {
    this.messages.changePage({
      page: "settings"
    });
  }

  submitFeedback() {
    // CordovaOnly
    if (!!window.cordova) {
      let app;
      if (this.platform.is('ios')) {
        app = 'fb://';
      } else if (this.platform.is('android')) {
        app = 'com.facebook.katana';
      }
      this.appAvailability.check(app).then((yes: boolean) => {
        window.openSystem("https://www.facebook.com/pg/MusicBlobs/reviews/", "_system");
      }, (no: boolean) => {
        window.open("https://www.facebook.com/pg/MusicBlobs/reviews/");
      });
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      window.open("https://www.facebook.com/pg/MusicBlobs/reviews/", "_blank");
    }
    // BrowserOnly
  }

  openSampleVisualizer() {
    if (!this.audioPlayer.playerOpen) {
      this.tempTitle = 'Visualize Cardi B';
      this.trackOpener.loadTrackByID("Be Careful-Cardi B").then(() => {
        this.messages.changePage({
          page: "visualizer",
          song: "Be Careful-Cardi B"
        });
      });
    } else {
      this.messages.changePage({
        page: "visualizer"
      });
    }
  }

  ionViewWillEnter() {
    this.doNotLoad = true;
    // BrowserOnly
    const ua = navigator.userAgent.toLowerCase();
    this.isCordova = !!window.cordova;
    this.isAndroid = ua.indexOf("android") > -1;
    this.isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    // BrowserOnly
    // CordovaOnly
    if (this.platform.is('ios')) {
      this.isIOS = true;
    } else if (this.platform.is('android')) {
      this.isAndroid = true;
    }
    // CordovaOnly
    // BrowserOnly
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      if (user.isAnonymous) {
        this.isUser = false;
      } else {
        this.isUser = true;
      }
      this.uid = user.uid;
    }, err => {
      console.error('home.ts 286', err);
    });
    if (this.actionSheet.sortBy === "oldest") {
      this.segment = "latest";
    } else if (this.actionSheet.sortBy === "highestscore") {
      this.segment = "popular";
    } else {
      this.segment = "sort";
    }
    this.pageInitTime = new Date().getTime();
    this.uniqueKey = new Date().getTime();
    this.$html = $("html");
    window.removeWebSplash();
  }

  ionViewDidEnter() {
    this.watchSliderUpdates$ = this.messages.watchUpdateHomeSlider().subscribe(() => {
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 0);
    });
    setTimeout(() => {
      this.resizeSlides();
    }, 2400);
    this.resizeSlides();
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
    setTimeout(() => {
      this.$stickyBar = $("#inner-segment");
      this.$scrollContent = $(".ion-page .scroll-content");
      this.stickyHero = $(".sticky.hero");
      this.offsetTop = this.$stickyBar.get(0).offsetTop + 2;
      this.sidebarWidth =
        this.$scrollContent.outerWidth() - this.$stickyBar.outerWidth();
      this.$scrollContent.bind("scroll." + this.uniqueKey, () => {
        clearTimeout(this.contentScrollTimeout);
        this.contentScrollTimeout = setTimeout(() => {
          this.messages.contentScroll();
        }, 1400);
        this.scrollFunc();
      });
      this.scrollFunc();
    }, 0);
    window.waitingOnData = true;
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.tracks = this.audioPlayer.addShuffleProperty(this.tracks);
      this.tracksProd = this.tracks.slice(0);
    });
    this.runLoadStepInterval();
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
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
    this.backgroundSelector = $("#color-fade");
    if (!this.audioPlayer.isMobile) {
      this.runBackgroundAnimation();
    }
    this.tracking.trackPage("Home");
    this.getInitialMusic();
    this.loaded = true;
    /*this.ngZone.runOutsideAngular(() => {
      $(document).ready(() => {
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
            console.log('trying to load particles');
            window.particlesJS.load(
              "particles-js",
              "/assets/particles.json",
              () => {
                this.fadeIn = true;
                window.particlesJSLoaded = true;
              }
            );
          }*/
  }

  scrollFunc() {
    if (this.$scrollContent.get(0).scrollTop - 50 >= this.offsetTop) {
      if (!this.hasSticky) {
        this.$stickyBar.css("padding-right", this.sidebarWidth);
        this.stickyHero.removeClass("fadeIn");
        this.stickyHero.addClass("fadeOut");
        this.$html.addClass("sticky-bar");
        this.hasSticky = true;
        /*if (!this.audioPlayer.isMobile && false) {
          window.pJSDom[0].pJS.particles.move.enable = false;
          window.pJSDom[0].pJS.interactivity.events.onhover.enable = false;
          window.pJSDom[0].pJS.interactivity.events.onclick.enable = false;
          window.pJSDom[0].pJS.fn.particlesRefresh();
        }*/
      }
    } else {
      if (this.hasSticky) {
        this.$stickyBar.css("padding-right", 0);
        this.$html.removeClass("sticky-bar");
        this.hasSticky = false;
        this.stickyHero.removeClass("fadeOut");
        this.stickyHero.addClass("fadeIn");
        /*if (!this.audioPlayer.isMobile && false) {
          window.pJSDom[0].pJS.particles.move.enable = true;
          window.pJSDom[0].pJS.interactivity.events.onhover.enable = true;
          window.pJSDom[0].pJS.interactivity.events.onclick.enable = true;
          window.pJSDom[0].pJS.fn.particlesRefresh();
        }*/
      }
    }
  }

  windowResize() {
    this.offsetTop = $("#inner-segment").get(0).offsetTop + 2;
    this.scrollFunc();
  }

  getInitialMusic() {
    this.$editorsPicks = this.musicProvider.getAllMusic().subscribe((data: any) => {
      this.$editorsPicks.unsubscribe();
      window.dataLength = data.length;
      if (window.waitingOnData) {
        this.messages.dataLoaded();
        window.waitingOnData = false;
      }
      this.tracks = data;
      this.setRetrievedAt();
      clearInterval(this.trackLoader);
      this.trackLoader = setInterval(() => {
        if (this.tracks[this.trackLoaderIndex]) {
          this.tracksProd.push(this.tracks[this.trackLoaderIndex]);
          this.trackLoaderIndex++;
          this.cd.detectChanges();
        }
        if (
          this.trackLoaderIndex === this.tracks.length ||
          !this.tracks[this.trackLoaderIndex]
        ) {
          this.meta.refreshPlaylistMeta(this.tracksProd);
          clearInterval(this.trackLoader);
        }
      }, 21);
      this.lastDoc = this.tracks[this.tracks.length - 1].doc;
      if (!this.audioPlayer.playlistDate) {
        const date = new Date();
        this.playlistDate = date;
        this.audioPlayer.playlistDate = date;
        this.updatePlaylist();
      }
      if (data.length === 14) {
        //this.$editorsPicks.unsubscribe();
      }
      clearTimeout(this.preloadTimeout);
      this.preloadTimeout = setTimeout(() => {
        if (this.tracks[0]) {
          window.preloadTrack("https://audio.musicblobs.com/" + this.tracks[0].fileid + ".mp3", true);
        }
      }, 2400);
    }, err => {
      console.error('home.ts 462', err);
    });
  }

  runLoadStepInterval() {
    this.loadStep = 0;
    clearInterval(this.loadStepInterval);
    this.loadStepInterval = setInterval(() => {
      this.loadStep++;
    }, 8000);
  }

  segmentChanged(event) {
    if (this.$html && (event.value === "popular" || event.value === "latest")) {
      this.tracksProd = [];
      this.tracks = [];
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearInterval(this.trackLoader);
      if (this.segmentReady) {
        this._segment = setTimeout(() => {
          this.segmentReady = true;
        }, 2000);
        this.segmentReady = false;
        this.endOfList = false;
        if (event.value === "popular") {
          if (this.hasSticky) {
            window.headerSegment.hide();
            $(".ion-page .scroll-content").scrollTop(this.offsetTop);
            setTimeout(() => {
              window.headerSegment.show();
            }, 333);
          }
          clearTimeout(window._sortAnimFirst);
          clearTimeout(window._segmentAnim);
          clearTimeout(window._sortAnim);
          this.messages.sortChanged();
          this.$html.removeClass("hide-songs");
          this.actionSheet.sortBy = "highestscore";
          this.musicProvider.changeFilter(this.actionSheet.sortBy);
          this.searchProvider.changeFilter(this.actionSheet.sortBy);
          this.pageInitTime = new Date().getTime();
          window.waitingOnData = true;
          this.hasSorted = true;
        } else if (event.value === "latest") {
          if (this.hasSticky) {
            window.headerSegment.hide();
            $(".ion-page .scroll-content").scrollTop(this.offsetTop);
            setTimeout(() => {
              window.headerSegment.show();
            }, 333);
          }
          clearTimeout(window._sortAnimFirst);
          clearTimeout(window._segmentAnim);
          clearTimeout(window._sortAnim);
          this.messages.sortChanged();
          this.$html.removeClass("hide-songs");
          this.actionSheet.sortBy = "oldest";
          this.musicProvider.changeFilter(this.actionSheet.sortBy);
          this.searchProvider.changeFilter(this.actionSheet.sortBy);
          this.pageInitTime = new Date().getTime();
          window.waitingOnData = true;
          this.hasSorted = true;
        }
        this.getInitialMusic();
      } else {
        this.$html.addClass("hide-songs");
        clearTimeout(this._segmentRetry);
        this._segmentRetry = setTimeout(() => {
          this.segmentChanged(event);
        }, 50);
      }
    }
  }

  openSortBy() {
    this.actionSheet.openSortMenu(true, () => {
      if (this.hasSticky) {
        window.headerSegment.hide();
        $(".ion-page .scroll-content").scrollTop(this.offsetTop);
        setTimeout(() => {
          window.headerSegment.show();
        }, 333);
      }
      this.$html.removeClass("hide-songs");
      this.tracksProd = [];
      this.tracks = [];
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearInterval(this.trackLoader);
      clearTimeout(window._sortAnimFirst);
      clearTimeout(window._segmentAnim);
      clearTimeout(window._sortAnim);
      this.endOfList = false;
      this.messages.sortChanged();
      this.pageInitTime = new Date().getTime();
      window.waitingOnData = true;
      this.hasSorted = true;
      this.getInitialMusic();
    });
  }

  getSortBy() {
    if (this.freezeSortBy) {
      this.sortByIcon = this.freezeIcon;
      return this.freezeText;
    }
    if (this.shuffle > this.pageInitTime) {
      if (this.sortByIcon !== "") {
        this.sortByIcon = "";
        this.cd.detectChanges();
      }
      window.sortByIcon = "";
      window.sortByText = ": Shuffled";
      return ": Shuffled";
    }
    const prettyName: any = this.actionSheet.getPrettyName();
    if (prettyName.text !== "") {
      if (this.sortByIcon !== prettyName.icon) {
        this.sortByIcon = prettyName.icon;
        this.cd.detectChanges();
      }
      window.sortByIcon = prettyName.icon;
      window.sortByText = ": " + prettyName.text;
      return ": " + prettyName.text;
    } else {
      window.sortByIcon = "";
      window.sortByText = "";
      return "";
    }
  }

  doInfinite(infiniteScroll) {
    setTimeout(() => {
      window.waitingOnData = true;
      const newMusic = this.musicProvider
        .getAllMusic(this.lastDoc)
        .subscribe((data: any) => {
          clearTimeout(this.infiniteTimeout);
          if (data.length === 0) {
            this.endOfList = true;
          }
          if (data.length === 14) {
            this.tracks = this.tracks.concat(
              this.audioPlayer.addShuffleProperty(data)
            );
            for (var i = 0; i < data.length; i++) {
              if (this.tracks[this.trackLoaderIndex]) {
                this.tracksProd.push(this.tracks[this.trackLoaderIndex]);
                this.meta.addPlaylistTrackMeta(
                  this.tracks[this.trackLoaderIndex],
                  this.trackLoaderIndex + 1
                );
                this.trackLoaderIndex++;
              }
            }
            this.cd.detectChanges();
            window.dataLength = this.tracks.length;
            if (window.waitingOnData) {
              this.messages.dataLoaded();
              window.waitingOnData = false;
            }
            this.lastDoc = this.tracks[this.tracks.length - 1].doc;
            this.updatePlaylist();
            newMusic.unsubscribe();
            infiniteScroll.complete();
          } else {
            this.infiniteTimeout = setTimeout(() => {
              this.tracks = this.tracks.concat(
                this.audioPlayer.addShuffleProperty(data)
              );
              for (var i = 0; i < data.length; i++) {
                if (this.tracks[this.trackLoaderIndex]) {
                  this.tracksProd.push(this.tracks[this.trackLoaderIndex]);
                  this.trackLoaderIndex++;
                }
              }
              this.cd.detectChanges();
              window.dataLength = this.tracks.length;
              if (window.waitingOnData && data.length !== 0) {
                this.messages.dataLoaded();
              }
              window.waitingOnData = false;
              this.endOfList = true;
              this.lastDoc = this.tracks[this.tracks.length - 1].doc;
              this.updatePlaylist();
              newMusic.unsubscribe();
              infiniteScroll.complete();
            }, 300);
          }
        }, err => {
          console.error('home.ts 655', err);
        });
    }, 0);
  }

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.tracks.length; i++) {
      this.tracks[i].retrievedAt = retrievedAt;
      if (this.tracksProd[i]) {
        this.tracksProd[i].retrievedAt = retrievedAt;
      }
    }
  }

  updatePlaylist() {
    if (
      this.playlistDate === this.audioPlayer.playlistDate &&
      !this.hasSorted
    ) {
      setTimeout(() => {
        this.tracksProdPiped = this.virtualSongs._results.map(value => {
          return value.track;
        });
        this.audioPlayer.setPlaylist(this.tracksProdPiped);
      }, 333);
    }
  }

  async playTrack(track, index) {
    if (!this.$scrollContent) {
      this.$scrollContent = $(".ion-page .scroll-content");
    }
    this.$scrollContent.addClass("disable-ripple");
    clearTimeout(this._disableRipple);
    this._disableRipple = setTimeout(() => {
      this.$scrollContent.removeClass("disable-ripple");
    }, 333);
    await new Promise(res => setTimeout(res, 333));
    if (!this.disablePlay) {
      this.audioPlayer.playerOpen = true;
      const date = new Date();
      this.playlistDate = date;
      this.audioPlayer.playlistDate = date;
      this.tracksProdPiped = this.virtualSongs._results.map(value => {
        return value.track;
      });
      this.audioPlayer.setPlaylist(this.tracksProdPiped);
      this.hasSorted = false;
      this.audioPlayer.playSong(track, false, false, index, true);
      this.audioPlayer.playlistMeta.service = "All";
      this.audioPlayer.playlistMeta.channel = "All";
    }
  }

  runBackgroundAnimation() {
    this.ngZone.runOutsideAngular(() => {
      this.backgroundInterval = requestAnimationFrame(() =>
        this.updateGradient()
      );
    });
  }

  updateGradient() {
    this.ngZone.runOutsideAngular(() => {
      if (!this.hasSticky) {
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
        if (this.backgroundSelector) {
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
        }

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
        if (window.enableAllAnimations) {
          this.backgroundInterval = requestAnimationFrame(() =>
            this.updateGradient()
          );
        } else {
          this._enableAllAnimations = setTimeout(() => {
            this.backgroundInterval = requestAnimationFrame(() =>
              this.updateGradient()
            );
          }, 333);
        }
      } else {
        setTimeout(() => {
          this.backgroundInterval = requestAnimationFrame(() =>
            this.updateGradient()
          );
        }, 500);
      }
    });
  }

  showBrowseChannelsButton() {
    if (
      $("ion-split-pane").hasClass("split-pane-visible") ||
      window.changingToViz
    ) {
      return false;
    } else {
      return true;
    }
  }

  leaveReview() {
    // CordovaOnly
    if (!!window.cordova) {
      if (this.review.isRatingSupported()) {
        this.review.rating()
          .then(() => { }).catch(e => {
            console.error('Error launching leave review module', e);
          });
      } else {
        this.review.launch();
      }
    }
    // CordovaOnly
  }

  ionViewWillLeave() {
    clearTimeout(this._enableAllAnimations);
    cancelAnimationFrame(this.backgroundInterval);
    if (this.$editorsPicks) this.$editorsPicks.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    if (this.auth$) this.auth$.unsubscribe();
    clearTimeout(this.infiniteTimeout);
    clearTimeout(window._sortAnimFirst);
    clearTimeout(window._segmentAnim);
    clearTimeout(window._sortAnim);
    clearTimeout(this._segmentRetry);
    clearTimeout(this._segment);
    clearTimeout(this._disableRipple);
    clearInterval(this.loadStepInterval);
    this.$scrollContent.unbind("scroll." + this.uniqueKey);
    if (this.watchSliderUpdates$) this.watchSliderUpdates$.unsubscribe();
  }

  ionViewCanLeave() {
    this.freezeIcon = this.sortByIcon;
    this.freezeText = this.getSortBy();
    this.freezeSortBy = true;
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
      }*/
  }
}
