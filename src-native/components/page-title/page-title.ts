import { Component, Input, OnDestroy } from "@angular/core";
import { AngularFirestore } from '@angular/fire/firestore';
import { AngularFireAuth } from "@angular/fire/auth";

import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { MessagesProvider } from "../../providers/messages/messages";

declare let window;

@Component({
  selector: "page-title",
  templateUrl: "page-title.html"
})
export class PageTitleComponent implements OnDestroy {
  @Input("title") title: any;
  @Input("icon") icon: any;
  @Input("ionIcon") ionIcon: any;
  @Input("playlistUID") playlistUID;
  @Input("isUserUploads") isUserUploads;
  @Input("isChart") isChart;
  @Input("slug") slug;
  @Input("unregisteredUser") unregisteredUsername;
  @Input("needsToRegister") needsToRegisterUsername;
  isFavorites: boolean = false;
  isHistory: boolean = false;
  isDashboard: boolean = false;
  isUploads: boolean = false;
  isUser: boolean = false;
  uid;
  userData;
  auth$;
  avatar = window.cachedAvatar;
  isCustomAvatar = window.cachedIsCustomAvatar;
  retries;
  lastUID;
  titleMobile;

  constructor(public db: AngularFirestore, public asyncValidator: AsyncValidatorProvider, private afAuth: AngularFireAuth, private actionSheet: ActionSheetProvider, public messages: MessagesProvider) {
    if (!this.avatar && this.playlistUID) {
      this.avatar = localStorage.getItem('avatar_src_' + this.playlistUID);
    }
    if (!this.isCustomAvatar && this.playlistUID) {
      this.isCustomAvatar = localStorage.getItem('avatar_is_custom_' + this.playlistUID);
    }
    this.checkForEnableAvatar();
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      if (user.isAnonymous) {
        this.isUser = false;
      } else {
        this.isUser = true;
      }
      /*if (this.authProvider.userTag.length > 0) {
        for (const tag of this.authProvider.userTag) {
          if (tag === this.navParams.get('uid')) {
            this.avatar = this.authProvider.avatar;
          }
        }
      }*/
      this.uid = user.uid;
      if (this.playlistUID) {
        this.setAvatar();
      }
    }, err => {
      console.error('page-title.ts 67', err);
    });
  }

  setAvatar() {
    return new Promise(resolve => {
      this.db.collection("users").doc(this.playlistUID).ref.get().then((doc) => {
        if (doc.exists) {
          this.isCustomAvatar = doc.data().isCustomAvatar;
          window.cachedIsCustomAvatar = this.isCustomAvatar;
          this.avatar = doc.data().avatar;
          window.cachedAvatar = this.avatar;
          localStorage.setItem('avatar_src_' + this.playlistUID, this.avatar);
          localStorage.setItem('avatar_is_custom_' + this.playlistUID, this.isCustomAvatar);
          resolve();
        } else {
          setTimeout(() => {
            if (this.retries < 5) {
              this.retries++;
              this.setAvatar();
            }
          }, 800);
        }
      }).catch(e => {
        console.error('page-title.ts 89', e);
      });
    });
  }

  checkForEnableAvatar() {
    this.isFavorites = window.location.pathname.substring(0, '/favorites/'.length) === '/favorites/';
    this.isHistory = window.location.pathname.substring(0, '/history/'.length) === '/history/';
    this.isDashboard = window.location.pathname.substring(0, '/home/'.length) === '/home/';
    this.isUploads = window.location.pathname.substring(0, '/uploads/'.length) === '/uploads/';
  }

  openRSS() {
    // CordovaOnly
    if (!!window.cordova) {
      window.openSystem(this.getRSSUrl(), "_system");
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      window.open(
        this.getRSSUrl(),
        "_blank"
      );
    }
    // BrowserOnly
  }

  getAvatar() {
    if (this.avatar && this.avatar !== null) {
      return this.avatar;
    } else {
      return false;
    }
  }

  getRSSUrl() {
    if (this.ionIcon === 'heart') {
      return "https://feed.musicblobs.com/rss/favorites" + window.location.pathname.substring(window.location.pathname.lastIndexOf('/')) + ".xml";
    } else if (this.ionIcon === 'time') {
      return "https://feed.musicblobs.com/rss/history" + window.location.pathname.substring(window.location.pathname.lastIndexOf('/')) + ".xml";
    } else if (this.isUserUploads) {
      return "https://feed.musicblobs.com/rss/uploads" + window.location.pathname.substring(window.location.pathname.lastIndexOf('/')) + ".xml";
    } else if (this.ionIcon === 'cloud-upload') {
      return "https://feed.musicblobs.com/rss/uploads.xml";
    } else if (this.ionIcon === 'home') {
      return "https://feed.musicblobs.com/rss/home" + window.location.pathname.substring(window.location.pathname.lastIndexOf('/')) + ".xml"
    } else {
      return "https://feed.musicblobs.com/rss" + window.location.pathname.substring(window.location.pathname.lastIndexOf('/')) + ".xml";
    }
  }

  openLogin() {
    this.messages.openEmailLogin();
  }

  async ngOnChanges() {
    if (this.playlistUID && this.playlistUID !== this.lastUID) {
      this.setAvatar();
    }
    this.lastUID = this.playlistUID;
  }

  uploadNewLink() {
    if (this.isUser) {
      this.messages.openSubmitLink(this.slug);
    } else {
      this.actionSheet.switchToLoginMenu();
    }
  }

  uploadNewSong() {
    if (this.isUser) {
      this.messages.uploadTrack();
    } else {
      this.actionSheet.switchToLoginMenu();
    }
  }

  ngDoCheck() {
    this.checkForEnableAvatar();
    if (window.innerWidth < 480) {
      if (this.title) {
        this.titleMobile = this.title.replace('SoundCloud - ', '').replace('HypeM - ', '');
      } else {
        this.titleMobile = null;
      }
    } else {
      this.titleMobile = null;
    }
  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }
}
