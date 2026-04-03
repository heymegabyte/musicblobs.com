import {
  ChangeDetectorRef,
  Component,
  ViewChild,
  ViewChildren
} from "@angular/core";
import { IonicPage, NavParams } from "ionic-angular";
import { AngularFirestore } from '@angular/fire/firestore';
import { take } from 'rxjs/operators';

import { ToastProvider } from "../../providers/toast/toast";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { SearchProvider } from "../../providers/search/search";
import { SortMusicPipe } from "../../pipes/sort-music/sort-music";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";

declare let window;
declare let $;

@IonicPage({
  name: "history",
  segment: "history/:uid"
})
@Component({
  selector: "page-history",
  templateUrl: "history.html",
  providers: [SortMusicPipe]
})
export class HistoryPage {
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChildren("song") virtualSongs;
  date;
  disableSongFadeInAnimation = false;
  private disablePlay: boolean = false;
  history$;
  historyDocs;
  historyRef;
  historyTracks = [];
  message$;
  originalSortBy;
  resizeFunction;
  usersName;
  userHistory;
  tempSort;
  ionIcon = "time";
  loadStep = 0;
  hasInit: boolean = false;
  preloadTimeout;
  infiniteLoadIndex: number = 0;
  newHistoryTracks;
  playlistDate;
  shuffle;
  pageInitTime;
  segment: string = "latest";
  segmentReady: boolean = true;
  _segment;
  endOfList: boolean = false;
  $html;
  _segmentRetry;
  sortByIcon;
  shuffle$;
  $stickyBar;
  $scrollContent;
  offsetTop;
  uniqueKey;
  hasSticky: boolean = false;
  sidebarWidth: number = 0;
  hasSorted: boolean = false;
  hasNoHistory: boolean = true;
  _infiniteTimeout;
  $virtScroll;
  $whitePanel;
  animation;
  _paintWhite;
  _disableRipple;
  loadStepInterval;
  tracksProd = [];
  trackLoader;
  trackLoaderIndex = 0;
  touchItemIndex = -1;
  contentScrollTimeout;
  lastFavoritedIndex = -1;
  tracksProdPiped;
  watchUserCreated$;
  playlistUID;
  currentUsername = '';
  playlistId;
  isValidHistoryPage;
  isOtherUser: boolean = false;
  signedIn: boolean = false;
  waitingOnHistory: boolean = true;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  needsToRegisterUsername: boolean = false;
  unregisteredUsername: boolean = false;
  scrollbarWidth = window.scrollbarWidth;
  userHasNoTracks: boolean = false;

  constructor(
    public actionSheet: ActionSheetProvider,
    private audioPlayer: AudioPlayerProvider,
    private authProvider: LoginProvider,
    private db: AngularFirestore,
    //public login: LoginProvider,
    private messages: MessagesProvider,
    private tracking: TrackingProvider,
    private musicProvider: FirebaseMusicProvider,
    private searchProvider: SearchProvider,
    private cd: ChangeDetectorRef,
    private sortMusic: SortMusicPipe,
    private meta: MetaProvider,
    public cast: CastProvider,
    public toast: ToastProvider,
    public navParams: NavParams
  ) {
    for (const tag of this.authProvider.userTag) {
      if (tag === this.navParams.get('uid')) {
        this.currentUsername = 'Your ';
      }
    }
  }

  openLogin() {
    this.messages.openEmailLogin();
  }

  navigateToUserHistory() {
    if (this.authProvider.userData && this.authProvider.userData.displayName) {
      this.messages.changePage({
        page: "history",
        uid: this.authProvider.userData.displayName
      });
    } else {
      this.messages.changePage({
        page: "history",
        uid: this.authProvider.uid
      });
    }
  }

  async ionViewDidEnter() {
    window.isOtherUser = true;
    this.watchUserCreated$ = this.messages.watchUserCreated().subscribe(() => {
      if (this.playlistUID === this.authProvider.uid) {
        this.currentUsername = 'Your ';
      }
    });
    window.addEventListener("newFavoriteTrackFromSong", e =>
      this.makeFavoritesMatch(e)
    );
    window.ignoreHistorySegmentChange = true;
    setTimeout(() => {
      window.ignoreHistorySegmentChange = false;
    }, 1000);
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
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.historyTracks = this.audioPlayer.addShuffleProperty(
        this.historyTracks
      );
    });
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
    this.tracking.trackPage("History");
    this.date = new Date();
    await this.getUserDetails();
    this.message$ = this.messages.watchHistoryReady().subscribe(message => {
      if (message === true && !this.hasInit) {
        this.hasInit = true;
        const playlistUID = this.isOtherUser ? this.playlistUID : this.authProvider.uid;
        this.userHistory = this.db
          .collection("users")
          .doc(playlistUID)
          .collection("userHistory", ref =>
            ref
              .where("action", "==", "Finished track")
              .orderBy("ts", "desc")
              .limit(14)
          )
          .snapshotChanges();
        this.history$ = this.userHistory.pipe(take(1)).subscribe((data: any) => {
          if (data.length === 0) this.waitingOnHistory = false;
          let mapped = data.map((x: any) => {
            return {
              doc: x.payload.doc,
              docid: x.payload.doc.id,
              id: x.payload.doc.data().track,
              ...x.payload.doc.data()
            };
          });
          if (this.actionSheet.sortBy !== "history-override") {
            mapped = mapped.filter((y: any) => {
              let times = 0;
              for (var i = 0; i < data.length; i++) {
                if (mapped[i].id === y.id) {
                  times++;
                  if (times > 1) return false;
                }
              }
              return true;
            });
          }
          this.historyDocs = mapped.map(track => {
            return {
              doc: track.doc,
              docid: track.docid,
              ref: this.db.collection("music").doc(track.id),
              id: track.id,
              ts: track.ts
            };
          });
          let promises = [];
          this.newHistoryTracks = this.historyDocs.map((item, index) => {
            let promise = new Promise(resolve => {
              let sub = item.ref.valueChanges().subscribe(data => {
                data.ts = item.ts;
                data.id = item.id;
                data.doc = item.doc;
                data.docid = item.docid;
                if (data) {
                  sub.unsubscribe();
                  resolve(data);
                }
                clearTimeout(this.preloadTimeout);
                this.preloadTimeout = setTimeout(() => {
                  if (this.historyTracks[0]) {
                    window.preloadTrack("https://audio.musicblobs.com/" + this.historyTracks[0].fileid + ".mp3", true);
                  }
                }, 2400);
              }, err => {
                console.error('history.ts 257', err);
              });
            });
            promises.push(promise);
          });
          if (promises.length === 0) this.userHasNoTracks = true;
          Promise.all(promises).then(data => {
            if (promises.length > 0) {
              this.historyTracks = this.sortByDate(data);
              if (!this.audioPlayer.playlistDate) {
                const date = new Date();
                this.playlistDate = date;
                this.audioPlayer.playlistDate = date;
                this.updatePlaylist();
              }
              clearInterval(this.trackLoader);
              this.trackLoader = setInterval(() => {
                this.tracksProd.push(this.historyTracks[this.trackLoaderIndex]);
                this.trackLoaderIndex++;
                this.waitingOnHistory = false;
                this.cd.detectChanges();
                this.date = new Date().getTime();
                if (
                  this.trackLoaderIndex === this.historyTracks.length ||
                  !this.historyTracks[this.trackLoaderIndex]
                ) {
                  this.meta.refreshPlaylistMeta(this.tracksProd);
                  clearInterval(this.trackLoader);
                  this.$html.removeClass("hide-bottom-widgets");
                }
                this.hasNoHistory = false;
              }, 21);
              if (data.length < 14) {
                this.endOfList = true;
              }
            } else {
              this.hasNoHistory = true;
            }
          });
        }, err => {
          console.error('history.ts 295', err);
        });
      }
    });
    this.loadStep = 0;
    this.loadStepInterval = setInterval(() => {
      this.loadStep++;
    }, 8000);
  }

  getUserDetails() {
    return new Promise(async resolve => {
      const historyChange = await new Promise(resolve => {
        function makeSureHistoryChanged(times) {
          if (window.location.pathname.substring(0, 9) !== '/history/') {
            setTimeout(() => {
              if (times > 100) {
                console.error('makeSureHistoryChanged() failed to detect changes in time on history page.');
                return resolve(false);
              }
              return makeSureHistoryChanged(times + 1);
            }, 50);
          } else {
            return resolve(true);
          }
        }
        makeSureHistoryChanged(0);
      });
      if (historyChange) {
        this.playlistId = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
      } else {
        this.toast.create({
          message: 'A navigation error occurred. Try reloading the app.',
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        this.messages.changePage({
          page: 'home'
        });
        return resolve();
      }
      const currentUser = await this.authProvider.forceGetUser();
      this.isValidHistoryPage = true;
      this.needsToRegisterUsername = false;
      this.unregisteredUsername = false;
      if (currentUser.uid === this.playlistId) {
        this.isOtherUser = false;
        window.isOtherUser = false;
        this.playlistUID = currentUser.uid;
        this.currentUsername = 'Your ';
        await this.db.collection("users").doc(currentUser.uid).ref.get().then((doc) => {
          if (doc.exists) {
            const data = doc.data();
            if (data.displayName) {
              window.history.replaceState(
                "Your Play History",
                "Your Play History",
                "/history/" + data.displayName
              );
            }
            resolve();
          } else {
            resolve();
          }
        }).catch(e => {
          console.error('history.ts 359', e);
        });
      } else if (this.playlistId.length === 'jnI7LxslyqatALGfJyRjlcDJxJk1'.length) {
        this.playlistUID = this.playlistId;
        this.isOtherUser = true;
        window.isOtherUser = true;
        this.db.collection("users").doc(this.playlistId).ref.get()
          .then(doc => {
            if (doc.exists) {
              const data = doc.data();
              if (data.displayName && data.displayName !== null) {
                this.currentUsername = data.displayName;
                window.history.replaceState(
                  this.currentUsername + "'s Play History",
                  this.currentUsername + "'s Play History",
                  "/history/" + this.currentUsername
                );
              } else {
                this.currentUsername = 'Unnamed User\'s ';
                this.needsToRegisterUsername = true;
              }
            } else {
              this.isValidHistoryPage = false;
              this.currentUsername = '';
            }
            resolve();
          }).catch(e => {
            console.error('history.ts 386', e);
          });
      } else {
        this.db.collection("users", ref =>
          ref.where("displayName", "==", this.playlistId)).snapshotChanges().pipe(take(1)).subscribe(docs => {
            if (docs.length > 0) {
              if (docs.length > 1) {
                console.error('More than one user with the same displayName on history page ' + this.playlistId, docs);
              }
              const doc: any = docs[0].payload.doc;
              this.playlistId = doc.id;
              this.playlistUID = this.playlistId;
              if (currentUser.uid === doc.id) {
                this.currentUsername = 'Your ';
                this.isOtherUser = false;
                window.isOtherUser = false;
              } else {
                this.isOtherUser = true;
                window.isOtherUser = true;
                this.currentUsername = doc.data().displayName + "'s ";
              }
            } else {
              this.unregisteredUsername = true;
              this.currentUsername = 'Unregistered User\'s';
              this.isValidHistoryPage = false;
              this.isOtherUser = true;
              window.isOtherUser = true;
            }
            resolve();
          }, err => {
            console.error('history.ts 416', err);
          });

      }
    });
  }

  windowResize() {
    this.offsetTop = $("#inner-segment").get(0).offsetTop;
    this.scrollFunc();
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

  makeFavoritesMatch(event) {
    if (!event) return;
    for (var i = 0; i < this.tracksProd.length; i++) {
      if (this.tracksProd[i].id === event.detail.id) {
        this.tracksProd[i].favorites = this.tracksProd[event.detail.index].favorites;
      }
    }
  }


  onResize() {
    this.paintWhite();
  }

  ionViewWillEnter() {
    this.actionSheet.disableOpenSortBy = true;
    setTimeout(() => {
      this.actionSheet.disableOpenSortBy = false;
    }, 100);
    this.segment = "sort";
    this.pageInitTime = new Date().getTime();
    this.paintWhite();
    this.$html = $("html");
    this.originalSortBy = this.actionSheet.sortBy;
    this.actionSheet.sortBy = "history-override";
    window.removeWebSplash();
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

  doInfinite(infiniteScroll) {
    this.newHistoryTracks = [];
    setTimeout(() => {
      const playlistUID = this.isOtherUser ? this.playlistUID : this.authProvider.uid;
      this.userHistory = this.db
        .collection("users")
        .doc(playlistUID)
        .collection("userHistory", ref =>
          ref
            .where("action", "==", "Finished track")
            .orderBy("ts", "desc")
            .startAfter(this.historyTracks[this.historyTracks.length - 1].doc)
            .limit(14)
        )
        .snapshotChanges();
      this.history$ = this.userHistory.subscribe((data: any) => {
        let mapped = data.map((x: any) => {
          return {
            doc: x.payload.doc,
            docid: x.payload.doc.id,
            id: x.payload.doc.data().track,
            ...x.payload.doc.data()
          };
        });
        if (this.actionSheet.sortBy !== "history-override") {
          mapped = mapped.filter((y: any) => {
            let times = 0;
            for (var i = 0; i < data.length; i++) {
              if (mapped[i].id === y.id) {
                times++;
                if (times > 1) return false;
              }
            }
            return true;
          });
        }
        this.historyDocs = mapped.map(track => {
          return {
            doc: track.doc,
            docid: track.docid,
            ref: this.db.collection("music").doc(track.id),
            id: track.id,
            ts: track.ts
          };
        });
        this.infiniteLoadIndex++;
        let promises = [];
        this.newHistoryTracks = this.historyDocs.map((item, index) => {
          let promise = new Promise(resolve => {
            let sub = item.ref.valueChanges().subscribe(data => {
              data.ts = item.ts;
              data.id = item.id;
              data.doc = item.doc;
              data.docid = item.docid;
              if (data) {
                sub.unsubscribe();
                resolve(data);
              }
            });
          });
          promises.push(promise);
        });
        if (promises.length === 0) this.userHasNoTracks = true;
        Promise.all(promises).then(data => {
          if (promises.length > 0) {
            this.historyTracks = this.historyTracks.concat(this.sortByDate(data));
            this.updatePlaylist();
            const sortedHistoryTracks = this.sortMusic.transform(
              this.historyTracks,
              [this.actionSheet.sortBy, this.date]
            );
            for (var i = 0; i < data.length; i++) {
              if (sortedHistoryTracks[this.trackLoaderIndex]) {
                this.tracksProd.push(sortedHistoryTracks[this.trackLoaderIndex]);
                this.meta.addPlaylistTrackMeta(
                  sortedHistoryTracks[this.trackLoaderIndex],
                  this.trackLoaderIndex + 1
                );
                this.trackLoaderIndex++;
                this.date = new Date().getTime();
              }
              if (
                this.trackLoaderIndex === sortedHistoryTracks.length ||
                !this.historyTracks[this.trackLoaderIndex]
              ) {
                this.$html.removeClass("hide-bottom-widgets");
              }
            }
            this.cd.detectChanges();
            clearTimeout(this._infiniteTimeout);
            if (data.length < 14) {
              this._infiniteTimeout = setTimeout(() => {
                if (this.actionSheet.sortBy === "history-override") {
                  this.endOfList = true;
                }
              }, 300);
            }
          }
          infiniteScroll.complete();
        });
      }, err => {
        console.error('history.ts 585', err);
      });
    }, 50);
  }

  paintWhite() {
    this._paintWhite = setTimeout(() => {
      this.$virtScroll = $("page-history.ion-page .virt-scroll");
      if (this.$virtScroll.length > 1) {
        this.paintWhite();
      } else {
        setTimeout(() => {
          const offsetTop = $('ion-navbar').outerHeight() + $('page-history .page-title').outerHeight() + $('page-history #inner-segment').outerHeight();
          this.$whitePanel = $("page-history.ion-page .white-panel");
          this.animation = requestAnimationFrame(() => {
            this.$virtScroll = $("page-history.ion-page .virt-scroll");
            if (this.$virtScroll.length > 1) {
              return this.paintWhite();
            }
            const bottomWidget = $("page-history.ion-page .bottom-widget");
            const outerHeight =
              bottomWidget.outerHeight() === undefined
                ? 0
                : bottomWidget.outerHeight() + 5;
            let playerHeight = 0;
            if ($("ion-split-pane").hasClass("player-open")) {
              playerHeight = $(".audio-progress-toggle").height();
            }
            let minHeight = window.innerHeight -
              offsetTop -
              outerHeight -
              playerHeight;
            if (minHeight < 250) {
              minHeight = 250;
            }
            this.$whitePanel.css(
              "min-height",
              minHeight +
              "px"
            );
            this.$whitePanel.removeClass('full-height');
          });
        }, 0);
      }
    }, 50);
  }

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.historyTracks.length; i++) {
      this.historyTracks[i].retrievedAt = retrievedAt;
      if (this.tracksProd[i]) {
        this.tracksProd[i].retrievedAt = retrievedAt;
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

  async segmentChanged(event) {
    if (this.$html && (event.value === "popular" || event.value === "latest")) {
      this.waitingOnHistory = true;
      this.$html.addClass("hide-bottom-widgets");
      this.tracksProd = [];
      window.playCountMod = {};
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearInterval(this.trackLoader);
      if (this.segmentReady) {
        this._segment = setTimeout(() => {
          this.segmentReady = true;
        }, 2000);
        this.segmentReady = false;
        this.cd.detectChanges();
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
          const sortedHistoryTracks = this.sortMusic.transform(
            this.historyTracks,
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedHistoryTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedHistoryTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.waitingOnHistory = false;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedHistoryTracks.length ||
              !this.historyTracks[this.trackLoaderIndex]
            ) {
              clearInterval(this.trackLoader);
              this.$html.removeClass("hide-bottom-widgets");
            }
          }, 21);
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
          const sortedHistoryTracks = this.sortMusic.transform(
            this.historyTracks,
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedHistoryTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedHistoryTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.waitingOnHistory = false;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedHistoryTracks.length ||
              !this.historyTracks[this.trackLoaderIndex]
            ) {
              clearInterval(this.trackLoader);
              this.$html.removeClass("hide-bottom-widgets");
            }
          }, 21);
          this.hasSorted = true;
        }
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
    setTimeout(() => {
      this.actionSheet.disableOpenSortBy = false;
    }, 100);
    this.actionSheet.openSortMenu(false, () => {
      if (this.hasSticky) {
        window.headerSegment.hide();
        $(".ion-page .scroll-content").scrollTop(this.offsetTop);
        setTimeout(() => {
          window.headerSegment.show();
        }, 333);
      }
      this.$html.removeClass("hide-songs");
      this.$html.addClass("hide-bottom-widgets");
      this.waitingOnHistory = true;
      this.tracksProd = [];
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.$html.removeClass("hide-songs");
      clearTimeout(window._sortAnimFirst);
      clearTimeout(window._segmentAnim);
      clearTimeout(window._sortAnim);
      this.cd.detectChanges();
      this.pageInitTime = new Date().getTime();
      this.messages.sortChanged();
      window.waitingOnData = true;
      const sortedHistoryTracks = this.sortMusic.transform(
        this.historyTracks,
        [this.actionSheet.sortBy, this.date]
      );
      clearInterval(this.trackLoader);
      this.trackLoader = setInterval(() => {
        if (sortedHistoryTracks[this.trackLoaderIndex]) {
          this.tracksProd.push(sortedHistoryTracks[this.trackLoaderIndex]);
          this.trackLoaderIndex++;
          this.waitingOnHistory = false;
          this.cd.detectChanges();
          this.date = new Date().getTime();
        }
        if (
          this.trackLoaderIndex === this.historyTracks.length ||
          !this.historyTracks[this.trackLoaderIndex]
        ) {
          clearInterval(this.trackLoader);
        }
      }, 21);
      this.hasSorted = true;
    });
  }

  ionViewCanLeave() {
    this.freezeIcon = this.sortByIcon;
    this.freezeText = this.getSortBy();
    this.freezeSortBy = true;
    this.tempSort = this.actionSheet.sortBy;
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
      if (this.sortByIcon !== "") {
        this.sortByIcon = "";
        this.cd.detectChanges();
      }
      window.sortByIcon = "";
      window.sortByText = ": Recent Plays";
      return ": Recent Plays";
    }
  }

  sortByDate(data) {
    const newArray = data.slice(0);
    newArray.sort(function (a, b) {
      return b.ts - a.ts;
    });
    return newArray;
  }

  getHistoryTitle() {
    return this.currentUsername + ' Play History';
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
      this.tracksProdPiped = this.virtualSongs._results.map(value => {
        return value.track;
      });
      this.audioPlayer.setPlaylist(this.tracksProdPiped);
      this.audioPlayer.playSong(track, false, false, index, true);
      // add plays to other songs of same
      const tracksToModify = [];
      for (var i = 0; i < this.tracksProd.length; i++) {
        if (this.tracksProd[i].id === track.id && i !== index) {
          tracksToModify.push(i);
        }
      }
      this.audioPlayer.addPlays(tracksToModify);
      const date = new Date();
      this.playlistDate = date;
      this.audioPlayer.playlistDate = date;
      this.hasSorted = false;
      this.audioPlayer.playlistMeta.service = "History";
      this.audioPlayer.playlistMeta.channel = this.usersName;
    }
  }

  ngDoCheck() {
    if (this.signedIn !== this.authProvider.signedIn) {
      this.signedIn = this.authProvider.signedIn;
      this.cd.detectChanges();
    }
    this.signedIn = this.authProvider.signedIn;
  }

  ionViewWillLeave() {
    window.removeEventListener("newFavoriteTrackFromSong", e =>
      this.makeFavoritesMatch(e)
    );
    clearInterval(this.trackLoader);
    clearInterval(this.loadStepInterval);
    cancelAnimationFrame(this.animation);
    clearTimeout(this._paintWhite);
    clearTimeout(this._disableRipple);
    if (this.$whitePanel) this.$whitePanel.css("min-height", "100vh");
    if (this.history$) this.history$.unsubscribe();
    if (this.watchUserCreated$) this.watchUserCreated$.unsubscribe();
    this.actionSheet.sortBy = this.originalSortBy;
    this.musicProvider.changeFilter(this.actionSheet.sortBy);
    this.searchProvider.changeFilter(this.actionSheet.sortBy);
    if (this.message$) this.message$.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    clearTimeout(this._infiniteTimeout);
    this.$scrollContent.unbind("scroll." + this.uniqueKey);
  }
}
