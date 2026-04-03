import { Injectable, OnDestroy } from "@angular/core";
// CordovaOnly
import { Facebook } from "@ionic-native/facebook";
import { GooglePlus } from "@ionic-native/google-plus";
import { TwitterConnect } from "@ionic-native/twitter-connect";
import { AppAvailability } from "@ionic-native/app-availability";
import { InAppBrowser } from "@ionic-native/in-app-browser";
// CordovaOnly

import { Platform, AlertController } from "ionic-angular";
import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';
import * as firebase from "firebase/app";
import { Subscription } from "rxjs";
import { debounceTime } from "rxjs/operators";

import { TrackingProvider } from "../tracking/tracking";
import { MessagesProvider } from "../messages/messages";
import { AudioPlayerProvider } from "../audio-player/audio-player";
import { AlertProvider } from "../alert/alert";
import { ToastProvider } from "../../providers/toast/toast";

declare let window;
declare let $;
declare let UserAgent;

@Injectable()
export class LoginProvider implements OnDestroy {
  public signedIn: boolean = false;
  userName;
  avatar;
  email;
  uid;
  auth$;
  phoneNumber;
  emailVerified;
  name;
  provider;
  userTag: any = false;
  public userData: any = {
    userHistory: null
  };
  userData$;
  trackFinished$;
  spotifyData$;
  popupWidth;
  popupHeight;
  spotifyData;
  userDataAnon$;
  httpOptions;
  logSignIn: boolean = false;
  spotifyDataReady: boolean = false;
  isConnectedWithSpotify: boolean = false;
  isNotSpotify: boolean = false;
  defaultPreferences: any = {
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
  };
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
  private forceGetUser$: Subscription;

  constructor(
    private messages: MessagesProvider,
    public tracking: TrackingProvider,
    // CordovaOnly
    private appAvailability: AppAvailability,
    private platform: Platform,
    public twitter: TwitterConnect,
    public googlePlus: GooglePlus,
    public facebook: Facebook,
    private iab: InAppBrowser,
    // CordovaOnly
    public toast: ToastProvider,
    public afAuth: AngularFireAuth,
    public db: AngularFirestore,
    private audioPlayer: AudioPlayerProvider,
    private alert: AlertController,
    private alertProvider: AlertProvider
  ) {
    this.init();
    setInterval(() => {
      window.userData = this.userData;
    }, 500);
  }

  init() {
    firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    this.auth$ = this.afAuth.authState.pipe(debounceTime(430)).subscribe(user => {
      this.refreshUser(user);
    }, err => {
      console.error('login.ts 146', err);
    });
    const redirectResultPending = localStorage.getItem('redirectResultPending') === 'yes';
    if (redirectResultPending) {
      firebase.auth().getRedirectResult().then((result) => {
        if (result) {
          this.handleFirebaseSignInResult(result);
        }
      }).catch(e => {
        console.error('Error retrieving redirect result');
      });
    }
    localStorage.setItem('redirectResultPending', 'no');
  }

  forceGetUser(): any {
    return new Promise(resolve => {
      this.forceGetUser$ = this.afAuth.authState.subscribe(user => {
        if (user) {
          this.forceGetUser$.unsubscribe();
          resolve(user);
        } else {
          resolve(false);
        }
      }, err => {
        console.error('login.ts 169', err);
      });
    });
  }

  refreshUser(user) {
    if (this.userDataAnon$) this.userDataAnon$.unsubscribe();
    if (this.userData$) this.userData$.unsubscribe();
    if (this.trackFinished$) this.trackFinished$.unsubscribe();
    if (this.spotifyData$) this.spotifyData$.unsubscribe();
    if (!user) {
      window.userCanFavorite = false;
      this.userTag = false;
      this.signedIn = false;
      this.messages.updateLoginMenu();
      firebase
        .auth()
        .signInAnonymously()
        .then(() => {
          this.messages.historyReady(true);
        })
        .catch(function (error) {
          console.error("Error logging in anonymously: ", error);
        });
      return;
    } else if (user.isAnonymous) {
      window.userCanFavorite = false;
      window.trackLoginUID = '';
      this.logSignIn = false;
      console.log('Signed in an anonymous user.');
      window.saveDataAnonHasSaved = false;
      window.hasSignedInWithCustomToken = false;
      this.messages.historyReady(true);
      this.userDataAnon$ = this.db.collection("users").doc(user.uid).valueChanges().subscribe((data: any) => {
        if (data) {
          const docData = data;
          this.userData = data;
          if (docData.accountBelongsToAnother > 1000) {
            if (docData && !window.hasSignedInWithCustomToken) {
              window.hasSignedInWithCustomToken = true;
              console.log('first signinwithcustom');
              firebase.auth().signInWithCustomToken(docData.otherAccountToken).then((userCredential) => {
                this.db.collection("users").doc(userCredential.user.uid).collection("oauth").doc("spotify").update({
                  accountConnected: true
                }).catch(e => {
                  console.error('Error updating user spotify oauth accountConnected for anonymous user ' + user.uid, e);
                });
              }, (error) => {
                console.error("Account linking with Spotify error", error);
              });
            }
            return;
          }
          if (docData && docData.spotifyConnected) {
            if (!firebase.auth().currentUser.isAnonymous) {
              this.userDataAnon$.unsubscribe();
              return this.refreshUser(firebase.auth().currentUser);
            }
            let spotifyUsername, birthdate, email, spotifyUrl, spotifyHref, spotifyId;
            if (docData.spotifyMe) {
              const spotifyProfileData = JSON.parse(docData.spotifyMe);
              spotifyUsername = spotifyProfileData.display_name.replace(/[^a-z0-9+]+/gi, '');
              birthdate = spotifyProfileData.birthdate;
              email = spotifyProfileData.email;
              spotifyUrl = spotifyProfileData.external_urls.spotify;
              spotifyHref = spotifyProfileData.href;
              if (!docData.secondarySpotifyAccount) {
                spotifyId = spotifyProfileData.id;
              } else {
                spotifyId = 'secondary:' + spotifyProfileData.id;
              }
              const spotifyUpdateParams: any = {};
              if (birthdate) {
                spotifyUpdateParams.birthdate = new Date(birthdate);
              }
              if (email) {
                spotifyUpdateParams.email = email;
                firebase.auth().currentUser.updateEmail(email).then(() => {
                  if (!window.spotifyEmailAlertHasShown) {
                    const spotifyEmailAlert = this.alert.create({
                      title: "Spotify E-mail Address Linked",
                      message: "Your " + email + " e-mail address was automatically linked. After you set a password, you will be able to log in with either your Spotify account or e-mail address. To change your password, go to the Security tab in the Settings page or click Forgot Password on the sign in screen.",
                      buttons: [
                        {
                          text: "Close",
                          role: 'Cancel',
                          handler: () => {
                          }
                        },
                        {
                          text: "Open Settings",
                          handler: () => {
                            this.messages.changePage({
                              page: 'settings'
                            });
                          }
                        }
                      ]
                    });
                    spotifyEmailAlert.present();
                  }
                  window.spotifyEmailAlertHasShown = true;
                }).catch(e => {
                  console.error('Error associating Spotify account with Spotify e-mail', e);
                  if (!window.spotifyEmailAlertHasShown) {
                    const spotifyEmailAlert = this.alert.create({
                      title: "Failed to Link Spotify E-mail Address",
                      message: "Your " + email + " e-mail address failed to link - it may be associated with another account. If you wish to associate your e-mail address with your Spotify account on Music Blobs, you will have to delete one of the accounts. After you delete one of them, you can connect it to your primary account on the Settings page.",
                      buttons: [
                        {
                          text: "Close",
                          role: 'Cancel',
                          handler: () => {
                          }
                        },
                        {
                          text: "Open Settings",
                          handler: () => {
                            this.messages.changePage({
                              page: 'settings'
                            });
                          }
                        }
                      ]
                    });
                    spotifyEmailAlert.present();
                  }
                  window.spotifyEmailAlertHasShown = true;
                });
              }
              if (spotifyUrl) {
                spotifyUpdateParams.spotifyUrl = spotifyUrl;
              }
              if (spotifyHref) {
                spotifyUpdateParams.spotifyHref = spotifyHref;
              }
              if (spotifyId) {
                spotifyUpdateParams.spotifyId = spotifyId;
              }
              spotifyUpdateParams.preferences = this.defaultPreferences;
              spotifyUpdateParams.songsUploaded = 0;
              spotifyUpdateParams.accountAge = new Date();
              spotifyUpdateParams.follows = 0;
              spotifyUpdateParams.songsFinished = 0;
              spotifyUpdateParams.favoriteIndex = 0;
              spotifyUpdateParams.lastVerifyEmailNoticeTime = 0;
              spotifyUpdateParams.lastMissingDataTime = 0;
              spotifyUpdateParams.messages = {
                spotifyemailalert: true
              }
              const avatar = this.defaultAvatars[Math.floor(Math.random() * 22)].url;
              const updateProfileParams: any = {};
              updateProfileParams.photoURL = "https://musicblobs.com" + avatar;
              spotifyUpdateParams.avatar = "https://musicblobs.com" + avatar;
              const missingUsernameData: any = {};
              missingUsernameData.firstname = true;
              if (!spotifyUsername) {
                missingUsernameData.username = true;
              }
              if (!email) {
                missingUsernameData.email = true;
              }
              if (Object.keys(missingUsernameData).length > 0 && !window.lastMissingDataTimeShown && (new Date().getTime() - this.userData.lastMissingDataTime > 86400000)) {
                this.messages.missingUsername(missingUsernameData);
                spotifyUpdateParams.lastMissingDataTime = new Date().getTime();
                window.lastMissingDataTimeShown = true;
              }
              this.saveDataAnon(user, spotifyUpdateParams, updateProfileParams);
            }
            this.spotifyData$ = this.db.collection("users").doc(user.uid).collection("oauth").doc("spotify").valueChanges().subscribe((data: any) => {
              this.spotifyData = data;
              console.log('second signinwithcustom');
              if (this.spotifyData && !window.hasSignedInWithCustomToken) {
                window.hasSignedInWithCustomToken = true;
                firebase.auth().signInWithCustomToken(this.spotifyData.spotifyFirebaseToken).then((userCredential) => {
                  this.db.collection("users").doc(userCredential.user.uid).collection("oauth").doc("spotify").update({
                    accountConnected: true
                  }).catch(e => {
                    console.error('Unable to write to oauth table', e);
                  });
                  this.refreshUser(userCredential.user);
                }, (error) => {
                  console.error("Account linking with Spotify error", error);
                });
              }
            }, e => {
              console.error('Error with spotifyData$ for anonymous user', e);
            });
          }
        }
      }, e => {
        console.error('Error with userDataAnon$', e);
      });
      return;
    }
    window.userCanFavorite = true;
    this.logSignIn = true;
    console.log('Signed in as a registered user with UID ' + firebase.auth().currentUser.uid);
    window.saveDataHasSaved = false;
    window.hasSignedInWithCustomToken = false;
    let provider;
    if (user.providerData && user.providerData.length > 0) {
      provider = user.providerData[0].providerId;
    } else {
      provider = 'spotify';
    }
    this.provider = provider;
    this.db.collection("users").doc(user.uid).ref.get().then((doc) => {
      if (doc.exists) {
        const data = doc.data();
        if (!data.favoriteIndex || isNaN(data.favoriteIndex)) {
          this.db.collection("users").doc(user.uid).update({
            favoriteIndex: 1
          }).catch(e => {
            console.error('login.ts 378', e);
          });
        }
        if (data.spotifyConnected) {
          this.isConnectedWithSpotify = true;
        }
        let providerTextWithAllProviders = '';
        const allProviders = [];
        for (const providerItem of user.providerData) {
          let providerTextItem;
          if (providerItem.providerId === "facebook.com") {
            providerTextItem = "Facebook";
          } else if (providerItem.providerId === "google.com") {
            providerTextItem = "Google+";
          } else if (providerItem.providerId === "twitter.com") {
            providerTextItem = "Twitter";
          } else if (providerItem.providerId === 'phone') {
            providerTextItem = 'a phone number';
          } else if (providerItem.providerId === 'password') {
            providerTextItem = "an e-mail address";
          } else if (providerItem.providerId === 'spotify') {
            providerTextItem = 'Spotify';
          }
          allProviders.push(providerTextItem);
        }
        if (this.isConnectedWithSpotify) {
          allProviders.push("Spotify");
        }
        if (allProviders.length === 0) {
          providerTextWithAllProviders = "an anonymous identity"
        } else if (allProviders.length === 1) {
          providerTextWithAllProviders = allProviders[0];
        } else if (allProviders.length === 2) {
          providerTextWithAllProviders = allProviders[0] + ' and ' + allProviders[1];
        } else {
          for (let i = 0; i < allProviders.length; i++) {
            if (i === allProviders.length - 1) {
              providerTextWithAllProviders += "and " + allProviders[i];
            } else {
              providerTextWithAllProviders += allProviders[i] + ", "
            }
          }
        }
        if (window.lastProviderUID !== firebase.auth().currentUser.uid) {
          this.toast.create({
            message: "Logged in with " + providerTextWithAllProviders,
            duration: 4300,
            position: "top",
            showCloseButton: true
          });
        }
        window.lastProviderUID = firebase.auth().currentUser.uid;
      }
    }).catch(e => {
      console.error('Unable to write to user doc table');
    });
    if (!window.registrationUsername) {
      window.registrationUsername = null;
    }
    if (!window.registrationFirstname) {
      window.registrationFirstname = null;
    }
    this.signedIn = true;
    this.messages.updateLoginMenu();
    this.userName = window.registrationUsername;
    this.avatar = user.photoURL;
    this.email = user.email;
    this.uid = user.uid;
    this.phoneNumber = user.phoneNumber;
    this.emailVerified = user.emailVerified;
    this.name = user.displayName ? user.displayName : window.registrationFirstname;
    this.messages.historyReady(true);
    if (this.userName) {
      this.userTag = [this.userName, this.uid];
    } else {
      this.userTag = [this.uid];
    }
    let userData: any = {
      lastSeen: new Date(),
      emailVerified: this.emailVerified
    };
    if (this.userName !== null) {
      userData.displayName = this.userName.replace(/[^a-z0-9+]+/gi, '');
    }
    if (this.phoneNumber !== null) {
      userData.phoneNumber = this.phoneNumber;
    }
    if (this.avatar !== null) {
      userData.avatar = this.avatar;
    }
    if (this.email !== null) {
      userData.email = this.email;
    }
    if (this.name !== null) {
      userData.name = this.name.substring(0, this.name.indexOf(' '));
    }
    if (this.userData$) this.userData$.unsubscribe();
    this.userData$ = this.db.collection("users").doc(user.uid).valueChanges().subscribe((data: any) => {
      this.userData = data;
      // CordovaOnly
      if (!!window.cordova && data.needsReview && !window.needsReviewCalled) {
        const reviewCount = parseInt(localStorage.getItem('needsReviewCount'));
        if (reviewCount === 14) {
          window.needsReviewCalled = true;
          setTimeout(() => {
            this.alertProvider.needsReview();
          }, 14140);
        }
        localStorage.setItem('needsReviewCount', (reviewCount + 1).toString());
      }
      // CordovaOnly
      if (data && data.spotifyConnected) {
        let birthdate, email, spotifyUrl, spotifyHref, spotifyId;
        if (data.spotifyMe) {
          const spotifyProfileData = JSON.parse(data.spotifyMe);
          birthdate = spotifyProfileData.birthdate;
          email = spotifyProfileData.email;
          if (spotifyProfileData.external_urls) {
            spotifyUrl = spotifyProfileData.external_urls.spotify;
          }
          spotifyHref = spotifyProfileData.href;
          if (!data.secondarySpotifyAccount) {
            spotifyId = spotifyProfileData.id;
          } else {
            spotifyId = 'secondary:' + spotifyProfileData.id;
          }
          if (birthdate) {
            userData.birthdate = new Date(birthdate);
          }
          if (email && this.email === null) {
            userData.email = email;
            window.isSpotifyEmail = true;
            if (data.messages && !data.messages.spotifyemailalert) {
              window.spotifyEmailAlertForLoggedInUserShown = true;
              firebase.auth().currentUser.updateEmail(email).then(() => {
                if (!window.spotifyEmailAlertHasShown) {
                  const spotifyEmailAlert = this.alert.create({
                    title: "Spotify E-mail Address Linked",
                    message: "Your " + email + " e-mail address was automatically linked. After you set a password, you will be able to log in with either your Spotify account or e-mail address. To change your password, go to the Security tab in the Settings page or click Forgot Password on the sign in screen.",
                    buttons: [
                      {
                        text: "Close",
                        role: 'Cancel',
                        handler: () => {
                        }
                      },
                      {
                        text: "Open Settings",
                        handler: () => {
                          this.messages.changePage({
                            page: 'settings'
                          });
                        }
                      }
                    ]
                  });
                  spotifyEmailAlert.present();
                }
                window.spotifyEmailAlertHasShown = true;
              }).catch(e => {
                console.error('Error associating Spotify account with Spotify e-mail', e);
                if (!window.spotifyEmailAlertHasShown) {
                  const spotifyEmailAlert = this.alert.create({
                    title: "Failed to Link Spotify E-mail Address",
                    message: "Your " + email + " e-mail address failed to link - it may be associated with another account. If you wish to associate your e-mail address with your Spotify account on Music Blobs, you will have to delete one of the accounts by going to the Security tab on the Settings page. After you delete one of them, you can connect it to your primary account on the Settings page.",
                    buttons: [
                      {
                        text: "Close",
                        role: 'Cancel',
                        handler: () => {
                        }
                      },
                      {
                        text: "Open Settings",
                        handler: () => {
                          this.messages.changePage({
                            page: 'settings'
                          });
                        }
                      }
                    ]
                  });
                  spotifyEmailAlert.present();
                }
                window.spotifyEmailAlertHasShown = true;
              });
            }
          }
          if (spotifyUrl) {
            userData.spotifyUrl = spotifyUrl;
          }
          if (spotifyHref) {
            userData.spotifyHref = spotifyHref;
          }
          if (spotifyId) {
            userData.spotifyId = spotifyId;
          }
        }
        this.spotifyDataReady = true;
        this.spotifyData$ = this.db.collection("users").doc(user.uid).collection("oauth").doc("spotify").valueChanges().subscribe((data: any) => {
          this.spotifyData = data;
          if (this.spotifyData && !this.spotifyData.accountConnected) {
            firebase.auth().currentUser.linkAndRetrieveDataWithCredential(this.spotifyData.spotifyFirebaseToken).then((userCredential) => {
              this.db.collection("users").doc(userCredential.user.uid).collection("oauth").doc("spotify").update({
                accountConnected: true
              }).catch(e => {
                console.error('Unable to update oauth doc');
              });
            }, (error) => {
              console.error("Account linking with Spotify error", error);
            });
          }
        }, e => {
          console.error('Error with spotifyData$', e);
        });
      } else {
        this.isNotSpotify = true;
      }
      if (this.userData && this.userData.displayName) {
        this.userTag = [this.userData.displayName, this.uid];
      } else {
        this.userTag = [this.uid];
      }
      if (this.userData) {
        window.cachedIsCustomAvatar = data.isCustomAvatar;
        window.cachedAvatar = data.avatar;
        localStorage.setItem('avatar_src_' + user.uid, data.avatar);
        localStorage.setItem('avatar_is_custom_' + user.uid, data.isCustomAvatar);
        localStorage.setItem('avatar_src_' + user.displayName, data.avatar);
        localStorage.setItem('avatar_is_custom_' + user.displayName, data.isCustomAvatar);
        $("link[id='user-avatar-preload']").remove();
        $("head").append(
          '<link id="user-avatar-preload" rel="preload" href="' +
          data.avatar +
          '" as="image" crossorigin>'
        );

        if (!this.emailVerified && (new Date().getTime() - this.userData.lastVerifyEmailNoticeTime > 86400000) && !window.emailVerificationSent && userData.email && !window.isSpotifyEmail) {
          window.emailVerificationSent = true;
          user.sendEmailVerification().then(() => {
            setTimeout(() => {
              this.toast.create({
                message: "You still need to verify your e-mail address. Check your " + this.email + ' inbox. The verification e-mail will arrive shortly.',
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
              this.db.collection("users").doc(user.uid).update({
                lastVerifyEmailNoticeTime: new Date().getTime()
              }).catch(e => {
                console.error('Unable to write to users uid table');
              });
            }, 5000);
            // Email sent.
          }).catch((error) => {
            // An error happened.
            console.error('Error sending e-mail verification e-mail', error);
          });
        }
        this.trackFinished$ = this.messages.watchTrackFinished().pipe(debounceTime(1400)).subscribe(async () => {
          let plays;
          if (this.userData.songsFinished) {
            plays = this.userData.songsFinished + 1;
          } else {
            plays = 1;
          }
          const user = await this.forceGetUser();
          this.db.collection("users").doc(user.uid).update({
            songsFinished: plays
          }).catch(e => {
            console.error('Error updating songsFinished', e);
          });
        });
      }
    }, e => {
      console.error('userData$ error', e);
    });
    this.saveData(user, userData);

    if (window.pageToOpenAfterLogin === "dashboard") {
      this.messages.changePage({
        page: "customhome",
        uid: user.uid
      });
    } else if (window.pageToOpenAfterLogin === "favorites") {
      this.messages.changePage({
        page: "favorites",
        uid: user.uid
      });
    } else if (window.pageToOpenAfterLogin === "history") {
      this.messages.changePage({
        page: "history",
        uid: user.uid
      });
    } else if (window.pageToOpenAfterLogin === "user-uploads") {
      this.messages.changePage({
        page: "user-uploads",
        uid: user.uid
      });
    }

    let userId = !!this.email ? this.email : user.uid;
    this.tracking.setUserID(userId, user.uid);
    if (this.logSignIn && window.trackLoginUID !== user.uid) {
      window.trackLoginUID = user.uid;
      this.tracking.trackLogin(userId, user.uid);
    }
    this.tracking.saveLocation(user.uid);
  }

  saveDataAnon(user, spotifyUpdateParams, updateProfileParams) {
    if (window.saveDataAnonHasSaved) {
      return;
    }
    window.saveDataAnonHasSaved = true;
    this.db.collection("users").doc(user.uid).update(spotifyUpdateParams).then(() => {
      this.messages.userCreated(true);
    }).catch(e => {
      console.error('Error updating spotifyUpdateParams', e);
    });
    this.db.collection("users").doc(user.uid).ref.get().then(data => {
      if (data.exists) {
        const doc = data.data();
        if (!doc.receivedRandomAvatar) {
          firebase.auth().currentUser.updateProfile(updateProfileParams).then(() => {
            this.toast.create({
              message: "Successfully randomly assigned you an avatar. You can change it in the settings section.",
              duration: 11000,
              position: "top",
              showCloseButton: true
            });
            this.db.collection("users").doc(user.uid).update({
              receivedRandomAvatar: true
            }).catch(e => {
              console.error('login.ts 706', e);
            });
          }).catch(e => {
            console.error('Error updating avatar after creating user', e);
          });
        }
      }
    }).catch(e => {
      console.error('Error retrieving profile data for ' + user.uid, e);
    });
  }

  saveData(user, userData) {
    if (window.saveDataHasSaved) {
      return;
    }
    if (this.spotifyDataReady || this.isNotSpotify) {
      this.db
        .collection("users")
        .doc(user.uid)
        .ref.get()
        .then(doc => {
          if (doc.exists) {
            window.saveDataHasSaved = true;
            this.userData = doc.data();
            this.messages.userCreated(true);
            const missingUsernameData: any = {};
            if (!this.userData.name && !userData.name) {
              missingUsernameData.firstname = true;
            }
            if (!this.userData.displayName && !userData.displayName) {
              missingUsernameData.username = true;
            }
            if (!this.userData.email && !userData.email) {
              missingUsernameData.email = true;
            }
            if (Object.keys(missingUsernameData).length > 0 && !window.lastMissingDataTimeShown && (new Date().getTime() - this.userData.lastMissingDataTime > 86400000)) {
              this.messages.missingUsername(missingUsernameData);
              userData.lastMissingDataTime = new Date().getTime();
              window.lastMissingDataTimeShown = true;
            }
            if (!this.userData.lastVerifyEmailNoticeTime) {
              userData.lastVerifyEmailNoticeTime = 0;
            }
            if (!this.userData.lastMissingDataTime && !window.lastMissingDataTimeShown) {
              userData.lastMissingDataTime = 0;
            }
            if (this.userData.messages) {
              userData.messages = this.userData.messages;
            }
            if (window.spotifyEmailAlertForLoggedInUserShown) {
              userData.messages.spotifyemailalert = true;
            }
            this.db
              .collection("users")
              .doc(user.uid)
              .update(userData).catch(e => {
                console.error('Error updating userData for existing user', e);
              });
          } else {
            window.saveDataHasSaved = true;
            this.userData = userData;
            this.userData.preferences = this.defaultPreferences;
            this.userData.songsUploaded = 0;
            this.userData.accountAge = new Date();
            this.userData.follows = 0;
            this.userData.songsFinished = 0;
            this.userData.favoriteIndex = 0;
            this.userData.lastVerifyEmailNoticeTime = 0;
            this.userData.messages = {
              default: true
            }
            const avatar = this.defaultAvatars[Math.floor(Math.random() * 22)].url;
            firebase.auth().currentUser.updateProfile(<any>{
              photoURL: "https://musicblobs.com" + avatar
            }).then(() => {
              this.toast.create({
                message: "Successfully randomly assigned you an avatar. You can change it in the settings section.",
                duration: 11000,
                position: "top",
                showCloseButton: true
              });
              this.db.collection("users").doc(user.uid).update({
                receivedRandomAvatar: true
              }).catch(e => {
                console.error('Unable to write receivedRandomAvatar');
              });
            }).catch(e => {
              console.error('Error updating avatar after creating user', e);
            });
            this.userData.avatar = "https://musicblobs.com" + avatar;
            const missingUsernameData: any = {};
            if (!this.userData.name && !userData.name) {
              missingUsernameData.firstname = true;
            }
            if (!this.userData.displayName && !userData.displayName) {
              missingUsernameData.username = true;
            }
            if (!this.userData.email && !userData.email) {
              missingUsernameData.email = true;
            }
            if (Object.keys(missingUsernameData).length > 0 && !window.lastMissingDataTimeShown && (new Date().getTime() - this.userData.lastMissingDataTime > 86400000)) {
              this.messages.missingUsername(missingUsernameData);
              userData.lastMissingDataTime = new Date().getTime();
              window.lastMissingDataTimeShown = true;
            }
            if (!this.userData.lastMissingDataTime && !window.lastMissingDataTimeShown) {
              userData.lastMissingDataTime = 0;
            }
            userData.needsReview = true;
            this.db
              .collection("users")
              .doc(user.uid)
              .set(userData)
              .then(() => {
                this.messages.userCreated(true);
              }).catch(e => {
                console.error('Error settings userData for ' + user.uid, e);
              });
          }
        }).catch(e => {
          console.error('Error with saveData retrieveing user profile', e);
        });
    } else {
      setTimeout(() => {
        if (user && userData) {
          this.saveData(user, userData);
        }
      }, 500);
    }
  }

  dismissMessagePermanently(id) {
    let messageUpdate = this.userData.messages;
    messageUpdate.messages[id] = true;
    this.db.collection("users").doc(this.uid).update(messageUpdate).catch(e => {
      console.error('Dismiss permanently error', e);
    });
  }

  get userFirstName() {
    if (this.userData.name) {
      return this.userData.name;
    } else if (this.userData.displayName) {
      return this.userData.displayName;
    } else {
      return 'a loyal fan';
    }
  }

  get userDisplayName() {
    if (this.userData && this.userData.displayName) {
      let displayName = this.userData.displayName;
      if (this.provider === "facebook.com") {
        displayName += " (via Facebook)";
      } else if (this.provider === "google.com") {
        displayName += " (via Google+)";
      } else if (this.provider === "twitter.com") {
        displayName += " (via Twitter)";
      } else if (this.provider === 'phone') {
        displayName += ' (via ' + this.userData.phoneNumber + ')';
      } else if (this.provider === 'password') {
        displayName += " (via " + this.userData.email + ')';
      } else {
        displayName += ' (via Spotify)';
      }
      return displayName;
    } else {
      let displayName = 'a music fanatic';
      if (this.provider === "facebook.com") {
        displayName += " (via Facebook)";
      } else if (this.provider === "google.com") {
        displayName += " (via Google+)";
      } else if (this.provider === "twitter.com") {
        displayName += " (via Twitter)";
      } else if (this.provider === 'phone') {
        displayName += ' (via ' + this.userData.phoneNumber + ')';
      } else if (this.provider === 'password') {
        displayName += " (via " + this.userData.email + ')';
      } else {
        displayName += ' (via Spotify)';
      }
      return displayName;
    }
  }

  loginWithFacebook() {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      let app;
      if (this.platform.is('ios')) {
        app = 'fb://';
      } else if (this.platform.is('android')) {
        app = 'com.facebook.katana';
      }
      this.appAvailability.check(app).then((yes: boolean) => {
        this.facebook
          .login(["email"])
          .then(response => {
            const facebookCredential = firebase.auth.FacebookAuthProvider.credential(
              response.authResponse.accessToken
            );
            this.afAuth.auth
              .signInAndRetrieveDataWithCredential(facebookCredential)
              .then(firebaseResponse => {
                this.handleFirebaseSignInResult(firebaseResponse);
              })
              .catch(error => {
                console.error("Facebook Native signInAndRetrieveDataWithCredential Firebase failure:", error);
              });
          })
          .catch(error => {
            console.error("Facebook Native login error: ", error);
          });
      }, (no: boolean) => {
        localStorage.setItem('redirectResultPending', 'yes');
        this.afAuth.auth.signInWithRedirect(
          new firebase.auth.FacebookAuthProvider()
        ).catch(e => {
          console.error('Error logging into Facebook with redirect (Cordova)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          };
        });
      })
      // CordovaRemove
    }
    // CordovaOnly

    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      if (this.audioPlayer.isMobile) {
        localStorage.setItem('redirectResultPending', 'yes');
        this.afAuth.auth.signInWithRedirect(
          new firebase.auth.FacebookAuthProvider()
        ).catch(e => {
          console.error('Error logging into Facebook with redirect (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          }
        });
      } else {
        this.afAuth.auth.signInWithPopup(
          new firebase.auth.FacebookAuthProvider()
        ).then((result) => {
          this.handleFirebaseSignInResult(result);
        }).catch(e => {
          console.error('Error logging in with Facebook with popup (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          }
        });
      }
      // BrowserRemove
    }
    // BrowserOnly
  }

  loginWithSpotify(url) {
    this.openPopup(url);
  }

  openPopup(url) {
    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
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
      // BrowserRemove
    }
    // BrowserOnly
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      this.iab.create(url, '_blank', window.inAppBrowserOptions);
      // CordovaRemove
    }
    // CordovaOnly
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

  loginWithGoogle() {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      //com.google.android.apps.plus
      let app;
      if (this.platform.is('ios')) {
        app = 'gplus://';
        this.appAvailability.check(app).then((yes: boolean) => {
          this.trySilentGoogleLoginFirst();
        }, (no: boolean) => {
          this.openGoogleSignInWithNewUserAgent();
        });
      } else if (this.platform.is('android')) {
        this.trySilentGoogleLoginFirst();
      }
      // CordovaRemove
    }
    // CordovaOnly

    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      if (this.audioPlayer.isMobile) {
        localStorage.setItem('redirectResultPending', 'yes');
        this.afAuth.auth.signInWithRedirect(
          new firebase.auth.GoogleAuthProvider()
        ).catch(e => {
          console.error('Error signing in with redirect for Google (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          };
        });
      } else {
        this.afAuth.auth.signInWithPopup(
          new firebase.auth.GoogleAuthProvider()
        ).then((result) => {
          this.handleFirebaseSignInResult(result);
        }).catch(e => {
          console.error('Error signing in with Google popup (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          };
        });
      }
      // BrowserRemove
    }
    // BrowserOnly
  }

  handleFirebaseSignInResult(result) {
    if (result.credential.providerId === "google.com") {
      this.db.collection("users").doc(result.user.uid).collection("oauth").doc("google").set({
        accessToken: result.credential.accessToken,
        idToken: result.credential.idToken,
        retrievedAt: new Date()
      }).catch(e => {
        console.error('login.ts 1085', e);
      });
      this.db.collection("users").doc(result.user.uid).collection("profiles").doc("google").set(result.additionalUserInfo.profile).catch(e => {
        console.error('login.ts 1088', e);
      });
    } else if (result.credential.providerId === "twitter.com") {
      this.db.collection("users").doc(result.user.uid).collection("oauth").doc("twitter").set({
        accessToken: result.credential.accessToken,
        secret: result.credential.secret,
        retrievedAt: new Date()
      }).catch(e => {
        console.error('login.ts 1096', e);
      });
      this.db.collection("users").doc(result.user.uid).collection("profiles").doc("twitter").set(Object.assign({ username: result.additionalUserInfo.username }, result.additionalUserInfo.profile)).catch(e => {
        console.error('login.ts 1099', e);
      });
    } else if (result.credential.providerId === "facebook.com") {
      this.db.collection("users").doc(result.user.uid).collection("oauth").doc("facebook").set({
        accessToken: result.credential.accessToken,
        retrievedAt: new Date()
      }).catch(e => {
        console.error('login.ts 1106', e);
      });
      this.db.collection("users").doc(result.user.uid).collection("profiles").doc("facebook").set(result.additionalUserInfo.profile).catch(e => { console.error('Error saving Facebook data', e); });
    }
  }
  // CordovaOnly
  openGoogleSignInWithNewUserAgent() {
    UserAgent.set('Music Blobs Google Sign-In');
    window.uaSpoof = true;
    setTimeout(() => {
      localStorage.setItem('redirectResultPending', 'yes');
      this.afAuth.auth.signInWithRedirect(
        new firebase.auth.GoogleAuthProvider()
      ).then((result) => {
        UserAgent.reset();
        this.handleFirebaseSignInResult(result);
      }).catch(e => {
        console.error('Error logging in with redirect openGoogleSignInWithNewAgent', e);
        if (e.message) {
          this.toast.create({
            message: e.message
          });
        }
      });
    }, 240);
  }
  // CordovaOnly
  // CordovaOnly
  trySilentGoogleLoginFirst() {
    this.googlePlus
      .trySilentLogin({
        webClientId:
          "103214312989-p757li7v21buc5ffoe2ggijujtlg0ujj.apps.googleusercontent.com",
        offline: true
      })
      .then(response => {
        const googleCredential = firebase.auth.GoogleAuthProvider.credential(
          response.idToken
        );
        this.afAuth.auth
          .signInAndRetrieveDataWithCredential(googleCredential)
          .then(firebaseResponse => {
            this.handleFirebaseSignInResult(firebaseResponse);
          })
          .catch(error => {
            console.error("Firebase signInAndRetrieveDataWithCredential failure for Google Native silent login: ", error);
            if (error.message) {
              this.toast.create({
                message: error.message
              });
            }
          });
      })
      .catch(error => {
        if (error === 4) {
          this.googlePlus
            .login({
              webClientId:
                "103214312989-p757li7v21buc5ffoe2ggijujtlg0ujj.apps.googleusercontent.com",
              offline: true
            })
            .then(response => {
              const googleCredential = firebase.auth.GoogleAuthProvider.credential(
                response.idToken
              );
              this.afAuth.auth
                .signInAndRetrieveDataWithCredential(googleCredential)
                .then(firebaseResponse => {
                  this.handleFirebaseSignInResult(firebaseResponse);
                })
                .catch(error => {
                  console.error("Firebase signInAndRetrieveDataWithCredential failure for Google Native non-silent login", error);
                  if (error.message) {
                    this.toast.create({
                      message: error.message
                    });
                  }
                });
            })
            .catch(e => {
              console.error('Tried silent login and then normal login with error:', e);
              this.openGoogleSignInWithNewUserAgent();
            });
        } else {
          console.error("Google Plus Native Error: ", error);
          if (error.message) {
            this.toast.create({
              message: error.message
            });
          }
        }
      });
  }
  // CordovaOnly

  loginWithTwitter() {
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      let app;
      if (this.platform.is('ios')) {
        app = 'twitter://';
      } else if (this.platform.is('android')) {
        app = 'com.twitter.android';
      }
      this.appAvailability.check(app).then((yes: boolean) => {
        this.twitter
          .login()
          .then(response => {
            console.log('Twitter Native login response', response);
            const twitterCredential = firebase.auth.TwitterAuthProvider.credential(
              response.token,
              response.secret
            );
            this.afAuth.auth
              .signInAndRetrieveDataWithCredential(twitterCredential)
              .then(firebaseResponse => {
                this.handleFirebaseSignInResult(firebaseResponse);
              })
              .catch(error => {
                console.error("Firebase signInAndRetrieveDataWithCredential failure for Twitter", error);
                if (error.message) {
                  this.toast.create({
                    message: error.message
                  });
                }
              });
          })
          .catch(error => {
            console.error("Native Twitter login error", error);
            if (error.message) {
              this.toast.create({
                message: error.message
              });
            }
          });
      }, (no: boolean) => {
        localStorage.setItem('redirectResultPending', 'yes');
        this.afAuth.auth.signInWithRedirect(
          new firebase.auth.TwitterAuthProvider()
        ).catch(e => {
          console.error('Twitter login with redirect error', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          }
        });
      });
      // CordovaRemove
    }
    // CordovaOnly

    // BrowserOnly
    // BrowserRemove
    if (!window.cordova) {
      if (this.audioPlayer.isMobile) {
        localStorage.setItem('redirectResultPending', 'yes');
        this.afAuth.auth.signInWithRedirect(
          new firebase.auth.TwitterAuthProvider()
        ).catch(e => {
          console.error('Twitter login with redirect error (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          }
        });
      } else {
        this.afAuth.auth.signInWithPopup(
          new firebase.auth.TwitterAuthProvider()
        ).then((result) => {
          this.handleFirebaseSignInResult(result);
        }).catch(e => {
          console.error('Twitter login with popup error (Web)', e);
          if (e.message) {
            this.toast.create({
              message: e.message
            });
          }
        });
      }
      // BrowserRemove
    }
    // BrowserOnly
  }

  logout() {
    this.tracking.trackLogout(!!this.email ? this.email : this.uid, this.uid);
    this.tracking.setUserID("", "");
    this.afAuth.auth.signOut().then(() => {
      this.userTag = false;
      this.signedIn = false;
      this.messages.updateLoginMenu();
      firebase
        .auth()
        .signInAnonymously()
        .then(() => {
          this.messages.historyReady(true);
        })
        .catch(function (error) {
          console.error("Error logging in anonymously: ", error);
        });
    });
    this.toast.create({
      message: "Logged out",
      duration: 4300,
      position: "top",
      showCloseButton: true
    });
    window.lastProviderUID = '';
  }

  ngDoCheck() {

  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
    if (this.userData$) this.userData$.unsubscribe();
    if (this.trackFinished$) this.trackFinished$.unsubscribe();
    if (this.spotifyData$) this.spotifyData$.unsubscribe();
    if (this.forceGetUser$) this.forceGetUser$.unsubscribe();
    if (this.userDataAnon$) this.userDataAnon$.unsubscribe();
  }
}
