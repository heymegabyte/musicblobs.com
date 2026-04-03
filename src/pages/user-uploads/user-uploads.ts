import { ChangeDetectorRef, Component, ViewChild, ViewChildren } from '@angular/core';
import { IonicPage, NavParams } from 'ionic-angular';
import { AngularFirestore } from '@angular/fire/firestore';
import { take } from 'rxjs/operators';
import "rxjs/add/operator/map";
import { AngularFireAuth } from "@angular/fire/auth";

import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { CastProvider } from "../../providers/cast/cast";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { MetaProvider } from "../../providers/meta/meta";
import { SearchProvider } from "../../providers/search/search";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { UploadsProvider } from "../../providers/uploads/uploads";
import { SortMusicPipe } from "../../pipes/sort-music/sort-music";

declare let window;
declare let $;

@IonicPage({
  name: "user-uploads",
  segment: "uploads/:uid"
})
@Component({
  selector: 'page-user-uploads',
  templateUrl: 'user-uploads.html',
  providers: [SortMusicPipe]
})
export class UserUploadsPage {
  @ViewChild("virtualCanvas") virtualCanvas;
  @ViewChildren("song") virtualSongs;
  contentScrollTimeout;
  currentUsername: string = '';
  disablePlay: boolean = false;
  disableSongFadeInAnimation: boolean = false;
  endOfList: boolean = false;
  hasData: boolean = false;
  hasSorted: boolean = false;
  hasSticky: boolean = false;
  infiniteNewMusic;
  infiniteTimeout;
  isOtherUser: boolean = false;
  loadStep = 0;
  loadStepInterval;
  offsetTop;
  pageInitTime;
  playlistDate;
  playlistId;
  playlistUID;
  preloadTimeout;
  segment: string = "latest";
  segmentReady: boolean = true;
  shuffle;
  shuffle$;
  sidebarWidth: number = 0;
  sortByIcon;
  tracksProdPiped;
  trackLoader;
  trackLoaderIndex: number = 0;
  tracks: any = [];
  tracksProd = [];
  uniqueKey;
  _disableRipple;
  _segment;
  _segmentRetry;
  $html;
  $music;
  $scrollContent;
  $stickyBar;
  hasNoTracks: boolean = true;
  waitingOnUploads: boolean = true;
  watchUserCreated$;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  message$;
  hasUploads: boolean = false;
  uploadsRef;
  ups;
  maxIndex: number = 14;
  minIndex: number = -1;
  uploadTracks = [];
  date;
  otherUserUploadsRef;
  isMobile;
  _paintWhite;
  $virtScroll;
  $whitePanel;
  animation;
  signedIn: boolean = false;
  auth$;
  isUser;
  uid;
  needsToRegisterUsername: boolean = false;
  unregisteredUsername: boolean = false;
  scrollbarWidth = window.scrollbarWidth;

  constructor(
    private actionSheet: ActionSheetProvider,
    private afAuth: AngularFireAuth,
    public audioPlayer: AudioPlayerProvider,
    private authProvider: LoginProvider,
    public cast: CastProvider,
    private cd: ChangeDetectorRef,
    private db: AngularFirestore,
    private messages: MessagesProvider,
    private meta: MetaProvider,
    private musicProvider: FirebaseMusicProvider,
    public navParams: NavParams,
    private searchProvider: SearchProvider,
    public tracking: TrackingProvider,
    public toast: ToastProvider,
    private uploadProvider: UploadsProvider,
    private sortMusic: SortMusicPipe
  ) {
    for (const tag of this.authProvider.userTag) {
      if (tag === this.navParams.get('uid')) {
        this.currentUsername = 'Your ';
      }
    }
  }


  onResize() {
    this.paintWhite();
  }

  ionViewWillEnter() {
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
      console.error('user-uploads.ts 144', err);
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
    this.paintWhite();
    setTimeout(() => {
      this.paintWhite();
    }, 50);
    this.$html = $("html");
    window.removeWebSplash();
  }

  getUploadsTitle() {
    return this.currentUsername + ' Uploads';
  }

  getUserDetails() {
    return new Promise(async resolve => {
      const historyChange = await new Promise(resolve => {
        function makeSureHistoryChanged(times) {
          if (window.location.pathname.substring(0, 9) !== '/uploads/') {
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
                "Your Uploads",
                "Your Uploads",
                "/uploads/" + data.displayName
              );
            }
            resolve();
          } else {
            resolve();
          }
        }).catch(e => {
          console.error('user-uploads.ts 220');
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
                  this.currentUsername + "'s Uploads",
                  this.currentUsername + "'s Uploads",
                  "/uploads/" + this.currentUsername
                );
              } else {
                this.currentUsername = 'Unnamed User\'s ';
                this.needsToRegisterUsername = true;
              }
            } else {
              this.currentUsername = '';
            }
            resolve();
          }).catch(e => {
            console.error('user-uploads.ts 246', e);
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
              this.isOtherUser = true;
              window.isOtherUser = true;
            }
            resolve();
          }, err => {
            console.error('user-uploads.ts 275', err);
          });

      }
    });
  }

  paintWhite() {
    this._paintWhite = setTimeout(() => {
      this.$virtScroll = $("page-user-uploads.ion-page .virt-scroll");
      if (this.$virtScroll.length > 1) {
        this.paintWhite();
      } else {
        setTimeout(() => {
          const offsetTop = $('ion-navbar').outerHeight() + $('page-user-uploads .page-title').outerHeight() + $('page-user-uploads #inner-segment').outerHeight();
          this.$whitePanel = $("page-user-uploads.ion-page .white-panel");
          this.animation = requestAnimationFrame(() => {
            this.$virtScroll = $("page-user-uploads.ion-page .virt-scroll");
            if (this.$virtScroll.length > 1) {
              return this.paintWhite();
            }
            const bottomWidget = $("page-user-uploads.ion-page .bottom-widget");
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
    $(".ion-page .scroll-content").scroll(() => { });
    window.waitingOnData = true;
    this.waitingOnUploads = true;
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      this.tracks = this.audioPlayer.addShuffleProperty(this.tracks);
      this.tracksProd = this.tracks.slice(0);
    });
    this.tracking.trackPage("Uploads");
    this.runLoadStepInterval();
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
    await this.getUserDetails();
    this.getInitialMusic();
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

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.tracks.length; i++) {
      this.tracks[i].retrievedAt = retrievedAt;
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

  windowResize() {
    this.offsetTop = $("#inner-segment").get(0).offsetTop;
    this.scrollFunc();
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
      this.waitingOnUploads = true;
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

  async segmentChanged(event) {
    clearInterval(this.trackLoader);
    this.maxIndex = 14;
    this.minIndex = -1;
    this.waitingOnUploads = true;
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
          this.waitingOnUploads = true;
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
          this.waitingOnUploads = true;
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

  uploadMusic() {
    if (this.isUser) {
      this.messages.uploadTrack();
    } else {
      this.actionSheet.switchToLoginMenu();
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

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }

  getInitialMusic() {
    this.message$ = this.messages.watchUploadsUpdates().subscribe(async message => {
      if (message === true && !this.isOtherUser) {
        if (this.uploadProvider.uploads.length > 0) {
          this.hasUploads = true;
        }
        this.uploadsRef = this.uploadProvider.uploads.map((item: any) => {
          return {
            ref: this.db.collection("music").doc(item.id),
            uploaddoc: item.uploaddoc,
            uploaddocid: item.uploaddocid
          }
        });
        this.ups = this.uploadsRef.map((doc: any, index) => {
          return doc.ref.snapshotChanges().map((x: any) => {
            return {
              doc: x.payload,
              id: x.payload.id,
              uploaddoc: doc.uploaddoc,
              uploaddocid: doc.uploaddocid,
              ...x.payload.data()
            }
          })
        });
        let promises = [];
        this.ups.forEach((sub, index) => {
          let promise = new Promise(resolve => {
            const thisSub = sub.subscribe(data => {
              resolve(data);
              thisSub.unsubscribe();
            }, err => {
              console.error('user-uploads.ts 601', err);
            });
          });
          promises.push(promise);
        });
        if (promises.length > 0) this.hasNoTracks = false;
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
          this.uploadTracks = data;
          const sortedUploadTracks = this.sortMusic.transform(
            this.uploadTracks,
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            setTimeout(() => {
              this.waitingOnUploads = false;
            }, 800);
            if (sortedUploadTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedUploadTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedUploadTracks.length ||
              !sortedUploadTracks[this.trackLoaderIndex] ||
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
            if (sortedUploadTracks[0]) {
              window.preloadTrack("https://audio.musicblobs.com/" + sortedUploadTracks[0].fileid + ".mp3", true);
            }
          }, 2400);
          this.message$.unsubscribe();
        });
      } else if (this.isOtherUser) {
        const otherUserUploads: any = await this.uploadProvider.otherUserUploads(this.playlistId);
        if (otherUserUploads.length === 0) {
          window.waitingOnData = false;
        }
        if (otherUserUploads.length > 0) {
          this.hasUploads = true;
        }
        this.otherUserUploadsRef = otherUserUploads.map(item => {
          return this.db.collection("music").doc(item.id);
        });
        this.ups = this.otherUserUploadsRef.map((doc, index) => {
          return doc.snapshotChanges().map(x => {
            return {
              doc: x.payload,
              id: x.payload.id,
              ...x.payload.data()
            };
          });
        });
        let promises = [];
        this.ups.forEach((sub, index) => {
          let promise = new Promise(resolve => {
            const thisSub = sub.subscribe(data => {
              resolve(data);
              thisSub.unsubscribe();
            }, err => {
              console.error('user-uploads.ts 686', err);
            });
          });
          promises.push(promise);
        });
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
          setTimeout(() => {
            this.waitingOnUploads = false;
          }, 800);
          this.uploadTracks = data;
          const sortedUploadTracks = this.sortMusic.transform(
            this.uploadTracks,
            [this.actionSheet.sortBy, this.date]
          );
          clearInterval(this.trackLoader);
          this.trackLoader = setInterval(() => {
            if (sortedUploadTracks[this.trackLoaderIndex]) {
              this.tracksProd.push(sortedUploadTracks[this.trackLoaderIndex]);
              this.trackLoaderIndex++;
              this.cd.detectChanges();
              this.date = new Date().getTime();
            }
            if (
              this.trackLoaderIndex === sortedUploadTracks.length ||
              !sortedUploadTracks[this.trackLoaderIndex] ||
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
            if (sortedUploadTracks[0]) {
              window.preloadTrack("https://audio.musicblobs.com/" + sortedUploadTracks[0].fileid + ".mp3", true);
            }
          }, 2400);
          this.message$.unsubscribe();
        });
      }
    });
  }

  doInfinite(infiniteScroll) {
    this.minIndex = this.minIndex + 14;
    this.maxIndex = this.maxIndex + 14;
    setTimeout(() => {
      window.waitingOnData = true;
      this.waitingOnUploads = true;
      const sortedUploadTracks = this.sortMusic.transform(
        this.uploadTracks,
        [this.actionSheet.sortBy, this.date]
      );
      let addedTrackCount = 0;
      for (var i = this.minIndex; i < this.maxIndex; i++) {
        if (sortedUploadTracks[this.trackLoaderIndex]) {
          this.tracksProd.push(sortedUploadTracks[this.trackLoaderIndex]);
          this.meta.addPlaylistTrackMeta(sortedUploadTracks[this.trackLoaderIndex], this.tracksProd.length + 1);
          this.trackLoaderIndex++;
          addedTrackCount++;
          this.date = new Date().getTime();
        }
        if (
          this.trackLoaderIndex === sortedUploadTracks.length ||
          !sortedUploadTracks[this.trackLoaderIndex]
        ) {
          this.$html.removeClass("hide-bottom-widgets");
        }
      }
      this.cd.detectChanges();
      window.dataLength = this.uploadTracks.length;
      if (window.waitingOnData && addedTrackCount !== 0) {
        this.messages.dataLoaded();
      }
      window.waitingOnData = false;
      setTimeout(() => {
        this.waitingOnUploads = false;
      }, 100);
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
      this.audioPlayer.playlistMeta.service = "User Uploads";
      this.audioPlayer.playlistMeta.channel = "User Uploads";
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
    if (this.$music) this.$music.unsubscribe();
    if (this.message$) this.message$.unsubscribe();
    if (this.shuffle$) this.shuffle$.unsubscribe();
    if (this.auth$) this.auth$.unsubscribe();
    if (this.watchUserCreated$) this.watchUserCreated$.unsubscribe();
    clearTimeout(this.infiniteTimeout);
    clearTimeout(window._sortAnimFirst);
    clearTimeout(window._segmentAnim);
    clearTimeout(window._sortAnim);
    clearTimeout(this._segmentRetry);
    clearTimeout(this._segment);
    clearTimeout(this._disableRipple);
    clearTimeout(this._paintWhite);
    clearInterval(this.trackLoader);
    clearInterval(this.loadStepInterval);
    cancelAnimationFrame(this.animation);
    if (this.$whitePanel) this.$whitePanel.css("min-height", "100vh");
    if (this.infiniteNewMusic) this.infiniteNewMusic.unsubscribe();
    this.$scrollContent.unbind("scroll." + this.uniqueKey);
  }
}
