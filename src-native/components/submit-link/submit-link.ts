import { Component, Input, Renderer, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import firebase from "firebase/app";
import "firebase/storage";
import "firebase/auth";
import { AngularFireAuth } from "@angular/fire/auth";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import * as firebaseEncode from "firebase-encode";
import { AngularFirestore } from '@angular/fire/firestore';

import { MessagesProvider } from "../../providers/messages/messages";
import { PushProvider } from "../../providers/push/push";
import { ToastProvider } from "../../providers/toast/toast";
import { LoginProvider } from "../../providers/login/login";
import { ErrorTitles, ErrorMessagesMini } from "../../constants/validation";
import { CHANNELS } from "../../constants/channels";

declare let window;
declare let $;

@Component({
  selector: 'submit-link',
  templateUrl: 'submit-link.html'
})
export class SubmitLinkComponent implements OnInit, OnDestroy {
  @Input("fadeIn") fadeIn;
  @Input("submitLinkData") submitLinkData;
  submitLinkSection = 'submit';
  isMP3: boolean = false;
  isMobile: boolean = false;
  checkedCount: number = 0;
  croppieReady: boolean = window.croppieReady;
  localAlbumArtName: string;
  albumArtMiniMessages = [];
  miniMessages = [];
  croppieDone: boolean = false;
  imageLoaded: boolean = false;
  validImageType: boolean = false;
  validImageSize: boolean = false;
  albumArtReady: boolean = false;
  croppieInitialized: boolean = false;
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
  };
  validationMessages = {
    'title': {
      'required': 'Title is required.',
      'minlength': 'Title must be at least 2 characters long.',
      'maxlength': 'Title cannot be more than 80 characters long.'
    },
    'artist': {
      'required': 'Artist is required.',
      'minlength': 'Artist name must be at least 2 characters long.',
      'maxlength': 'Artist name cannot be more than 50 characters long.'
    },
    'link': {
      'required': 'A link is required.',
      'minlength': 'The link must be at least 8 characters long.',
      'maxlength': 'The link cannot be more than 1400 characters long.',
      'pattern': 'The link must either be an MP3 (ending with .mp3), a SoundCloud link in the format "https://soundcloud.com/artist/title", or a HypeM link in the format "https://hypem.com/track/id/title".'
    }
  };
  linkForm;
  metaForm;
  storage;
  auth$;
  user;
  httpOptions;
  uploadStatus;
  isUploading: boolean = false;
  uploadProgress = 0;
  currentUser;
  uid;
  metadata: {
    cacheControl:
    "public, max-age=31536000"
  };
  formErrors = {
    'title': '',
    'artist': '',
    'link': ''
  };
  errorTitles = ErrorTitles;

  errorMessagesMini = ErrorMessagesMini;

  constructor(
    private messages: MessagesProvider,
    public formBuilder: FormBuilder,
    private renderer: Renderer,
    private http: HttpClient,
    private afAuth: AngularFireAuth,
    private authProvider: LoginProvider,
    private pushNotifications: PushProvider,
    private toast: ToastProvider,
    private db: AngularFirestore
  ) {
    this.init();
  }

  async submitLink() {
    if (this.httpOptions && !this.isMP3 && this.linkForm.valid && !this.isUploading) {
      this.uploadStatus = "Saving to Catalog";
      this.isUploading = true;
      this.currentUser = await this.authProvider.forceGetUser();
      this.uid = this.currentUser.uid;
      let genres = [];
      for (const preference of Object.keys(this.preferences)) {
        if (this.preferences[preference] === true) {
          genres.push(preference);
        }
      }
      const postData = {
        link: this.linkForm.value.link,
        id: 'link-' + new Date().getTime(),
        justlink: true,
        genres: genres
      }
      this.http
        .post('https://musicblobs.com/api/submit/link', postData, this.httpOptions)
        .subscribe(data => {
          this.uploadStatus = 'Saving User Information';
          const userUploadInfo = {
            id: postData.id,
            isAvailable: false,
            timeUploaded: new Date(),
            lastUpdated: new Date(),
            deleted: false,
            submitLink: true,
            submitLinkOnly: true,
            submitLinkTime: new Date()
          }
          this.db.collection("users").doc(this.uid).collection("submits").doc(postData.id).set(userUploadInfo).then(() => {
            this.isUploading = false;
            $("#email-login-background").click();
            this.pushNotifications.subscribeToTopic('link-submitter');
            this.toast.create({
              message: "Congratulations! You just submitted a track. Keep on using Music Blobs and you'll see the track if it performs well.",
              duration: 11000,
              position: "top",
              showCloseButton: true
            });
          }).catch(e => {
            this.isUploading = false;
            this.miniMessages.push({
              title: 'Failed to Save Link to Your Collection',
              text: 'There was an error associating the link with your account. This error has been reported.',
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Could not save information to users links collection (linkonly)', e);
          });
        }, error => {
          this.miniMessages.push({
            title: 'Failed to Add Link to Catalog',
            text: 'There was an error adding the link to our catalog. This error has been reported.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          this.isUploading = false;
          console.error('Error adding link to catalog', error);
        });
    } else if (this.httpOptions && this.isMP3 && this.linkForm.valid && this.metaForm.valid && !this.isUploading && this.validImageSize && this.croppieDone && this.validImageType) {
      this.uploadStatus = 'Uploading Album Art';
      this.isUploading = true;
      this.uploadProgress = 0;
      this.currentUser = await this.authProvider.forceGetUser();
      this.uid = this.currentUser.uid;
      this.miniMessages = [];
      let albumArtUrl;
      const fileid = firebaseEncode.encode(this.metaForm.value.title + '-' + this.metaForm.value.artist + '-' + new Date().getTime());
      $('#croppie').croppie('result', {
        type: 'blob',
        size: { width: 500, height: 500 },
        format: 'jpeg'
      }).then(response => {
        const uploadAlbumArtTask = this.storage.child('users/' + this.uid + '/linkalbumart/' + fileid + '.jpg').put(response, this.metadata);
        uploadAlbumArtTask.on('state_changed', (snapshot) => {
          this.uploadProgress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        }, (e) => {
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.miniMessages.push({
              title: this.errorTitles[errorCode],
              text: 'Error uploading album art: ' + this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.miniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: 'Error uploading album art: ' + this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Error uploading album art on submit link', e);
          }
          this.isUploading = false;
        }, () => {
          uploadAlbumArtTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
            albumArtUrl = downloadURL;
            this.uploadProgress = 0;
            this.uploadStatus = 'Saving to Catalog';
            let genres = [];
            for (const preference of Object.keys(this.preferences)) {
              if (this.preferences[preference] === true) {
                genres.push(preference);
              }
            }
            const trackInfo = {
              id: fileid,
              title: this.metaForm.value.title,
              artist: this.metaForm.value.artist,
              art: albumArtUrl,
              link: this.linkForm.value.link,
              genres: genres
            }
            if (this.httpOptions) {
              this.http
                .post('https://musicblobs.com/api/submit/link', trackInfo, this.httpOptions)
                .subscribe(data => {
                  this.uploadStatus = 'Saving User Information';
                  const userUploadInfo = {
                    id: fileid,
                    isAvailable: false,
                    timeUploaded: new Date(),
                    lastUpdated: new Date(),
                    deleted: false,
                    submitLink: true,
                    submitLinkTime: new Date()
                  }
                  this.db.collection("users").doc(this.uid).collection("submits").doc(fileid).set(userUploadInfo).then(() => {
                    this.isUploading = false;
                    $("#email-login-background").click();
                    this.pushNotifications.subscribeToTopic('link-submitter');
                    this.toast.create({
                      message: "Congratulations! You just submitted a track. Keep on using Music Blobs and you'll see the track if our editors approve it.",
                      duration: 11000,
                      position: "top",
                      showCloseButton: true
                    });
                  }).catch(e => {
                    this.isUploading = false;
                    this.miniMessages.push({
                      title: 'Failed to Save Link to Your Collection',
                      text: 'There was an error associating the upload with your account. This error has been reported.',
                      icon: 'alert',
                      iconBackgroundColor: '#f53d3d'
                    });
                    console.error('Could not save information to users links collection', e);
                  });
                }, error => {
                  this.miniMessages.push({
                    title: 'Failed to Add Link to Catalog',
                    text: 'There was an error adding the link to our catalog. This error has been reported.',
                    icon: 'alert',
                    iconBackgroundColor: '#f53d3d'
                  });
                  this.isUploading = false;
                  console.error('Error adding link to catalog', error);
                });
            } else {
              this.miniMessages.push({
                title: 'Something Was Not Ready Yet',
                text: 'Try again in a couple seconds or if that doesn\'t work refresh the page.',
                icon: 'alert',
                iconBackgroundColor: '#f53d3d'
              });
              console.error('Failed to upload track because httpOptions were not ready.');
            }
          });
        });
      });
    } else {
      this.toast.create({
        message: "Something wasn't ready. Try again in a few seconds or refresh the page and try again."
      });
    }
  }

  getTitleFromSlug(slug) {
    for (const channel of CHANNELS.LIST) {
      if (channel.slug === slug) {
        return channel.chart;
      }
    }
  }

  ngOnInit() {
    if (this.preferences.hasOwnProperty(this.submitLinkData)) {
      this.preferences[this.submitLinkData] = true;
      this.checkedCount++;
    }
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
      this.user = user;
      firebase
        .auth()
        .currentUser.getIdToken()
        .then(token => {
          this.httpOptions = {
            headers: new HttpHeaders({
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            })
          };
        });
    }, err => {
      console.error('submit-link.ts 354', err);
    });
  }

  init() {
    this.isMobile = window.isProbablyMobile || !!window.cordova;
    this.linkForm = this.formBuilder.group({
      link: ['', Validators.compose([Validators.required, Validators.pattern(/(^https:\/\/soundcloud.com\/.*\/.*|^https:\/\/hypem.com\/track\/.*\/.*|.*\.mp3$)/), Validators.minLength(8), Validators.maxLength(1400)])]
    });
    this.onValueChanged(this.linkForm);
    this.linkForm.valueChanges.subscribe(data => this.onValueChanged(this.linkForm, data));
    this.metaForm = this.formBuilder.group({
      title: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(80)])],
      artist: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(50)])]
    });
    this.onValueChanged(this.metaForm);
    this.metaForm.valueChanges.subscribe(data => this.onValueChanged(this.metaForm, data));
  }

  openUploader() {
    this.closeModal();
    setTimeout(() => {
      this.messages.uploadTrack();
    }, 800);
  }

  onValueChanged(form, data?: any) {
    if (!form) return;
    for (const field in this.formErrors) {
      this.formErrors[field] = '';
      const control = form.get(field);
      if (control && control.dirty && !control.valid && control.value !== 'undefined') {
        const messages = this.validationMessages[field];
        for (const key in control.errors) {
          this.formErrors[field] += messages[key] + ' ';
        }
      }
    }
  }

  preferenceChange() {
    this.checkedCount = 0;
    for (const preference of Object.keys(this.preferences)) {
      if (this.preferences[preference] === true) {
        this.checkedCount++;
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

  updateEntry(entryKey) {
    if (this.linkForm.value.link.slice(-4) === '.mp3') {
      this.isMP3 = true;
    } else {
      this.isMP3 = false;
    }
    setTimeout(() => {
      this.linkForm.controls[entryKey].updateValueAndValidity();
    }, 0);
  }

  updateEntryMeta(entryKey) {
    setTimeout(() => {
      this.metaForm.controls[entryKey].updateValueAndValidity();
    }, 0);
  }

  removeAlbumArtMiniMessage(value, index) {
    if (value === true) {
      this.albumArtMiniMessages.splice(index, 1);
    }
  }

  removeMiniMessage(value, index) {
    if (value === true) {
      this.miniMessages.splice(index, 1);
    }
  }

  onBlur(entryKey) {
    if (this.linkForm.controls[entryKey]) {
      this.linkForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.linkForm.controls[entryKey]);
    }
  }

  onBlurMeta(entryKey) {
    if (this.metaForm.controls[entryKey]) {
      this.metaForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.metaForm.controls[entryKey]);
    }
  }

  closeModal() {
    $('#email-login-background').click();
  }

  artUpload($event) {
    if (!$event || !$event.target || !$event.target.files || !$event.target.files[0]) {
      console.error('artUpload error', $event);
      return;
    }
    this.albumArtMiniMessages = [];
    window.albumArtImage = new Image();
    const file: File = $event.target.files[0];
    const fileNameTest = file.name.slice(-4);
    const fileNameTestTwo = file.name.slice(-5);
    if (fileNameTest === '.jpg' || fileNameTest === '.png' || fileNameTestTwo === '.jpeg') {
      //
    } else {
      this.albumArtMiniMessages.push({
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
      const imageReader: FileReader = new FileReader();
      imageReader.onloadend = (loadEvent: any) => {
        this.imageLoaded = true;
        window.albumArtImage.src = loadEvent.target.result;
        if (loadEvent.target.result.substring(0, 'data:image/jpeg;base64'.length) === 'data:image/jpeg;base64' || loadEvent.target.result.substring(0, 'data:image/png;base64'.length) === 'data:image/png;base64') {
          this.validImageType = true;
          this.albumArtMiniMessages = [];
          if (imageHeight < 500 || imageWidth < 500) {
            this.validImageSize = false;
            this.localAlbumArtName = null;
            this.albumArtMiniMessages.push({
              title: 'Image Resolution Too Low',
              text: 'The image you uploaded does not meet our quality standards. Please upload another image that is 500px x 500px or larger.',
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.validImageSize = true;
            this.localAlbumArtName = file.name;
          }
        } else {
          this.validImageType = false;
          this.albumArtMiniMessages.push({
            title: 'Invalid File Type',
            text: 'The file you uploaded is invalid. Try uploading another .jpg or .png album art image.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          this.localAlbumArtName = null;
        }
        this.albumArtReady = true;
        if (this.validImageType && this.validImageSize) {
          if (!this.croppieInitialized) {
            $('#croppie').croppie({
              viewport: {
                width: 300,
                height: 300
              },
              boundary: {
                width: $('.croppie #email-login-body > div').width(),
                height: 400
              }
            });
            this.croppieInitialized = true;
          }
          $('#croppie').croppie('bind', {
            url: window.albumArtImage.src
          }).then(response => {
            this.croppieDone = true;
          }).catch(error => {
            console.error(error);
          });
        }
      };
      imageReader.readAsDataURL(file);
    };
    imageSizer.src = _URL.createObjectURL(file);
  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }

}
