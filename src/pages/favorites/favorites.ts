import {
  ChangeDetectorRef,
  Component,
  ViewChild,
  ViewChildren
} from "@angular/core";
(window as any).global = window;
import { IonicPage, NavParams } from "ionic-angular";
import { AngularFirestore } from '@angular/fire/firestore';
import { DragulaService } from 'ng2-dragula';
import { MESSAGES } from "../../constants/content";
import { from } from "rxjs";
import { map, take } from 'rxjs/operators';

import { ToastProvider } from "../../providers/toast/toast";
import { LoginProvider } from "../../providers/login/login";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { MessagesProvider } from "../../providers/messages/messages";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { SearchProvider } from "../../providers/search/search";
import { SortMusicPipe } from "../../pipes/sort-music/sort-music";
import { DragndropPipe } from "../../pipes/dragndrop/dragndrop";
import { MetaProvider } from "../../providers/meta/meta";
import { CastProvider } from "../../providers/cast/cast";

declare let window;
declare let $;

@IonicPage({
  name: "favorites",
  segment: "favorites/:uid"
})
@Component({
  selector: "page-favorites",
  templateUrl: "favorites.html",
  providers: [SortMusicPipe, DragndropPipe]
})
export class FavoritesPage {
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChildren("song") virtualSongs;
  date;
  disableSongFadeInAnimation = false;
  private disablePlay: boolean = false;
  favoriteIds;
  favs = [];
  favoriteTracks = [];
  resizeFunction;
  usersName;
  message$;
  loadStep = 0;
  playlistDate;
  preloadTimeout;
  maxIndex: number = 14;
  minIndex: number = -1;
  endOfList: boolean = false;
  hasFavorites: boolean = false;
  shuffleOverride: boolean = false;
  sortByIcon;
  segment: string = "latest";
  segmentReady: boolean = true;
  _segment;
  _segmentRetry;
  $html;
  shuffle$;
  pageInitTime;
  shuffle;
  infiniteTimeout;
  isMobile: boolean = true;
  $stickyBar;
  $scrollContent;
  offsetTop;
  uniqueKey;
  hasSticky: boolean = false;
  sidebarWidth: number = 0;
  hasSorted: boolean = false;
  $virtScroll;
  $whitePanel;
  _whitePanel;
  animation;
  signedIn: boolean = false;
  _paintWhite;
  _disableRipple;
  loadStepInterval;
  tracksProd = [];
  trackLoader;
  trackLoaderIndex = 0;
  touchItemIndex = -1;
  contentScrollTimeout;
  tracksProdPiped;
  playlistId;
  isOtherUser: boolean = false;
  currentUsername = '';
  isValidFavoritePage;
  otherUserFavoritesRef;
  watchUserCreated$;
  playlistUID;
  originalSortBy;
  waitingOnFavorites: boolean = true;
  dragAndDropNotificationIsActive: boolean = true;
  dragAndDropTitle = MESSAGES.dragndrop.title;
  dragAndDropMessage = MESSAGES.dragndrop.message;
  dragAndDropIcon = MESSAGES.dragndrop.icon;
  lastDropTime;
  preDropTracksProd;
  disableSongFadeIn: boolean = false;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  scrollbarWidth = window.scrollbarWidth;
  needsToRegisterUsername: boolean = false;
  unregisteredUsername: boolean = false;
  dragulaName;
  sortIndexMap = {};
  userHasNoTracks: boolean = false;

  constructor(
    private favorites: FavoritesProvider,
    private db: AngularFirestore,
    public tracking: TrackingProvider,
    public actionSheet: ActionSheetProvider,
    public audioPlayer: AudioPlayerProvider,
    public messages: MessagesProvider,
    public musicProvider: FirebaseMusicProvider,
    public authProvider: LoginProvider,
    public navParams: NavParams,
    private searchProvider: SearchProvider,
    private cd: ChangeDetectorRef,
    private sortMusic: SortMusicPipe,
    private sortByIndex: DragndropPipe,
    private meta: MetaProvider,
    public cast: CastProvider,
    public toast: ToastProvider,
    private dragulaService: DragulaService
  ) {
    this.dragulaName = "DRAGULA" + new Date().getTime();
    this.dragulaService.setOptions(this.dragulaName, {
      moves: (el, source, handle) => {
        return this.actionSheet.sortBy === 'dragndrop' && $(handle).hasClass('dragula-hook');
      },
      direction: 'vertical'
    });
    this.dragulaService.drag.subscribe((value) => {
      this.onDrag();
    });
    this.dragulaService.drop.subscribe((value) => {
      this.cd.detectChanges();
      setTimeout(() => {
        this.onDrop();
      }, 500);
    });
    for (const tag of this.authProvider.userTag) {
      if (tag === this.navParams.get('uid')) {
        this.currentUsername = 'Your';
      }
    }
  }

  onDrag() {
    this.disableSongFadeIn = true;
    this.preDropTracksProd = this.tracksProd.map(data => {
      const preDropTrackProd = data;
      preDropTrackProd.docid = data.id;
      return preDropTrackProd;
    });
  }

  onDrop() {
    setTimeout(() => {
      this.disableSongFadeIn = false;
    }, 667);
    let tracksToModify = [];
    for (let i = 0; i < this.tracksProd.length; i++) {
      if (this.tracksProd[i].id !== this.preDropTracksProd[i].id) {
        tracksToModify.push({
          index: i,
          docid: this.tracksProd[i].id
        });
      }
    }
    const actions = [];
    const indexUpdates = [];
    for (const trackMeta of tracksToModify) {
      for (const track of this.preDropTracksProd) {
        if (track.docid === trackMeta.docid) {
          if (this.actionSheet.sortBy === 'dragndrop') {
            actions.push({ docid: track.docid, sortindex: this.preDropTracksProd[trackMeta.index].sortindex });
          }
          indexUpdates.push({ index: trackMeta.index, preDropIndex: this.preDropTracksProd[trackMeta.index].sortindex });

        }
      }
    }
    for (const action of actions) {
      this.favorites.updateFavoriteIndex(action.docid, action.sortindex);
      this.sortIndexMap[action.docid] = action.sortindex;
    }
    for (const update of indexUpdates) {
      this.tracksProd[update.index].sortindex = update.preDropIndex;
    }
    this.lastDropTime = new Date().getTime();
    this.cd.detectChanges();

  }

  applySortIndexMap(tracks) {
    let indexedTracks = [];
    for (const track of tracks) {
      track.sortindex = this.sortIndexMap[track.docid] || track.sortindex;
      indexedTracks.push(track);
    }
    return indexedTracks;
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

  openLogin() {
    this.messages.openEmailLogin();
  }

  navigateToUserFavorites() {
    if (this.authProvider.userData && this.authProvider.userData.displayName) {
      this.messages.changePage({
        page: "favorites",
        uid: this.authProvider.userData.displayName
      });
    } else {
      this.messages.changePage({
        page: "favorites",
        uid: this.authProvider.uid
      });
    }
  }

  windowResize() {
    this.offsetTop = $("#inner-segment").get(0).offsetTop;
    this.scrollFunc();
  }

  async ionViewDidEnter() {
    window.isOtherUser = true;
    this.watchUserCreated$ = this.messages.watchUserCreated().subscribe(() => {
      if (this.playlistUID === this.authProvider.uid) {
        this.currentUsername = 'Your ';
      }
    });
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
    this.isMobile = this.audioPlayer.isMobile;
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.favoriteTracks = this.audioPlayer.addShuffleProperty(
        this.favoriteTracks
      );
    });
    window.waitingOnData = true;
    this.runLoadStepInterval();
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
    this.tracking.trackPage("Favorites");
    await this.getUserDetails();
    this.message$ = this.messages.watchFavoritesUpdates().subscribe(async message => {
      if (message === true && !this.isOtherUser) {
        if (this.favorites.favorites.length > 0) {
          this.hasFavorites = true;
        }
        if (this.favorites.favorites.length === 0) {
          this.waitingOnFavorites = false;
        }
        let promises = [];
        await from(this.favorites.favorites).pipe(map(item => {
          return {
            ref: this.db.collection("music").doc(item.id),
            sortindex: item.favoriteIndex,
            favdoc: item.favdoc,
            favdocid: item.favdocid
          }
        })).subscribe(doc => {
          this.favs.push(doc.ref.snapshotChanges().pipe(map(x => {
            return {
              doc: x.payload,
              id: x.payload.id,
              sortindex: doc.sortindex,
              favdoc: doc.favdoc,
              favdocid: doc.favdocid,
              ...x.payload.data()
            }
          })))
        }, err => {
          console.error('favorites.ts 324', err);
        });
        this.favs.forEach((sub, index) => {
          let promise = new Promise(resolve => {
            const thisSub = sub.subscribe(data => {
              resolve(data);
              thisSub.unsubscribe();
            }, err => {
              console.error('favorites.ts 332', err);
            });
          });
          promises.push(promise);
        });
        if (promises.length === 0) this.userHasNoTracks = true;
        Promise.all(promises).then(data => {
          if (data.length < 14) {
            this.endOfList = true;
            setTimeout(() => {
              this.endOfList = true;
            }, 1000);
          }
          window.dataLength = data.length;
          if (window.waitingOnData && data.length !== 0) {
            this.messages.dataLoaded();
          }
          window.waitingOnData = false;
          this.favoriteTracks = data;
          const sortedFavoriteTracks = this.sortMusic.transform(
            this.favoriteTracks,
            [this.actionSheet.sortBy, this.date]
          );
          setTimeout(() => {
            this.waitingOnFavorites = false;
          }, 100);
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedFavoriteTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedFavoriteTracks.length ||
              !sortedFavoriteTracks[this.trackLoaderIndex] ||
              this.trackLoaderIndex === this.maxIndex
            ) {
              this.meta.refreshPlaylistMeta(this.tracksProd);
              clearInterval(this.trackLoader);
              this.$html.removeClass("hide-bottom-widgets");
            }
          }, 21);
          if (!this.audioPlayer.playlistDate) {
            const date = new Date();
            this.playlistDate = date;
            this.audioPlayer.playlistDate = date;
            this.updatePlaylist();
          }
          clearTimeout(this.preloadTimeout);
          this.preloadTimeout = setTimeout(() => {
            if (sortedFavoriteTracks[0]) {
              window.preloadTrack("https://audio.musicblobs.com/" + sortedFavoriteTracks[0].fileid + ".mp3", true);
            }
          }, 2400);
          this.message$.unsubscribe();
        });
      } else if (this.isOtherUser) {
        const otherUserFavorites: any = await this.favorites.otherUserFavorites(this.playlistId);
        if (otherUserFavorites.length > 0) {
          this.hasFavorites = true;
        }
        if (otherUserFavorites.length === 0) {
          this.waitingOnFavorites = false;
        }
        this.otherUserFavoritesRef = otherUserFavorites.map(item => {
          return this.db.collection("music").doc(item.id);
        });
        this.favs = this.otherUserFavoritesRef.map((doc, index) => {
          return doc.snapshotChanges().pipe(map((x: any) => {
            return {
              doc: x.payload,
              id: x.payload.id,
              ...x.payload.data()
            };
          }));
        });
        let promises = [];
        this.favs.forEach((sub, index) => {
          let promise = new Promise(resolve => {
            const thisSub = sub.subscribe(data => {
              resolve(data);
              thisSub.unsubscribe();
            }, err => {
              console.error('favorites.ts 413', err);
            });
          });
          promises.push(promise);
        });
        if (promises.length === 0) this.userHasNoTracks = true;
        Promise.all(promises).then(data => {
          if (data.length < 14) {
            this.endOfList = true;
            setTimeout(() => {
              this.endOfList = true;
            }, 1000);
          }
          window.dataLength = data.length;
          if (window.waitingOnData && data.length !== 0) {
            this.messages.dataLoaded();
          }
          window.waitingOnData = false;
          this.favoriteTracks = data;
          const sortedFavoriteTracks = this.sortMusic.transform(
            this.favoriteTracks,
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedFavoriteTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedFavoriteTracks.length ||
              !sortedFavoriteTracks[this.trackLoaderIndex] ||
              this.trackLoaderIndex === this.maxIndex
            ) {
              this.meta.refreshPlaylistMeta(this.tracksProd);
              clearInterval(this.trackLoader);
              this.$html.removeClass("hide-bottom-widgets");
            }
          }, 21);
          if (!this.audioPlayer.playlistDate) {
            const date = new Date();
            this.playlistDate = date;
            this.audioPlayer.playlistDate = date;
            this.updatePlaylist();
          }
          clearTimeout(this.preloadTimeout);
          this.preloadTimeout = setTimeout(() => {
            if (sortedFavoriteTracks[0]) {
              window.preloadTrack("https://audio.musicblobs.com/" + sortedFavoriteTracks[0].fileid + ".mp3", true);
            }
          }, 2400);
          this.message$.unsubscribe();
        });
      }
    });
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

  getUserDetails() {
    return new Promise(async resolve => {
      const historyChange = await new Promise(resolve => {
        function makeSureHistoryChanged(times) {
          if (window.location.pathname.substring(0, 11) !== '/favorites/') {
            setTimeout(() => {
              if (times > 100) {
                console.error('makeSureHistoryChanged() failed to detect changes in time.');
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
          message: 'A navigation error occurred. Try reloading the app. The error has been logged and will be investigated.',
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        this.messages.changePage({
          page: 'home'
        });
        return;
      }
      const currentUser = await this.authProvider.forceGetUser();
      this.isValidFavoritePage = true;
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
                "Your Favorites",
                "Your Favorites",
                "/favorites/" + data.displayName
              );
            }
            resolve();
          } else {
            resolve();
          }
        }).catch(e => {
          console.error('favorites.ts 538', e);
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
                  this.currentUsername + "'s Favorites",
                  this.currentUsername + "'s Favorites",
                  "/favorites/" + this.currentUsername
                );
              } else {
                this.currentUsername = 'Unnamed User\'s ';
                this.needsToRegisterUsername = true;
              }
            } else {
              this.isValidFavoritePage = false;
              this.currentUsername = '';
            }
            resolve();
          }).catch(e => {
            console.error('favorites.ts 565', e);
          });
      } else {
        this.db.collection("users", ref =>
          ref.where("displayName", "==", this.playlistId)).snapshotChanges().pipe(take(1)).subscribe(docs => {
            if (docs.length > 0) {
              if (docs.length > 1) {
                console.error('More than one user with the same displayName ' + this.playlistId);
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
              this.isValidFavoritePage = false;
              this.isOtherUser = true;
              window.isOtherUser = true;
            }
            resolve();
          }, err => {
            console.error('favorites.ts 595', err);
          });

      }
    });
  }

  runLoadStepInterval() {
    this.loadStep = 0;
    clearInterval(this.loadStepInterval);
    this.loadStepInterval = setInterval(() => {
      this.loadStep++;
    }, 8000);
  }


  onResize() {
    this.paintWhite();
  }

  paintWhite() {
    this._paintWhite = setTimeout(() => {
      this.$virtScroll = $("page-favorites.ion-page .virt-scroll");
      if (this.$virtScroll.length > 1) {
        this.paintWhite();
      } else {
        setTimeout(() => {
          const offsetTop = $('ion-navbar').outerHeight() + $('page-favorites .page-title').outerHeight() + $('page-favorites #inner-segment').outerHeight();
          this.$whitePanel = $("page-favorites.ion-page .white-panel");
          this.animation = requestAnimationFrame(() => {
            this.$virtScroll = $("page-favorites.ion-page .virt-scroll");
            if (this.$virtScroll.length > 1) {
              return this.paintWhite();
            }
            const bottomWidget = $("page-favorites.ion-page .bottom-widget");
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

  ionViewWillEnter() {
    this.actionSheet.disableOpenSortBy = true;
    setTimeout(() => {
      this.actionSheet.disableOpenSortBy = false;
    }, 100);
    this.originalSortBy = this.actionSheet.sortBy;
    this.actionSheet.sortBy = "dragndrop";
    this.segment = "sort";
    this.pageInitTime = new Date().getTime();
    this.paintWhite();
    this.$html = $("html");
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

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.favoriteTracks.length; i++) {
      this.favoriteTracks[i].retrievedAt = retrievedAt;
      if (this.tracksProd[i]) {
        this.tracksProd[i].retrievedAt = retrievedAt;
      }
    }
  }

  async segmentChanged(event) {
    this.maxIndex = 14;
    this.minIndex = -1;
    this.cd.detectChanges();
    if (this.$html && (event.value === "popular" || event.value === "latest")) {
      this.waitingOnFavorites = true;
      this.$html.addClass("hide-bottom-widgets");
      this.tracksProd = [];
      this.trackLoaderIndex = 0;
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearInterval(this.trackLoader);
      if (this.segmentReady) {
        this._segment = setTimeout(() => {
          this.segmentReady = true;
        }, 2000);
        this.segmentReady = false;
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
          const sortedFavoriteTracks = this.sortMusic.transform(
            this.applySortIndexMap(this.favoriteTracks),
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedFavoriteTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.waitingOnFavorites = false;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedFavoriteTracks.length ||
              !sortedFavoriteTracks[this.trackLoaderIndex]
            ) {
              clearInterval(this.trackLoader);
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
          const sortedFavoriteTracks = this.sortMusic.transform(
            this.applySortIndexMap(this.favoriteTracks),
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedFavoriteTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.waitingOnFavorites = false;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (this.trackLoaderIndex === sortedFavoriteTracks.length) {
              clearInterval(this.trackLoader);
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
      this.tracksProd = [];
      this.trackLoaderIndex = 0;
      this.waitingOnFavorites = true;
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearInterval(this.trackLoader);
      clearTimeout(window._sortAnimFirst);
      clearTimeout(window._segmentAnim);
      clearTimeout(window._sortAnim);
      this.pageInitTime = new Date().getTime();
      this.messages.sortChanged();
      $("html").addClass("sort-transition");
      window.waitingOnData = true;
      const sortedFavoriteTracks = this.sortByIndex.transform(this.sortMusic.transform(
        this.favoriteTracks,
        [this.actionSheet.sortBy, this.date]
      ), [this.actionSheet.sortBy, this.lastDropTime]);
      clearInterval(this.trackLoader);
      this.trackLoader = setInterval(() => {
        if (sortedFavoriteTracks[this.trackLoaderIndex]) {
          this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
          this.waitingOnFavorites = false;
          this.cd.detectChanges();
          this.trackLoaderIndex++;
          this.date = new Date().getTime();
        }
        if (
          this.trackLoaderIndex === sortedFavoriteTracks.length ||
          !sortedFavoriteTracks[this.trackLoaderIndex]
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
    this.dragulaService.destroy(this.dragulaName);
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
    this.minIndex = this.minIndex + 14;
    this.maxIndex = this.maxIndex + 14;
    setTimeout(() => {
      window.waitingOnData = true;
      const sortedFavoriteTracks = this.sortByIndex.transform(this.sortMusic.transform(
        this.favoriteTracks,
        [this.actionSheet.sortBy, this.date]
      ), [this.actionSheet.sortBy, this.lastDropTime]);
      let addedTrackCount = 0;
      for (var i = this.minIndex; i < this.maxIndex; i++) {
        if (sortedFavoriteTracks[this.trackLoaderIndex]) {
          this.tracksProd.push(sortedFavoriteTracks[this.trackLoaderIndex]);
          this.meta.addPlaylistTrackMeta(sortedFavoriteTracks[this.trackLoaderIndex], this.tracksProd.length + 1);
          this.trackLoaderIndex++;
          addedTrackCount++;
          this.date = new Date().getTime();
        }
        if (
          this.trackLoaderIndex === sortedFavoriteTracks.length ||
          !sortedFavoriteTracks[this.trackLoaderIndex]
        ) {
          this.$html.removeClass("hide-bottom-widgets");
        }
      }
      this.cd.detectChanges();
      window.dataLength = this.favoriteTracks.length;
      if (window.waitingOnData && addedTrackCount !== 0) {
        this.messages.dataLoaded();
      }
      window.waitingOnData = false;
      this.updatePlaylist();
      clearTimeout(this.infiniteTimeout);
      if (addedTrackCount < 14) {
        this.infiniteTimeout = setTimeout(() => {
          this.endOfList = true;
          this.cd.detectChanges();
        }, 300);
      }
      infiniteScroll.complete();
    }, 50);
  }

  getFavoritesTitle() {
    return this.currentUsername + ' Favorites';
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
      if (!this.audioPlayer.playerOpen) {
        this.$whitePanel.addClass("view-height-important");
        setTimeout(() => {
          this.$whitePanel.removeClass("view-height-important");
        }, 2400);
      }
      this.audioPlayer.playerOpen = true;
      this.tracksProdPiped = this.virtualSongs._results.map(value => {
        return value.track;
      });
      this.audioPlayer.setPlaylist(this.tracksProdPiped);
      const date = new Date();
      this.playlistDate = date;
      this.audioPlayer.playlistDate = date;
      this.hasSorted = false;
      this.audioPlayer.playlistMeta.service = "Favorites";
      this.audioPlayer.playlistMeta.channel = this.usersName;
      this.audioPlayer.playSong(track, false, false, index, true);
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
    this.actionSheet.sortBy = this.originalSortBy;
    this.musicProvider.changeFilter(this.actionSheet.sortBy);
    this.searchProvider.changeFilter(this.actionSheet.sortBy);
    clearInterval(this._whitePanel);
    clearInterval(this.trackLoader);
    clearInterval(this.loadStepInterval);
    cancelAnimationFrame(this.animation);
    clearTimeout(this._paintWhite);
    if (this.$whitePanel) this.$whitePanel.css("min-height", "100vh");
    if (this.message$) this.message$.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    if (this.watchUserCreated$) this.watchUserCreated$.unsubscribe();
    clearTimeout(this.infiniteTimeout);
    clearTimeout(window._sortAnimFirst);
    clearTimeout(window._segmentAnim);
    clearTimeout(window._sortAnim);
    clearTimeout(this._segmentRetry);
    clearTimeout(this._segment);
    clearTimeout(this._disableRipple);
    this.$scrollContent.unbind("scroll." + this.uniqueKey);
  }
}
