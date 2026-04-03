import {
  Component,
  ChangeDetectorRef,
  ViewChildren
} from "@angular/core";
import { IonicPage, NavParams } from "ionic-angular";
import { AngularFirestore } from '@angular/fire/firestore';
import { take } from 'rxjs/operators';
import { CHANNELS } from "../../constants/channels";

import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { LoginProvider } from "../../providers/login/login";
import { TrackingProvider } from "../../providers/tracking/tracking";
import { FirebaseMusicProvider } from "../../providers/firebase-music/firebase-music";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { SearchProvider } from "../../providers/search/search";
import { PushProvider } from "../../providers/push/push";

declare let window;
declare let $;

@IonicPage({
  name: "customhome",
  segment: "home/:uid"
})
@Component({
  selector: 'page-custom-home',
  templateUrl: 'custom-home.html',
})
export class CustomHomePage {
  @ViewChildren("song") virtualSongs;
  isLoading: boolean = true;
  loadStep;
  loadStepInterval;
  userData;
  hasSorted: boolean = false;
  userData$;
  sortByIcon;
  auth$;
  user;
  userUrl;
  pageInitTime;
  playlistId;
  playlistUID;
  segment;
  currentUsername = '';
  isValidPage: boolean = true;
  isOtherUser: boolean = false;
  hasNoPreferences: boolean = true;
  shuffle: boolean = false;
  disableSongFadeInAnimation;
  uniqueKey;
  loadMore = {};
  $stickyBar;
  $scrollContent;
  offsetTop;
  sidebarWidth;
  contentScrollTimeout;
  $html;
  isMobile;
  shuffle$;
  animation;
  $whitePanel;
  hasSticky: boolean = false;
  $virtScroll;
  _paintWhite;
  shuffleTracks = [];
  makeFullHeight: boolean = true;
  tracksProd = [];
  signedIn: boolean = false;
  waitingOnPreferences: boolean = false;
  userPreferences = [];
  music$ = [];
  musicPromises = [];
  music = {};
  playlistDate;
  private disablePlay: boolean = false;
  numberOfFavorites;
  ignoreFirstSegmentChange: boolean = true;
  musicReady: boolean = false;
  tracksProdPiped = [];
  _disableRipple;
  freezeSortBy: boolean = false;
  freezeIcon;
  freezeText;
  needsToRegisterUsername: boolean = false;
  unregisteredUsername: boolean = false;
  scrollbarWidth = window.scrollbarWidth;
  preferences: any = {
    'popular': false,
    'all-music': false,
    'alternative-rock': false,
    'ambient': false,
    'classical': false,
    'country': false,
    'dance-edm': false,
    'dancehall': false,
    'deep-house': false,
    'disco': false,
    'drum-bass': false,
    'dubstep': false,
    'electronic': false,
    'folk-singer-songwriter': false,
    'hip-hop-rap': false,
    'house': false,
    'indie': false,
    'jazz-blues': false,
    'latin': false,
    'metal': false,
    'piano': false,
    'pop': false,
    'rb-soul': false,
    'reggae': false,
    'reggaeton': false,
    'rock': false,
    'soundtrack': false,
    'techno': false,
    'trance': false,
    'trap': false,
    'triphop': false,
    'world': false
  }

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider,
    public cast: CastProvider,
    public db: AngularFirestore,
    //private afAuth: AngularFireAuth,
    private cd: ChangeDetectorRef,
    public actionSheet: ActionSheetProvider,
    public toast: ToastProvider,
    private authProvider: LoginProvider,
    public navParams: NavParams,
    public tracking: TrackingProvider,
    public musicProvider: FirebaseMusicProvider,
    public favorites: FavoritesProvider,
    public searchProvider: SearchProvider,
    private push: PushProvider
  ) {
    for (const tag of this.authProvider.userTag) {
      if (tag === this.navParams.get('uid')) {
        this.currentUsername = 'Your';
      }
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

  toggleFavorite(child) {
    child.toggleFavorite();
  }

  shuffleAndPlay() {
    this.playTrack(false, false, false, true);
    this.toast.create({
      message: "The viewable songs have been shuffled and the playlist is currently active. Enjoy!",
      duration: 11000,
      position: "top",
      showCloseButton: true
    });
  }

  submitNewPreferences() {
    const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    this.messages.changePage({
      page: "customhome_notransition",
      uid: uid
    });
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
      this.runLoadStepInterval();
      this.cd.detectChanges();
      clearTimeout(window._sortAnimFirst);
      clearTimeout(window._segmentAnim);
      clearTimeout(window._sortAnim);
      this.messages.sortChanged();
      this.pageInitTime = new Date().getTime();
      window.waitingOnData = true;
      this.hasSorted = true;
      const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
      this.messages.changePage({
        page: "customhome_notransition",
        uid: uid
      });
    });
  }

  uploadSong() {
    this.messages.uploadTrack();
  }

  segmentChanged(event) {
    if (this.ignoreFirstSegmentChange) {
      this.ignoreFirstSegmentChange = false;
      return;
    }
    const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    if (event.value === "popular" || event.value === "latest") {
      if (event.value == 'popular') {
        this.actionSheet.sortBy = "highestscore";
      } else {
        this.actionSheet.sortBy = 'oldest';
      }
      this.musicProvider.changeFilter(this.actionSheet.sortBy);
      this.searchProvider.changeFilter(this.actionSheet.sortBy);
      this.messages.changePage({
        page: "customhome_notransition",
        uid: uid
      });
    }
  }

  changeToChart(channel) {
    this.messages.changePage({
      page: "chart",
      service: channel.service.toLowerCase(),
      slug: channel.slug
    });
  }

  openCustomize() {
    this.waitingOnPreferences = !this.waitingOnPreferences;
  }

  onResize() {
    this.paintWhite();
  }

  ionViewDidEnter() {
    this.push.subscribeToTopic('dashboard-user');
    this.runLoadStepInterval();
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
  }
  async ionViewWillEnter() {
    if (this.actionSheet.sortBy === "oldest") {
      this.segment = "latest";
    } else if (this.actionSheet.sortBy === "highestscore") {
      this.segment = "popular";
    } else {
      this.segment = "sort";
    }
    this.ignoreFirstSegmentChange = false;
    this.pageInitTime = new Date().getTime();
    this.$html = $("html");
    this.paintWhite();
    window.removeWebSplash();
    this.isMobile = this.audioPlayer.isMobile;
    this.shuffle$ = this.messages.watchShuffle().subscribe(() => {
      this.shuffle = this.audioPlayer.shuffle;
      this.setRetrievedAt();
      for (const preference of this.userPreferences) {
        this.music[preference.slug] = this.audioPlayer.addShuffleProperty(this.music[preference.slug]);
      }
    });
    window.waitingOnData = true;
    this.runLoadStepInterval();
    setTimeout(() => {
      this.disableSongFadeInAnimation = true;
    }, 2400);
    this.tracking.trackPage("Dashboard");
    window.isOtherUser = true;
    await this.getUserDetails();
    this.userUrl = window.location.pathname.substring(0 + '/home/'.length);
    if (this.userData$) this.userData$.unsubscribe();
    this.userData$ = this.db.collection("users").doc(this.playlistUID).valueChanges().pipe(take(1)).subscribe((data: any) => {
      if (data) {
        this.userData = data;
        if (data.preferences) {
          for (const key of Object.keys(this.preferences)) {
            this.preferences[key] = data.preferences[key];
            if (data.preferences[key]) {
              for (const channel of CHANNELS.LIST) {
                if (channel.slug === key) {
                  this.userPreferences.push(channel);
                  this.musicPromises.push(this.getMusic(channel));
                  break;
                }
              }
              this.hasNoPreferences = false;
              this.paintWhite();
            }
          }
          this.music = {};
          if (this.musicPromises.length > 0) {
            Promise.all(this.musicPromises).then(() => {
              this.musicReady = true;
            }).catch(e => {
              console.error('Error with Promise.all on music subs for dashboard', e);
            });
          } else {
            this.musicReady = true;
          }
          if (this.hasNoPreferences) {
            if (!this.waitingOnPreferences) {
              this.waitingOnPreferences = true;
            }
          }
        }
      } else {
        this.musicReady = true;
      }
    }, err => {
      console.error('custom-home.ts 348', err);
    });
  }

  getMusic(channel) {
    return new Promise(resolve => {
      const musicSub = this.musicProvider
        .getMusic(channel.service, channel.chart, false)
        .subscribe((data: any) => {
          musicSub.unsubscribe();
          this.music[channel.slug] = data.map(data => {
            return {
              slug: channel.slug,
              sectionservice: channel.service,
              sectionchart: channel.chart,
              ...data
            }
          });
          resolve();
        }, err => {
          console.error('custom-home.ts 368', err);
        });
    });
  }

  setRetrievedAt() {
    const retrievedAt = new Date().getTime();
    for (var i = 0; i < this.userPreferences.length; i++) {
      if (this.music[this.userPreferences[i].slug]) {
        let finalIndex;
        if (this.loadMore[this.userPreferences[i].slug]) {
          finalIndex = this.music[this.userPreferences[i].slug].length;
        } else {
          finalIndex = this.music[this.userPreferences[i].slug].length < 6 ? this.music[this.userPreferences[i].slug].length : 6;
        }
        for (var j = 0; j < finalIndex; j++) {
          this.music[this.userPreferences[i].slug][j].retrievedAt = retrievedAt;
        }
      }
    }
  }

  paintWhite() {
    this._paintWhite = setTimeout(() => {
      this.$virtScroll = $("page-custom-home.ion-page .virt-scroll");
      if (this.$virtScroll.length > 1 || this.$virtScroll.length === 0) {
        this.paintWhite();
      } else {
        setTimeout(() => {
          const offsetTop = this.$virtScroll.get(0).offsetTop;
          this.$whitePanel = $("page-custom-home.ion-page .white-panel");
          this.animation = requestAnimationFrame(() => {
            this.$virtScroll = $("page-custom-home.ion-page .virt-scroll");
            if (this.$virtScroll.length > 1) {
              return this.paintWhite();
            }
            const bottomWidget = $("page-custom-home.ion-page .bottom-widget");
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
              playerHeight -
              outerHeight -
              56;
            if (minHeight < 250) {
              minHeight = 250;
            }
            this.makeFullHeight = false;
            this.$whitePanel.css(
              "min-height",
              minHeight +
              "px"
            );
          });
        }, 0);
      }
    }, 50);
  }

  async playTrack(track, index, preference: any = false, shuffle: any = false) {
    if (preference) {
      this.loadMore[preference.slug] = true;
    }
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
      if (shuffle) {
        const shuffledTracksProdPiped = this.shuffleArray(this.tracksProdPiped);
        this.audioPlayer.setPlaylist(shuffledTracksProdPiped);
        this.hasSorted = false;
        this.audioPlayer.playSong(shuffledTracksProdPiped[0], false, false, 0, true);
        this.audioPlayer.playlistMeta.service = 'Custom Shuffle';
        this.audioPlayer.playlistMeta.channel = 'Custom Shuffle';
      } else {
        const filteredTracksProdPiped = this.tracksProdPiped.filter(track => {
          return track.service === preference.service && track.chart === preference.chart;
        });
        this.audioPlayer.setPlaylist(filteredTracksProdPiped);
        this.hasSorted = false;
        this.audioPlayer.playSong(track, false, false, index, true);
        this.audioPlayer.playlistMeta.service = preference.service;
        this.audioPlayer.playlistMeta.channel = preference.chart;
      }
    }
  }

  shuffleArray(array) {
    var currentIndex = array.length, temporaryValue, randomIndex;

    // While there remain elements to shuffle...
    while (0 !== currentIndex) {

      // Pick a remaining element...
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex -= 1;

      // And swap it with the current element.
      temporaryValue = array[currentIndex];
      array[currentIndex] = array[randomIndex];
      array[randomIndex] = temporaryValue;
    }

    return array;
  }

  submitDisabled() {
    for (const preference of this.preferences) {
      if (preference) return true;
    }
    return false;
  }

  async preferenceChange(preference?) {
    console.log(preference);
    const currentUser = await this.authProvider.forceGetUser();
    this.db.collection("users").doc(currentUser.uid).update({
      preferences: this.preferences
    }).then(() => {
      if (preference) {
        if (this.preferences[preference]) {
          this.push.subscribeToTopic(preference);
        } else {
          this.push.unsubscribeFromTopic(preference);
        }
      }
    }).catch(e => {
      console.error('custom-home.ts 509', e);
    });
  }

  getUserDetails() {
    return new Promise(async resolve => {
      const historyChange = await new Promise(resolve => {
        function makeSureHistoryChanged(times) {
          if (window.location.pathname.substring(0, 6) !== '/home/') {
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
        return;
      }
      const currentUser = await this.authProvider.forceGetUser();
      this.isValidPage = true;
      this.needsToRegisterUsername = false;
      this.unregisteredUsername = false;
      if (currentUser.uid === this.playlistId) {
        window.isOtherUser = false;
        this.isOtherUser = false;
        this.playlistUID = currentUser.uid;
        this.currentUsername = 'Your ';
        await this.db.collection("users").doc(currentUser.uid).ref.get().then((doc) => {
          if (doc.exists) {
            const data = doc.data();
            if (data.displayName) {
              window.history.replaceState(
                "Your Dashboard",
                "Your Dashboard",
                "/home/" + data.displayName
              );
            }
            resolve();
          } else {
            resolve();
          }
        }).catch(e => {
          console.error('custom-home.ts 569', e);
        });
      } else if (this.playlistId.length === 'jnI7LxslyqatALGfJyRjlcDJxJk1'.length) {
        window.isOtherUser = true;
        this.playlistUID = this.playlistId;
        this.isOtherUser = true;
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
              this.isValidPage = false;
              this.currentUsername = '';
            }
            resolve();
          }).catch(e => {
            console.error('custom-home.ts 596', e);
          });
      } else {
        this.db.collection("users", ref =>
          ref.where("displayName", "==", this.playlistId)).snapshotChanges().pipe(take(1)).subscribe(docs => {
            if (docs.length > 0) {
              if (docs.length > 1) {
                console.error('More than one user with the same displayName on home page ' + this.playlistId);
              }
              const doc: any = docs[0].payload.doc;
              this.playlistId = doc.id;
              this.playlistUID = this.playlistId;
              if (currentUser.uid === doc.id) {
                window.isOtherUser = false;
                this.currentUsername = 'Your ';
                this.isOtherUser = false;
              } else {
                window.isOtherUser = true;
                this.isOtherUser = true;
                this.currentUsername = doc.data().displayName + "'s ";
              }
            } else {
              this.unregisteredUsername = true;
              this.currentUsername = 'Unregistered User\'s';
              this.isValidPage = false;
              this.isOtherUser = true;
              window.isOtherUser = true;
            }
            resolve();
          }, err => {
            console.error('custom-home.ts 626', err);
          });

      }
    });
  }

  openLogin() {
    this.messages.openEmailLogin();
  }

  navigateToUserDashboard() {
    if (this.authProvider.userData && this.authProvider.userData.displayName) {
      this.messages.changePage({
        page: "customhome",
        uid: this.authProvider.userData.displayName
      });
    } else {
      this.messages.changePage({
        page: "customhome",
        uid: this.authProvider.uid
      });
    }
  }

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }

  openHistory() {
    const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    this.messages.changePage({
      page: "history",
      uid: uid
    });
  }

  openFavorites() {
    const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    this.messages.changePage({
      page: "favorites",
      uid: uid
    });
  }

  openManageUploads() {
    const uid = window.location.pathname.substring(window.location.pathname.lastIndexOf('/') + 1);
    this.messages.changePage({
      page: "user-uploads",
      uid: uid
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

  getTitle() {
    return this.currentUsername + ' Dashboard';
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

  ionViewWillLeave() {
    if (this.auth$) this.auth$.unsubscribe();
    if (this.userData$) this.userData$.unsubscribe();
    clearInterval(this.loadStepInterval);
  }

  ngDoCheck() {
    if (this.signedIn !== this.authProvider.signedIn) {
      this.signedIn = this.authProvider.signedIn;
      this.cd.detectChanges();
    }
    this.signedIn = this.authProvider.signedIn;
    this.numberOfFavorites = this.favorites.favorites.length;
  }

}
