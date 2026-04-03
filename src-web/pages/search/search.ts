import {
  Component,
  ViewChild,
  ViewChildren,
  ChangeDetectorRef
} from "@angular/core";
import { IonicPage, NavParams } from "ionic-angular";
import { AngularFirestore } from '@angular/fire/firestore';

import "rxjs/add/operator/map";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MessagesProvider } from "../../providers/messages/messages";
import { SearchProvider } from "../../providers/search/search";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";

declare let window;
declare let $;

@IonicPage({
  name: "search",
  segment: "search/:term"
})
@Component({
  selector: "page-search",
  templateUrl: "search.html"
})
export class SearchPage {
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChildren("song") virtualSongs;
  date;
  private disablePlay: boolean = false;
  hasResults: boolean = false;
  resizeFunction;
  searchRef;
  searchTracks = [];
  searchQuery: any = "";
  tracks = [];
  searchShowing: boolean = false;
  waitingOnResults: boolean = true;
  watchSearchQuery$;
  watchSearchQueryExternal$;
  $search;
  loadStep = 0;
  _tracker;
  preloadTimeout;
  $html;
  _waitForTracks;
  tmpTracks = [];
  tracksProd = [];
  loadStepInterval;
  $scrollContent;
  _disableRipple;
  tracksProdPiped;
  touchItemIndex = -1;
  pageInitTime;
  shuffle$;
  shuffle;
  scrollbarWidth = window.scrollbarWidth;
  autoPlay: boolean = false;
  autoPlayQuery: any;

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private db: AngularFirestore,
    private messages: MessagesProvider,
    private search: SearchProvider,
    private tracking: TrackingProvider,
    private navParams: NavParams,
    private cd: ChangeDetectorRef,
    private meta: MetaProvider,
    public cast: CastProvider
  ) { }

  ionViewWillEnter() {
    this.pageInitTime = new Date().getTime();
    const tag = window.location.pathname.substring(0, 8);
    let id;
    if (tag === "/search/") {
      id = decodeURIComponent(window.location.pathname.substring(8));
    } else {
      id = this.navParams.get("term");
    }
    if (id === "" || id === "undefined") {
      this.searchQuery = "query";
    } else {
      this.searchQuery = id;
    }
    if (this.navParams.get("autoplay") === true) {
      this.autoPlayQuery = this.searchQuery;
      this.autoPlay = true;
    }
    window.removeWebSplash();
  }

  runSearchWatch() {
    setTimeout(() => {
      this.watchSearchQuery$ = this.messages
        .watchSearchQuery()
        .subscribe(data => {
          if (this.autoPlayQuery !== this.searchQuery) {
            this.autoPlay = false;
          }
          this.handleQuery(data);
        });
      this.watchSearchQueryExternal$ = this.messages.watchExternalSearchQuery().subscribe(data => {
        if (data.play) {
          this.autoPlay = true;
          this.autoPlayQuery = data.query;
        } else {
          this.autoPlay = false;
          this.autoPlayQuery = false;
        }
        this.handleQuery(data.query);
      });
    }, 690);
  }

  handleQuery(data) {
    if (data === false || this.searchQuery === data) {
      if (this.autoPlay && this.searchQuery === data && this.tracksProd.length > 0) {
        this.handleAutoPlay();
      }
      return;
    }
    this.tracksProd = [];
    this.runInterval();
    if (data === undefined || data === "") {
      data = "query";
    }
    clearTimeout(this._tracker);
    this.searchQuery = data;
    window.history.replaceState("", "", "/search/" + encodeURIComponent(this.searchQuery));
    this.waitingOnResults = true;
    this.cd.detectChanges();
    this.searchTracks.forEach(item => item.unsubscribe());
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
    this.$html = $("html");
    this.$scrollContent = $(".ion-page .scroll-content");
    this.runSearchWatch();
    setTimeout(() => {
      this.$search = this.search.searchMusic().subscribe((data: any) => {
        if (data.length === 0 || this.searchQuery === "query") {
          this.waitingOnResults = false;
          this.hasResults = true;
          return;
        }
        this.tracks = data;
        for (var i = 0; i < this.tracks.length; i++) {
          if (this.tracks[i].objectID.includes("�")) {
            this.tracks.splice(i, 1);
          }
        }
        this.tmpTracks = this.tracks.slice(0);
        this.searchRef = data.map(item => {
          return this.db.collection("music").doc(item.objectID);
        });
        this.searchTracks.forEach(sub => {
          if (sub) sub.unsubscribe();
        });
        this.searchTracks = this.searchRef.map((doc, index) => {
          return doc
            .snapshotChanges()
            .map(x => {
              return {
                id: x.payload.id,
                ...x.payload.data()
              };
            })
            .subscribe(data => {
              for (var i = 0; i < this.tracks.length; i++) {
                if (data.src === this.tracks[i].src) {
                  this.tmpTracks[i] = data;
                  clearTimeout(this._waitForTracks);
                  clearTimeout(window._sortAnimFirst);
                  clearTimeout(window._segmentAnim);
                  clearTimeout(window._sortAnim);
                  this._waitForTracks = setTimeout(() => {
                    this.waitingOnResults = false;
                    //this.tracksProd = this.tmpTracks.slice(0);
                    this.tracksProd = [];
                    this.cd.detectChanges();
                    let i = 0;
                    if (this.searchQuery !== "query") {
                      const initialSearchQuery = this.searchQuery;
                      const trackLoader = setInterval(() => {
                        if (this.tmpTracks[i] && this.tmpTracks[i].id) {
                          this.tracksProd.push(this.tmpTracks[i]);
                        }
                        this.cd.detectChanges();
                        this.searchTracks[i].unsubscribe();
                        i++;
                        if (
                          i === this.tmpTracks.length ||
                          initialSearchQuery !== this.searchQuery
                        ) {
                          if (this.autoPlay) {
                            this.handleAutoPlay();
                          }
                          this.meta.refreshPlaylistMeta(this.tracksProd);
                          clearInterval(trackLoader);
                        }
                      }, 21);
                    }
                    clearTimeout(this._waitForTracks);
                    clearTimeout(window._sortAnimFirst);
                    clearTimeout(window._segmentAnim);
                    clearTimeout(window._sortAnim);
                    this.messages.sortChanged();
                  }, 667);
                  this.date = new Date();
                  clearTimeout(this._tracker);
                  this._tracker = setTimeout(() => {
                    this.tracking.trackPage(
                      "Search Results for " + this.searchQuery
                    );
                    clearTimeout(this.preloadTimeout);
                    this.preloadTimeout = setTimeout(() => {
                      window.preloadTrack("https://audio.musicblobs.com/" + this.tracks[0].fileid + ".mp3", true);
                    }, 2400);
                  }, 4000);
                  return;
                }
              }
            }, err => {
              console.error('search.ts 232', err);
            });
        });
      }, err => {
        console.error('search.ts 236', err);
      });
    }, 1000);
    this.messages.searchClicked();
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.tmpTracks = this.audioPlayer.addShuffleProperty(this.tmpTracks);
      this.tracksProd = this.tmpTracks.slice(0);
    });
  }

  handleAutoPlay() {
    if (window.noUserActivity) {
      window.automatedClickFix = true;
      $(document).click(e => {
        if ($(e.target).closest('ion-footer').length > 0) {
          return false;
        } else {
          window.automatedClickFix = false;
        }
      });
    }
    this.playTrack(this.tracksProd[0], 0);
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

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.tmpTracks.length; i++) {
      this.tmpTracks[i].retrievedAt = retrievedAt;
      if (this.tracksProd[i]) {
        this.tracksProd[i].retrievedAt = retrievedAt;
      }
    }
  }

  runInterval() {
    this.loadStep = 0;
    clearInterval(this.loadStepInterval);
    this.loadStepInterval = setInterval(() => {
      this.loadStep++;
    }, 8000);
  }

  searchInput() {
    if (this.searchQuery !== "query" && this.searchQuery !== false) {
      return this.searchQuery;
    } else {
      return "";
    }
  }

  async playTrack(track, index) {
    this.$scrollContent.addClass("disable-ripple");
    clearTimeout(this._disableRipple);
    this._disableRipple = setTimeout(() => {
      this.$scrollContent.removeClass("disable-ripple");
    }, 333);
    await new Promise(res => setTimeout(res, 333));
    if (!this.disablePlay) {
      this.$scrollContent.addClass("disable-ripple");
      this.audioPlayer.playerOpen = true;
      this.tracksProdPiped = this.virtualSongs._results.map(value => {
        return value.track;
      });
      this.audioPlayer.setPlaylist(this.tracksProdPiped);
      this.audioPlayer.playlistMeta.service = "Search";
      this.audioPlayer.playlistMeta.channel = this.searchQuery;
      this.audioPlayer.playSong(track, false, false, index, true);
    }
  }

  onShowing(event) {
    this.searchShowing = event;
  }

  ionViewWillLeave() {
    this.messages.newSearchQuery("");
    this.searchQuery = "query";
    if (this.$search) this.$search.unsubscribe();
    if (this.watchSearchQuery$) this.watchSearchQuery$.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    this.searchTracks.forEach(item => item.unsubscribe());
    clearTimeout(this._waitForTracks);
    clearTimeout(window._sortAnimFirst);
    clearTimeout(window._segmentAnim);
    clearTimeout(window._sortAnim);
    clearInterval(this.loadStepInterval);
    clearTimeout(this._disableRipple);
  }
}
