import { Component, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import { AlertController } from "ionic-angular";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { IonicPage } from 'ionic-angular';
import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';
import firebase from "firebase/app";
import "firebase/firestore";
import "firebase/storage";
import "firebase/auth";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";
import { defineThemeToolsSettingsSections } from "@theme-tools/shared-utils";

import { ToastProvider } from "../../providers/toast/toast";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";
import { FavoritesProvider } from "../../providers/favorites/favorites";
import { LoginProvider } from "../../providers/login/login";
import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { VizLoaderProvider } from "../../providers/viz-loader/viz-loader";
import { PushProvider } from "../../providers/push/push";

import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { ValidateEmailNotTaken } from "../../validators/async-email";
import { ValidateUsernameNotTaken } from "../../validators/async-username";
import { ValidationMessages, ErrorTitles, ErrorMessagesMini } from "../../constants/validation";

declare let window;
declare let $;

@IonicPage({
  name: "settings",
  segment: "settings"
})
@Component({
  selector: 'page-settings',
  templateUrl: 'settings.html'
})
export class SettingsPage {
  @ViewChild("fileInput") fileInput;
  segment = 'general';
  readonly settingsSections = defineThemeToolsSettingsSections([
    { id: 'general', label: 'General' },
    { id: 'customize', label: 'Customize' },
    { id: 'security', label: 'Security' },
  ] as const);
  songsFinished;
  numberOfFavorites = 0;
  user: any = {};
  auth$;
  userData$;
  userData: any = {};
  currentProviders: any = {};
  updateForm;
  passwordResetForm;
  miniMessages = [];
  miniMessagesForLinks = [];
  miniMessagesForPassword = [];
  historyActions$;
  historyActions = [];
  croppieReady: boolean = window.croppieReady;
  httpOptions;
  avatarSearchForm;
  avatars: any = [];
  storage;
  avatarsLoading: boolean = false;
  $scrollContent;
  offsetTop;
  $html;
  $stickyBar;
  hasSticky;
  sidebarWidth;
  spotifyAuthURL;
  avatarMiniMessages = [];
  lastFMConnected: boolean = false;
  spotifyEnabled: boolean = false;
  emailPreference: boolean = false;
  defaultAvatars = [
    { url: '/assets/avatars/funny-1.png' },
    { url: '/assets/avatars/funny-2.png' },
    { url: '/assets/avatars/funny-3.png' },
    { url: '/assets/avatars/funny-4.png' },
    { url: '/assets/avatars/funny-5.png' },
    { url: '/assets/avatars/funny-6.png' },
    { url: '/assets/avatars/funny-7.png' },
    { url: '/assets/avatars/funny-8.png' },
    { url: '/assets/avatars/funny-9.png' },
    { url: '/assets/avatars/funny-10.png' },
    { url: '/assets/avatars/funny-11.png' },
    { url: '/assets/avatars/funny-12.png' },
    { url: '/assets/avatars/funny-13.png' },
    { url: '/assets/avatars/funny-14.png' },
    { url: '/assets/avatars/funny-15.png' },
    { url: '/assets/avatars/funny-16.png' },
    { url: '/assets/avatars/funny-17.png' },
    { url: '/assets/avatars/funny-18.png' },
    { url: '/assets/avatars/funny-19.png' },
    { url: '/assets/avatars/funny-20.png' },
    { url: '/assets/avatars/funny-21.png' },
    { url: '/assets/avatars/funny-22.png' },
    { url: '/assets/avatars/funny-23.png' }
  ];

  validationMessages = ValidationMessages;
  errorTitles = ErrorTitles;
  errorMessagesMini = ErrorMessagesMini;
  popupHeight;
  popupWidth;
  formErrors = {
    'email': '',
    'username': '',
    'firstname': '',
    'password': ''
  };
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
  isMobile: boolean = false;
  updateProviders$;

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider,
    public cast: CastProvider,
    public afAuth: AngularFireAuth,
    public db: AngularFirestore,
    public toast: ToastProvider,
    public formBuilder: FormBuilder,
    public asyncValidator: AsyncValidatorProvider,
    public renderer: Renderer,
    public favorites: FavoritesProvider,
    public alert: AlertController,
    private http: HttpClient,
    private authProvider: LoginProvider,
    private actionSheet: ActionSheetProvider,
    private trackLoader: VizLoaderProvider,
    private push: PushProvider
  ) {
    this.isMobile = window.isProbablyMobile || !!window.cordova;
  }

  getDays(time) {
    if (!time) {
      return;
    }
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round(Math.abs((new Date().getTime() - time.toDate().getTime()) / (oneDay)));
  }

  removeAvatarMiniMessage(value, index) {
    if (value === true) {
      this.avatarMiniMessages.splice(index, 1);
    }
  }

  fileUpload($event) {
    this.avatarMiniMessages = [];
    window.avatarImage = new Image();
    const file: File = $event.target.files[0];
    const fileNameTest = file.name.slice(-4);
    const fileNameTestTwo = file.name.slice(-5);
    if (fileNameTest === '.jpg' || fileNameTest === '.png' || fileNameTestTwo === '.jpeg') {
      //
    } else {
      this.avatarMiniMessages.push({
        title: 'Incorrect File Extension',
        text: 'The image you select must have a file extension of .jpg, .png, or .jpeg (in lowercase).',
        icon: 'alert',
        iconBackgroundColor: '#f53d3d'
      });
      return;
    }
    const _URL = window.URL || window.webkitURL;
    const imageSizer = new Image();
    imageSizer.onload = (imageSizeLoadEvent: any) => {
      const imageHeight = imageSizeLoadEvent.path[0].height;
      const imageWidth = imageSizeLoadEvent.path[0].width;
      window.croppieHeight = imageHeight;
      window.croppieWidth = imageWidth;
      const imageReader: FileReader = new FileReader();
      imageReader.onloadend = (loadEvent: any) => {
        window.avatarImage.src = loadEvent.target.result;
        if (loadEvent.target.result.substring(0, 'data:image/jpeg;base64'.length) === 'data:image/jpeg;base64' || loadEvent.target.result.substring(0, 'data:image/png;base64'.length) === 'data:image/png;base64') {
          if (imageHeight < 200 || imageWidth < 200) {
            this.avatarMiniMessages.push({
              title: 'Image Resolution Too Low',
              text: 'The image you uploaded does not meet our quality standards. Please upload another image that is 200px x 200px or larger.',
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            this.fileInput.nativeElement.value = '';
          } else {
            window.uploadAvatarFileName = file.name;
            this.messages.openAvatarCropper();
            this.messages.avatarReady(true);
            setTimeout(() => {
              this.messages.avatarReady(false);
            }, 1000);
            this.fileInput.nativeElement.value = '';
          }
        } else {
          this.avatarMiniMessages.push({
            title: 'Invalid File Type',
            text: 'The file you uploaded is invalid. Try uploading another .jpg or .png avatar.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          this.fileInput.nativeElement.value = '';
        }
      }
      imageReader.readAsDataURL(file);
    }
    imageSizer.src = _URL.createObjectURL(file);
  }

  avatarSearch(term) {
    return this.http.get("https://musicblobs.com/api/avatars/" + term, this.httpOptions);
  }

  ionViewDidLoad() {
    this.updateProviders$ = this.messages.watchUpdateSettingsProviders().subscribe(async () => {
      const currentUser = await this.authProvider.forceGetUser();
      this.updateProviders(currentUser);
    });
    this.storage = firebase.storage().ref();
    if (!window.croppieReady) {
      $.getScript(
        "/assets/js/croppie.min.js",
        () => {
          window.croppieReady = true;
          this.croppieReady = true;
        }
      );
    } else {
      this.croppieReady = true;
    }
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      user.getIdToken()
        .then(token => {
          this.httpOptions = {
            headers: new HttpHeaders({
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            })
          };
          this.http
            .post('https://musicblobs.com/api/auth/url/spotify', { url: "https://auth.musicblobs.com/api/auth/spotify" }, this.httpOptions)
            .subscribe((data: any) => {
              this.spotifyAuthURL = data.message;
              this.spotifyEnabled = true;
            }, e => {
              console.error('Error obtaining redirect URL for Spotify login', e);
            });
        });
      this.user = user;
      this.updateProviders(this.user);
      if (window.lastHistoryUserUID !== user.uid) {
        if (this.historyActions$) this.historyActions$.unsubscribe();
        this.historyActions$ = this.db.collection("users").doc(this.user.uid).collection("userHistory", ref => ref.limit(140).orderBy("ts", "desc")).valueChanges().subscribe(data => {
          if (data) {
            this.historyActions = data;
          }
        }, err => {
          console.error('settings.ts 297', err);
        });
        if (this.userData$) this.userData$.unsubscribe();
        this.userData$ = this.db.collection("users").doc(this.user.uid).valueChanges().subscribe((data: any) => {
          if (data) {
            this.emailPreference = !data.emailOptOut;
            this.userData = data;
            this.updateProviders(this.user);
            this.lastFMConnected = data.lastFMConnected;
            if (data.preferences) {
              for (const key of Object.keys(this.preferences)) {
                this.preferences[key] = data.preferences[key];
              }
            }
          }
        }, err => {
          console.error('settings.ts 311', err);
        });
      }
      window.lastUserUID = user.uid;
    }, err => {
      console.error('settings.ts 318', err);
    });
  }

  emailPreferenceChange() {
    if (this.httpOptions) {
      if (this.emailPreference && this.userData && this.userData.email) {
        this.http.post("https://musicblobs.com/api/mailchimp/subscribe", {
          userData: this.userData
        }, this.httpOptions).subscribe(res => {
          this.db.collection("users").doc(this.user.uid).update({
            emailOptOut: false
          }).catch(e => {
            console.error('settings.ts 325', e);
          });
          this.toast.create({
            message: "Successfully subscribed to e-mail updates!"
          });
        }, err => {
          console.error('Failed to subscribe to MailChimp list.', err);
        });
      } else if (this.userData && this.userData.email) {
        this.http.post("https://musicblobs.com/api/mailchimp/unsubscribe", {
          userData: this.userData,
          fromFrontEnd: true,
          uid: this.user.uid
        }, this.httpOptions).subscribe(res => {
          this.db.collection("users").doc(this.user.uid).update({
            emailOptOut: true
          }).catch(e => {
            console.error('settings.ts 342', e);
          });
          this.toast.create({
            message: "Successfully unsubscribed from e-mail updates."
          });
        }, err => {
          console.error('Failed to unsubscribe to MailChimp list.', err);
        });
      }
    } else {
      this.toast.create({
        message: "Something is not ready yet. Try again in a few seconds."
      });
    }
  }

  ngDoCheck() {
    this.numberOfFavorites = this.favorites.favorites.length;
  }

  async openHistory() {
    const currentUser = await this.authProvider.forceGetUser();
    if (currentUser.uid || this.userData.displayName) {
      this.messages.changePage({
        page: "history",
        uid: this.userData.displayName || currentUser.uid
      });
    }
  }

  async openFavorites() {
    const currentUser = await this.authProvider.forceGetUser();
    if (currentUser.uid || this.userData.displayName) {
      this.messages.changePage({
        page: "favorites",
        uid: this.userData.displayName || currentUser.uid
      });
    }
  }

  async openManageUploads() {
    const currentUser = await this.authProvider.forceGetUser();
    if (currentUser.uid || this.userData.displayName) {
      this.messages.changePage({
        page: "user-uploads",
        uid: this.userData.displayName || currentUser.uid
      });
    }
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

  preferenceChange(preference?) {
    if (this.user && this.userData) {
      this.db.collection("users").doc(this.user.uid).update({ preferences: this.preferences }).then(() => {
        if (preference) {
          if (this.preferences[preference]) {
            this.push.subscribeToTopic(preference);
          } else {
            this.push.unsubscribeFromTopic(preference);
          }
        }
      }).catch(e => {
        this.toast.create({
          message: "Your change in musical preference failed to save. Are you signed in?",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      });
    } else {
      this.toast.create({
        message: "Your change in musical preference was not saved because you are not fully signed in.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
    }
  }

  changePageToTrack(song) {
    this.trackLoader.loadTrackByID(song).then(() => {
      this.messages.changePage({
        page: "visualizer",
        song: song
      });
    });
  }

  formatTrack(track) {
    return track;
  }

  updateProviders(user) {
    let tempCurrentProviders: any = {};
    tempCurrentProviders.length = 0;
    for (const providerDetails of user.providerData) {
      const provider = providerDetails.providerId;
      if (provider === "facebook.com") {
        tempCurrentProviders.facebook = true;
        tempCurrentProviders.length++;
      } else if (provider === "google.com") {
        tempCurrentProviders.google = true;
        tempCurrentProviders.length++;
      } else if (provider === "twitter.com") {
        tempCurrentProviders.twitter = true;
        tempCurrentProviders.length++;
      } else if (provider === 'phone') {
        tempCurrentProviders.phone = providerDetails.phoneNumber;
        tempCurrentProviders.length++;
      } else if (provider === 'password') {
        tempCurrentProviders.email = providerDetails.email;
        tempCurrentProviders.length++;
      }
    }
    this.db.collection("users").doc(user.uid).ref.get().then((doc) => {
      if (doc.exists) {
        const data = doc.data();
        if (data.spotifyConnected) {
          tempCurrentProviders.spotify = true;
          tempCurrentProviders.length++;
        }
      }
      this.currentProviders = tempCurrentProviders;
    }).catch(e => {
      console.error('settings.ts 477', e);
    });
  }

  ionViewDidEnter() {
    this.push.subscribeToTopic('settings');
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
    this.updateForm = this.formBuilder.group({
      email: [this.userData.email, Validators.compose([Validators.required, Validators.email]), ValidateEmailNotTaken.createValidator(this.asyncValidator)],
      username: [this.userData.displayName, Validators.compose([Validators.required, Validators.pattern(/^[a-zA-Z0-9]*$/), Validators.minLength(4), Validators.maxLength(20)]), ValidateUsernameNotTaken.createValidator(this.asyncValidator)],
      firstname: [this.userData.name, Validators.compose([Validators.pattern(/^[a-zA-Z]*$/), Validators.minLength(2), Validators.maxLength(24)])],
    });
    this.passwordResetForm = this.formBuilder.group({
      password: ['', Validators.compose([Validators.required, Validators.pattern(/^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$/), Validators.minLength(8), Validators.maxLength(50)])]
    });
    this.avatarSearchForm = this.formBuilder.group({
      avatar: ['', Validators.compose([])]
    });
    this.updateForm.valueChanges.subscribe(data => this.onValueChanged(this.updateForm, data));
    this.onValueChanged(this.updateForm);
    this.passwordResetForm.valueChanges.subscribe(data => this.onValueChanged(this.passwordResetForm, data));
    this.onValueChanged(this.passwordResetForm);
    this.avatarSearchForm.valueChanges.subscribe(data => {
      if (data.avatar === '') {
        this.avatarsLoading = false;
      } else {
        this.avatarsLoading = true;
      }
    });
    this.avatarSearchForm.valueChanges.pipe(debounceTime(667)).pipe(distinctUntilChanged())
      .subscribe(value => {
        if (value.avatar !== '') {
          this.avatarSearch(this.avatarSearchForm.value.avatar).subscribe(data => {
            this.avatarsLoading = false;
            this.avatars = data;
          });
        }
      });
  }

  async setAvatarFromNounProject(url) {
    const currentUser = await this.authProvider.forceGetUser();;
    currentUser.updateProfile(<any>{
      photoURL: url
    }).then(() => {
      this.toast.create({
        message: "Successfully changed avatar.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
    }).catch(e => {
      this.toast.create({
        message: "There was an error updating your avatar.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
      console.error('Error updating profile after changing default avatar', e);
    });
    localStorage.setItem('avatar_src_' + currentUser.uid, url);
    localStorage.setItem('avatar_is_custom_' + currentUser.uid, 'false');
    window.cachedAvatar = url;
    window.isCustomAvatar = false;
    this.db.collection("users").doc(currentUser.uid).update({ avatar: url, isCustomAvatar: false }).catch(e => {
      console.error('settings.ts 543', e);
    });
    this.db.collection("avatars").doc(currentUser.uid).set({ avatar: url, isCustomAvatar: false }).catch(e => {
      console.error('settings.ts 546', e);
    });
  }

  updateEntry(entryKey, passwordResetForm = true) {
    setTimeout(() => {
      if (passwordResetForm) {
        this.passwordResetForm.controls[entryKey].updateValueAndValidity();
      } else {
        this.updateForm.controls[entryKey].updateValueAndValidity();
      }
    }, 0);
  }

  getActionDate(date) {
    if (date) {
      return date.toDate();
    } else {
      return '';
    }
  }

  async updatePassword() {
    const currentUser = await this.authProvider.forceGetUser();
    currentUser.updatePassword(this.passwordResetForm.value.email).then(() => {
      this.toast.create({
        message: "Your password has been successfully changed.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
    }).catch(e => {
      const errorCode = e.code;
      if (this.errorTitles.hasOwnProperty(errorCode)) {
        this.miniMessagesForPassword.push({
          title: this.errorTitles[errorCode],
          text: this.errorMessagesMini[errorCode],
          icon: 'alert',
          iconBackgroundColor: '#f53d3d'
        });
      } else {
        this.miniMessagesForPassword.push({
          title: this.errorTitles['unknown-error'],
          text: this.errorMessagesMini['unknown-error'],
          icon: 'alert',
          iconBackgroundColor: '#f53d3d'
        });
        console.error('Update password failed', e);
      }
    });
  }

  deleteAccount() {
    let alert = this.alert.create({
      title: "Confirm Account Deletion",
      message:
        "Are you sure you want to delete your account? This is an irreversible process.",
      buttons: [
        {
          text: "Nevermind",
          role: 'Cancel',
          handler: () => {
          }
        },
        {
          text: "Delete Account",
          handler: () => {
            this.authProvider.forceGetUser().then(currentUser => {
              currentUser.delete().then(() => {
                window.location.reload(false);
              }).catch(e => {
                if (e.code === 'auth/requires-recent-login') {
                  this.toast.create({
                    message: "ERROR: Deleteing your account failed because it requires a recent login. To delete your account, logout, refresh the page, login and repeat the delete process.",
                    duration: 11000,
                    position: "top",
                    showCloseButton: true
                  });
                } else {
                  this.toast.create({
                    message: "ERROR: We encountered an unknown error while attempting to delete your account. This error has been reported to our technical support team. For further help contact help@musicblobs.com.",
                    duration: 11000,
                    position: "top",
                    showCloseButton: true
                  });
                  console.error('Error deleting account.', e);
                }
              });
            });
          }
        }
      ]
    });
    alert.present();
  }

  emailAvailableStatus() {
    if (this.updateForm && this.userData) {
      if (this.updateForm.value.email === this.userData.email || !this.userData.email) {
        this.updateForm.controls['email'].setErrors(null);
        this.onBlur('email', false);
        return '';
      }
      const status = this.updateForm.get('email').status;
      if (status === 'VALID') {
        return 'Good. This e-mail address is not registered to anyone.';
      } else if (status === 'PENDING') {
        return 'Checking e-mail address availability...';
      } else if (status === 'INVALID') {
        if (this.updateForm.value.email !== '') {
          return 'This e-mail address is already in use.';
        } else {
          return '';
        }
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  updateUsernameAndFirstNameDisabled() {
    if (this.updateForm && this.userData) {
      if (this.user.email !== this.updateForm.value.email || this.userData.displayName !== this.updateForm.value.username || this.userData.name !== this.updateForm.value.firstname) {
        return false;
      } else {
        return true;
      }
    }
  }

  async updateUsernameAndFirstName() {
    if (this.user.email !== this.updateForm.value.email) {
      try {
        const currentUser = await this.authProvider.forceGetUser();
        currentUser.updateEmail(this.updateForm.value.email).then(() => {
          this.toast.create({
            message: "Successfully changed e-mail address to " + this.updateForm.value.email + ".",
            duration: 11000,
            position: "top",
            showCloseButton: true
          });
        }).catch(e => {
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.miniMessages.push({
              title: this.errorTitles[errorCode],
              text: this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.miniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('E-mail change e-mail failed', e);
          }
        });
      } catch (e) {
        this.toast.create({
          message: "ERROR: Failed to change e-mail address to " + this.updateForm.value.email + ". Try logging out, refreshing the page, and logging back in.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        console.error('E-mail change failed', e);
      }
    }
    if (this.userData.displayName !== this.updateForm.value.username) {
      this.db.collection("users").doc(this.user.uid).update({
        displayName: this.updateForm.value.username
      }).then(() => {
        this.toast.create({
          message: "Successfully changed username to " + this.updateForm.value.username + ".",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      }).catch(e => {
        this.toast.create({
          message: "ERROR: Failed to change username to " + this.updateForm.value.username + ". For help, contact help@musicblobs.com. This error has been logged and will be investigated.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        console.error('Failed to update username', e);
      });
    }
    if (this.userData.name !== this.updateForm.value.firstname) {
      this.db.collection("users").doc(this.user.uid).update({
        name: this.updateForm.value.firstname
      }).then(() => {
        this.toast.create({
          message: "Successfully changed name to " + this.updateForm.value.firstname + ".",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      }).catch(e => {
        this.toast.create({
          message: "ERROR: Failed to change name to " + this.updateForm.value.firstname + ". For help, contact help@musicblobs.com. This error has been logged and will be investigated.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        console.error('Failed to update name', e);
      });
    }
  }

  usernameAvailableStatus() {
    if (this.updateForm && this.userData) {
      if (this.updateForm.value.username === this.userData.displayName || !this.userData.displayName) {
        this.updateForm.controls['username'].setErrors(null);
        this.onBlur('username', false);
        return '';
      }
      const status = this.updateForm.get('username').status;
      if (status === 'VALID') {
        return 'Good. This username is not registered to anyone.';
      } else if (status === 'PENDING') {
        return 'Checking username availability...';
      } else if (status === 'INVALID') {
        if (this.updateForm.value.username !== '') {
          return 'This username is already in use.';
        } else {
          return '';
        }
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  onValueChanged(form, data?: any) {
    if (!form) return;
    for (const field in this.formErrors) {
      // clear previous error message (if any)
      this.formErrors[field] = '';
      const control = form.get(field);
      if (control && control.dirty && !control.valid && control.value !== 'undefined') {
        const messages = this.validationMessages[field];
        for (const key in control.errors) {
          if (key !== 'emailTaken' && key !== 'phoneTaken' && key !== 'usernameTaken') {
            this.formErrors[field] += messages[key] + ' ';
          }
        }
      }
    }
  }

  onBlur(entryKey, passwordResetForm = true) {
    if (passwordResetForm) {
      if (this.passwordResetForm.controls[entryKey]) {
        this.passwordResetForm.controls[entryKey].markAsTouched();
      } else {
        return;
      }
    } else {
      if (this.updateForm.controls[entryKey]) {
        this.updateForm.controls[entryKey].markAsTouched();
      } else {
        return;
      }
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      if (passwordResetForm) {
        this.setControlCSS(ele.parentElement.parentElement.parentElement, this.passwordResetForm.controls[entryKey]);
      } else {
        this.setControlCSS(ele.parentElement.parentElement.parentElement, this.updateForm.controls[entryKey]);
      }
    }
  }

  setControlCSS(element: any, control: AbstractControl) {
    this.renderer.setElementClass(element, 'ng-untouched', control.untouched);
    this.renderer.setElementClass(element, 'ng-touched', control.touched);
    this.renderer.setElementClass(element, 'ng-pristine', control.pristine);
    this.renderer.setElementClass(element, 'ng-dirty', control.dirty);
    this.renderer.setElementClass(element, 'ng-valid', control.valid);
    this.renderer.setElementClass(element, 'ng-invalid', !control.valid);
  }

  changeToPage(page) {
    if (page === 'history') {
      this.messages.changePage({
        page: 'history',
        uid: this.userData.displayName || this.user.uid
      })
    } else if (page === 'favorites') {
      this.messages.changePage({
        page: 'favorites',
        uid: this.userData.displayName || this.user.uid
      })
    } else if (page === 'home') {
      this.messages.changePage({
        page: 'customhome',
        uid: this.userData.displayName || this.user.uid
      });
    } else if (page === 'user-uploads') {
      this.messages.changePage({
        page: 'user-uploads',
        uid: this.userData.displayName || this.user.uid
      });
    }
  }

  handleLink(type, pageName, shareMessage) {
    function copyToClipboard(text) {
      if (window.clipboardData && window.clipboardData.setData) {
        // IE specific code path to prevent textarea being shown while dialog is visible.
        return window.clipboardData.setData("Text", text);

      } else if (document.queryCommandSupported && document.queryCommandSupported("copy")) {
        var textarea = document.createElement("textarea");
        textarea.textContent = text;
        textarea.style.position = "fixed";  // Prevent scrolling to bottom of page in MS Edge.
        document.body.appendChild(textarea);
        textarea.select();
        try {
          return document.execCommand("copy");  // Security exception may be thrown by some browsers.
        } catch (ex) {
          console.warn("Copy to clipboard failed.", ex);
          return false;
        } finally {
          document.body.removeChild(textarea);
        }
      }
    }
    const user = this.userData.displayName || this.user.uid;
    let page, url;
    if (type.slice(-3) === 'rss') {
      page = type.slice(0, -4);
      url = "https://musicblobs.com/rss/" + page + "/" + user + ".xml";
    } else {
      page = type;
      url = "https://musicblobs.com/" + page + "/" + user;
    }
    let alert = this.alert.create({
      title: "Select an Action",
      message:
        "You clicked on a link to " + pageName + ". What would you like to do with this link?",
      buttons: [
        {
          text: "Copy Link",
          handler: () => {
            const result = copyToClipboard(url);
            if (result) {
              this.toast.create({
                message: "Successfully copied a link for " + pageName + " to the clipboard.",
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
            } else {
              this.toast.create({
                message: "Failed to copy a link for " + pageName + " to the clipboard.",
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
            }
          }
        },
        {
          text: type.slice(-3) === 'rss' ? 'Open RSS' : 'Share',
          handler: () => {
            if (type.slice(-3) === 'rss') {
              // CordovaOnly
              if (!!window.cordova) {
                window.openSystem(url, "_system");
              }
              // CordovaOnly
              // BrowserOnly
              if (!window.cordova) {
                window.open(
                  url,
                  "_blank"
                );
              }
              // BrowserOnly
            } else {
              window.socialMenuShowClose = true;
              window.shareProfileLink = url;
              window.shareProfileMessage = shareMessage;
              this.actionSheet.openShareMenu('profile');
            }
          }
        }
      ]
    });
    alert.present();
  }

  openPopup(url) {
    this.calculatePopupSize();
    let leftPosition;
    let topPosition;
    leftPosition = window.screen.width / 2 - (this.popupWidth / 2 + 10);
    topPosition = window.screen.height / 2 - (this.popupHeight / 2 + 50);
    window.open(
      url,
      "Window2",
      "status=no,height=" +
      this.popupHeight +
      ",width=" +
      this.popupWidth +
      ",resizable=yes,left=" +
      leftPosition +
      ",top=" +
      topPosition +
      ",screenX=" +
      leftPosition +
      ",screenY=" +
      topPosition +
      ",toolbar=no,menubar=no,scrollbars=no,location=no,directories=no"
    );
  }

  calculatePopupSize() {
    if (window.screen.width > 630) {
      this.popupHeight = 500;
      this.popupWidth = 600;
    } else {
      this.popupHeight = 300;
      this.popupWidth = 450;
    }
  }

  async connectAccount(accountType) {
    let provider;
    let prettyName;
    if (accountType === 'spotify') {
      this.push.subscribeToTopic('spotify');
      this.authProvider.loginWithSpotify(this.spotifyAuthURL);
    } else if (accountType === 'facebook') {
      provider = new firebase.auth.FacebookAuthProvider();
      prettyName = 'Facebook';
    } else if (accountType === 'twitter') {
      provider = new firebase.auth.TwitterAuthProvider();
      prettyName = 'Twitter';
    } else if (accountType === 'google') {
      provider = new firebase.auth.GoogleAuthProvider();
      prettyName = 'Google+';
    } else if (accountType === 'email') {
      this.messages.openSettingsEmailLogin();
    } else if (accountType === 'phone') {
      this.messages.openSettingsPhoneLogin();
    } else if (accountType === 'lastfm') {
      this.push.subscribeToTopic('lastfm');
      const currentUser = await this.authProvider.forceGetUser();
      this.openPopup('http://www.last.fm/api/auth/?api_key=dd34901e1a7679d2a8a4ca61b8c8c7ea&cb=https%3A%2F%2Fauth.musicblobs.com%2Fapi%2Fauth%2Flastfm%3Fuid%3D' + currentUser.uid);
    }
    if (accountType === 'facebook' || accountType === 'google' || accountType === 'twitter') {
      const currentUser = await this.authProvider.forceGetUser();
      if (this.audioPlayer.isMobile) {
        localStorage.setItem('redirectResultPending', 'yes');
        currentUser.linkWithRedirect(provider);
      } else {
        currentUser.linkWithPopup(provider).then(async result => {
          this.toast.create({
            message: "Successfully linked " + prettyName + " to your account.",
            duration: 11000,
            position: "top",
            showCloseButton: true
          });
          this.user = await this.authProvider.forceGetUser();
          this.updateProviders(this.user);
        }).catch(e => {
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.miniMessagesForLinks.push({
              title: this.errorTitles[errorCode],
              text: this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.miniMessagesForLinks.push({
              title: this.errorTitles['unknown-error'],
              text: this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Failed to link account for desktop user', e);
          }
        });
      }
    }
  }

  async disconnectAccount(accountType) {
    let providerId;
    let prettyName;
    if (accountType === 'spotify') {
      providerId = 'spotify';
      const currentUser = await this.authProvider.forceGetUser();
      this.db.collection("users").doc(currentUser.uid).update({
        accountCreatedWithSpotifyLogin: firebase.firestore.FieldValue.delete(),
        spotifyConnected: firebase.firestore.FieldValue.delete(),
        spotifyHref: firebase.firestore.FieldValue.delete(),
        spotifyId: firebase.firestore.FieldValue.delete(),
        spotifyMe: firebase.firestore.FieldValue.delete(),
        spotifyMeTime: firebase.firestore.FieldValue.delete(),
        spotifyUrl: firebase.firestore.FieldValue.delete()
      }).then(() => {
        this.db.collection("users").doc(currentUser.uid).collection("oauth").doc("spotify").update({
          spotifyFirebaseToken: firebase.firestore.FieldValue.delete(),
          spotifyAccessToken: firebase.firestore.FieldValue.delete(),
          spotifyAccessTokenExpiration: firebase.firestore.FieldValue.delete(),
          spotifyRefreshToken: firebase.firestore.FieldValue.delete()
        }).then(async () => {
          this.toast.create({
            message: "Successfully unlinked Spotify from your account.",
            duration: 11000,
            position: "top",
            showCloseButton: true
          });
          this.user = await this.authProvider.forceGetUser();
          this.updateProviders(this.user);
        }).catch(e => {
          console.error('settings.ts 1074', e);
        });
      }).catch(e => {
        console.error('settings.ts 1077', e);
      });
    } else if (accountType === 'facebook') {
      providerId = 'facebook.com';
      prettyName = 'Facebook';
    } else if (accountType === 'twitter') {
      providerId = 'twitter.com';
      prettyName = 'Twitter';
    } else if (accountType === 'google') {
      providerId = 'google.com'
      prettyName = 'Google+';
    } else if (accountType === 'email') {
      providerId = 'password';
      prettyName = 'e-mail/password sign-ins';
    } else if (accountType === 'phone') {
      providerId = 'phone';
      prettyName = 'phone sign-ins';
    } else if (accountType === 'lastfm') {
      providerId = 'lastfm';
      const currentUser = await this.authProvider.forceGetUser();
      this.db.collection("users").doc(currentUser.uid).update({
        lastFMConnected: false
      }).then(() => {
        //https://www.last.fm/settings/applications
        this.toast.create({
          message: "Successfully unlinked Last.fm from your account.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
      }).catch(e => {
        console.error('settings.ts 1108', e);
      });
    }
    if (providerId !== 'lastfm' && providerId !== 'spotify') {
      this.user.unlink(providerId).then(async () => {
        this.toast.create({
          message: "Successfully unlinked " + prettyName + " from your account.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        this.user = await this.authProvider.forceGetUser();
        this.updateProviders(this.user);
      }).catch(e => {
        this.toast.create({
          message: "There was a problem unlinking " + prettyName + " from your account. Try again or contact help@musicblobs.com. This error was automatically recorded and will be reviewed by our team.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        console.error('Error during unlink process', e);
      });
    }
  }
  removeMiniMessage(value, index) {
    if (value === true) {
      this.miniMessages.splice(index, 1);
    }
  }
  removeMiniMessageForLinks(value, index) {
    if (value === true) {
      this.miniMessagesForLinks.splice(index, 1);
    }
  }
  removeMiniMessageForPassword(value, index) {
    if (value === true) {
      this.miniMessagesForLinks.splice(index, 1);
    }
  }
  segmentChanged(event) {
    const value = event.value;
    if (value === 'general') {

    } else if (value === 'customize') {

    } else if (value === 'security') {

    }
  }

  ionViewWillEnter() {
    window.removeWebSplash();
  }

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }

  ionViewWillLeave() {
    if (this.updateProviders$) this.updateProviders$.unsubscribe();
    if (this.auth$) this.auth$.unsubscribe();
    if (this.userData$) this.userData$.unsubscribe();
    if (this.historyActions$) this.historyActions$.unsubscribe();
  }

}
