import {
  ChangeDetectorRef,
  Component,
  ViewChild,
  ViewChildren
} from "@angular/core";
import { IonicPage, NavParams } from "ionic-angular";

import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { CHANNELS } from "../../constants/channels";
import { MessagesProvider } from "../../providers/messages/messages";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { SearchProvider } from "../../providers/search/search";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";

declare let window;
declare let $;

@IonicPage({
  name: "chart",
  segment: "chart/:service/:slug"
})
@Component({
  selector: "page-music-list",
  templateUrl: "music-list.html"
})
export class MusicListPage {
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChildren("song") virtualSongs;
  disablePlay: boolean = false;
  disableSongFadeInAnimation: boolean = false;
  enablePlay;
  $music: any;
  iconSrc: string;
  playListTitle: string;
  resizeFunction;
  channel;
  tracks: any = [];
  hashLogo = window.hashLogo;
  textLogo = window.textLogo;
  loadStep = 0;
  infiniteMusic$ = [];
  preloadTimeout;
  endOfList: boolean = false;
  infinite$ = [];
  hasData: boolean = false;
  infiniteTimeout;
  playlistDate;
  pageInitTime;
  tracksProd = [];
  shuffle$;
  shuffle;
  $html;
  segment: string = "latest";
  sortByIcon;
  _segment;
  _segmentRetry;
  segmentReady: boolean = true;
  $stickyBar;
  $scrollContent;
  offsetTop;
  uniqueKey;
  hasSticky: boolean = false;
  sidebarWidth: number = 0;
  hasSorted: boolean = false;
  $virtScroll;
  _disableRipple;
  trackLoader;
  trackLoaderIndex = 0;
  infiniteNewMusic;
  loadStepInterval;
  touchItemIndex = -1;
  contentScrollTimeout;
  tracksProdPiped;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  scrollbarWidth = window.scrollbarWidth;

  constructor(
    public tracking: TrackingProvider,
    public navParams: NavParams,
    public musicProvider: FirebaseMusicProvider,
    public audioPlayer: AudioPlayerProvider,
    private messages: MessagesProvider,
    private actionSheet: ActionSheetProvider,
    private searchProvider: SearchProvider,
    private cd: ChangeDetectorRef,
    private meta: MetaProvider,
    public cast: CastProvider
  ) { }

  ionViewDidLoad() {
    let channels = CHANNELS.LIST;
    let service = this.navParams.get("service");
    let slug = this.navParams.get("slug");
    for (var i = 0; i < channels.length; i++) {
      if (
        channels[i].service.toLowerCase() === service &&
        channels[i].slug === slug
      ) {
        this.channel = channels[i];
        break;
      }
    }
    if (this.channel.service === "HypeM") {
      this.iconSrc = "/assets/icon/hypem.png";
    } else if (this.channel.service === "SoundCloud") {
      this.iconSrc = "/assets/icon/soundcloud.png";
    }
    this.playListTitle = this.channel.service + " - " + this.channel.chart;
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

  ionViewWillEnter() {
    if (this.actionSheet.sortBy === "oldest") {
      this.segment = "latest";
    } else if (this.actionSheet.sortBy === "highestscore") {
      this.segment = "popular";
    } else {
      this.segment = "sort";
    }
    this.pageInitTime = new Date().getTime();
    this.$html = $("html");
    window.removeWebSplash();
  }

  windowResize() {
    this.offsetTop = $("#inner-segment").get(0).offsetTop;
    this.scrollFunc();
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
    setTimeout(() => {
      this.uniqueKey = new Date().getTime();
      this.$stickyBar = $("#inner-segment");
      this.$scrollContent = $(".ion-page .scroll-content");
      this.offsetTop = this.$stickyBar.get(0).offsetTop;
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
    $(".ion-page .scroll-content").scroll(() => { });
    window.waitingOnData = true;
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.tracks = this.audioPlayer.addShuffleProperty(this.tracks);
      this.tracksProd = this.tracks.slice(0);
    });
    this.tracking.trackPage(this.channel.service + " - " + this.channel.chart);
    this.getInitialMusic();
    this.runLoadStepInterval();
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
  }

  scrollFunc() {
    if (this.$scrollContent.get(0).scrollTop - 50 >= this.offsetTop) {
      if (!this.$html.hasClass("sticky-bar")) {
        this.$stickyBar.css("padding-right", this.sidebarWidth);
        this.$html.addClass("sticky-bar");
        this.hasSticky = true;
      }
    } else {
      if (this.$html.hasClass("sticky-bar")) {
        this.$stickyBar.css("padding-right", 0);
        this.$html.removeClass("sticky-bar");
        this.hasSticky = false;
      }
    }
  }

  runLoadStepInterval() {
    this.loadStep = 0;
    clearInterval(this.loadStepInterval);
    this.loadStepInterval = setInterval(() => {
      this.loadStep++;
    }, 8000);
  }

  getInitialMusic() {
    this.$music = this.musicProvider
      .getMusic(this.channel.service, this.channel.chart, false)
      .subscribe((data: any) => {
        this.$music.unsubscribe();
        window.dataLength = data.length;
        if (window.waitingOnData) {
          this.messages.dataLoaded();
          window.waitingOnData = false;
        }
        this.hasData = true;
        this.tracks = data;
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
        if (!this.audioPlayer.playlistDate) {
          const date = new Date();
          this.playlistDate = date;
          this.audioPlayer.playlistDate = date;
          this.updatePlaylist();
        }
        /*if (data.length === 14) {
            this.$music.unsubscribe();
          }*/
        clearTimeout(this.preloadTimeout);
        this.preloadTimeout = setTimeout(() => {
          if (this.tracks[0]) {
            window.preloadTrack("https://audio.musicblobs.com/" + this.tracks[0].fileid + ".mp3", true);
          }
        }, 2400);
      }, err => {
        console.error('music-list.ts 247', err);
      });
  }

  doInfinite(infiniteScroll) {
    setTimeout(() => {
      window.waitingOnData = true;
      if (this.infiniteNewMusic) this.infiniteNewMusic.unsubscribe();
      this.infiniteNewMusic = this.musicProvider
        .getMusic(
          this.channel.service,
          this.channel.chart,
          this.tracks[this.tracks.length - 1].doc
        )
        .subscribe((data: any) => {
          clearTimeout(this.infiniteTimeout);
          if (data.length === 0) {
            this.endOfList = true;
          }
          if (data.length === 14) {
            this.tracks = this.tracks.concat(data);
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
            this.updatePlaylist();
            this.infiniteNewMusic.unsubscribe();
            infiniteScroll.complete();
          } else {
            this.infiniteTimeout = setTimeout(() => {
              this.tracks = this.tracks.concat(data);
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
              this.endOfList = true;
              window.waitingOnData = false;
              this.updatePlaylist();
              this.infiniteNewMusic.unsubscribe();
              infiniteScroll.complete();
            }, 300);
          }
        }, err => {
          console.error('music-list.ts 309', err);
        });
    }, 0);
  }

  async segmentChanged(event) {
    clearInterval(this.trackLoader);
    if (this.$html && (event.value === "popular" || event.value === "latest")) {
      this.tracksProd = [];
      this.tracks = [];
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.cd.detectChanges();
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

  ionViewCanLeave() {
    this.freezeIcon = this.sortByIcon;
    this.freezeText = this.getSortBy();
    this.freezeSortBy = true;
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
      this.hasSorted = false;
      this.tracksProdPiped = this.virtualSongs._results.map(value => {
        return value.track;
      });
      this.audioPlayer.setPlaylist(this.tracksProdPiped);
      this.audioPlayer.playSong(track, false, false, index, true);
      this.audioPlayer.playlistMeta.service = this.channel.service;
      this.audioPlayer.playlistMeta.channel = this.channel.chart;
    }
  }

  ionViewWillLeave() {
    if (this.$music) this.$music.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    clearTimeout(this.infiniteTimeout);
    clearTimeout(window._sortAnimFirst);
    clearTimeout(window._segmentAnim);
    clearTimeout(window._sortAnim);
    clearTimeout(this._segmentRetry);
    clearTimeout(this._segment);
    clearTimeout(this._disableRipple);
    clearInterval(this.trackLoader);
    clearInterval(this.loadStepInterval);
    if (this.infiniteNewMusic) this.infiniteNewMusic.unsubscribe();
    this.$scrollContent.unbind("scroll." + this.uniqueKey);
  }
}
