import { Component, Input, OnDestroy, OnInit, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import firebase from "firebase/app";
import "firebase/auth";
import "firebase/storage";
import { AngularFirestore } from '@angular/fire/firestore';
import { AngularFireAuth } from "@angular/fire/auth";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import * as firebaseEncode from "firebase-encode";

import { LoginProvider } from "../../providers/login/login";
import { ToastProvider } from "../../providers/toast/toast";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { MessagesProvider } from "../../providers/messages/messages";
import { ValidateIDNotTaken } from "../../validators/async-music-id";
import { ErrorTitles, ErrorMessagesMini } from "../../constants/validation";
import { PushProvider } from "../../providers/push/push";

declare let $;
declare let window;

@Component({
  selector: 'upload-track',
  templateUrl: 'upload-track.html'
})
export class UploadTrackComponent implements OnInit, OnDestroy {
  @Input("fadeIn") fadeIn;
  @ViewChild("titleInput") titleInput;
  albumArtReady: boolean = false;
  avatarSection = 'cropper';
  auth$;
  checkedCount: number = 0;
  croppieReady: boolean = window.croppieReady;
  uploadButtonReady = false;
  storage;
  uid;
  currentUser;
  imageLoaded: boolean = false;
  isUploading: boolean = false;
  uploadForm;
  user;
  croppieDone: boolean = false;
  croppieInitialized: boolean = false;
  uploadSourceDone: boolean = false;
  validImageType: boolean = false;
  validSrcType: boolean = false;
  validSrcSize: boolean = false;
  validImageSize: boolean = false;
  localSrcName: string;
  localAlbumArtName: string;
  albumArtMiniMessages = [];
  srcMiniMessages = [];
  uploadMiniMessages = [];
  titleStatus: string = 'INVALID';
  artistStatus: string = 'INVALID';
  uploadProgress = 0;
  httpOptions;
  uploadStatus;
  metadata: {
    cacheControl:
    "public, max-age=31536000"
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
    }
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
  };
  isMobile: boolean = false;

  errorTitles = ErrorTitles;

  errorMessagesMini = ErrorMessagesMini;

  formErrors = {
    'title': '',
    'artist': ''
  };

  constructor(
    private authProvider: LoginProvider,
    private messages: MessagesProvider,
    private http: HttpClient,
    public db: AngularFirestore,
    private afAuth: AngularFireAuth,
    public renderer: Renderer,
    public toast: ToastProvider,
    public formBuilder: FormBuilder,
    public asyncValidator: AsyncValidatorProvider,
    private pushNotifications: PushProvider
  ) {
    this.init()
  }

  init() {
    this.isMobile = window.isProbablyMobile || !!window.cordova;
    this.uploadForm = this.formBuilder.group({
      title: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(80)]), ValidateIDNotTaken.createValidator(this.asyncValidator)],
      artist: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(50)]), ValidateIDNotTaken.createValidator(this.asyncValidator)]
    });
    this.onValueChanged(this.uploadForm);
    this.uploadForm.valueChanges.subscribe(data => this.onValueChanged(this.uploadForm, data));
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
      console.error('upload-track.ts 160', err);
    });
    setTimeout(() => {
      if (window.shouldAutoFocusOnInputs) this.titleInput.setFocus();
    }, 333);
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
          if (key !== 'idTaken') {
            this.formErrors[field] += messages[key] + ' ';
          }
        }
      }
    }
  }

  onBlur(entryKey) {
    if (this.uploadForm.controls[entryKey]) {
      this.uploadForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.uploadForm.controls[entryKey]);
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
    if (entryKey === 'title') {
      window.validateUploadTitle = this.uploadForm.value.title;
    }
    if (entryKey === 'artist') {
      window.validateUploadArtist = this.uploadForm.value.artist;
    }
    setTimeout(() => {
      this.uploadForm.controls[entryKey].updateValueAndValidity();
    }, 0);
  }

  idAvailableStatus() {
    const status = this.uploadForm.get('title').status;
    const otherStatus = this.uploadForm.get('artist').status;
    if (this.uploadForm.get('artist').value === '' && this.uploadForm.get('title').value === '') {
      return 'A song title and artist name is required.';
    } else if (this.uploadForm.get('title').value === '') {
      return 'A song title is required.';
    } else if (this.uploadForm.get('artist').value === '') {
      return 'An artist name is required.';
    }
    if (status === 'VALID' && otherStatus === 'VALID') {
      return 'Good. The current title and artist combination has not already been uploaded.';
    } else if (status === 'PENDING' || otherStatus === 'PENDING') {
      return 'Please wait for validation to complete. Checking title/artist availability...';
    } else if (status === 'INVALID' || otherStatus === 'INVALID') {
      if (this.uploadForm.value.title !== '') {
        return 'The current title and artist combination is not available.';
      } else {
        return '';
      }
    } else {
      return '';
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

  removeAlbumArtMiniMessage(value, index) {
    if (value === true) {
      this.albumArtMiniMessages.splice(index, 1);
    }
  }

  removeSrcMiniMessage(value, index) {
    if (value === true) {
      this.srcMiniMessages.splice(index, 1);
    }
  }

  removeUploadMiniMessage(value, index) {
    if (value === true) {
      this.uploadMiniMessages.splice(index, 1);
    }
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

  srcUpload($event) {
    if (!$event || !$event.target || !$event.target.files || !$event.target.files[0]) {
      console.error('artUpload error', $event);
      return;
    }
    this.srcMiniMessages = [];
    window.srcUploadFile = new Blob();
    const file: File = $event.target.files[0];
    const fileNameTest = file.name.slice(-4);
    if (fileNameTest === '.mp3') {
      //
    } else {
      this.srcMiniMessages.push({
        title: 'Incorrect File Extension',
        text: 'The MP3 source you select must have a file extension of .mp3 (in lowercase).',
        icon: 'alert',
        iconBackgroundColor: '#f53d3d'
      });
      return;
    }
    const srcReader: FileReader = new FileReader();
    srcReader.onloadend = (loadEvent: any) => {
      window.srcUploadFile.src = loadEvent.target.result;
      if (loadEvent.target.result.substring(0, 'data:audio/mp3;base64'.length) === 'data:audio/mp3;base64') {
        this.validSrcType = true;
        if (file.size / 1024 / 1024 > 50) {
          this.validSrcSize = false;
          this.srcMiniMessages.push({
            title: 'File Size is Too Large',
            text: 'Sorry, we currently only support files that are smaller than 14MB.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          this.localSrcName = null;
        } else {
          this.validSrcSize = true;
          this.localSrcName = file.name;
        }
      } else {
        this.validSrcSize = false;
        this.validSrcType = false;
        this.localSrcName = null;
        this.srcMiniMessages.push({
          title: 'Invalid File Type',
          text: 'The file you uploaded is invalid. Try uploading a .mp3 file for the audio source.',
          icon: 'alert',
          iconBackgroundColor: '#f53d3d'
        });
      }
      this.albumArtReady = true;
    };
    srcReader.readAsDataURL(file);
  }

  ngOnInit() {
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
  }

  closeModal() {
    $('#email-login-background').click();
  }

  changePage(page) {
    $("#email-login-background").click();
    setTimeout(() => {
      this.messages.changePage({
        page: page
      });
    }, 667);
  }

  openSubmitLink() {
    this.closeModal();
    setTimeout(() => {
      this.messages.openSubmitLink();
    }, 800);
  }

  async uploadTrack() {
    this.uploadStatus = 'Uploading Album Art';
    this.isUploading = true;
    this.uploadProgress = 0;
    this.currentUser = await this.authProvider.forceGetUser();
    this.uid = this.currentUser.uid;
    this.uploadMiniMessages = [];
    let albumArtUrl, srcUrl;
    const fileid = firebaseEncode.encode(this.uploadForm.value.title + '-' + this.uploadForm.value.artist);
    $('#croppie').croppie('result', {
      type: 'blob',
      size: { width: 500, height: 500 },
      format: 'jpeg'
    }).then(response => {
      const uploadAlbumArtTask = this.storage.child('users/' + this.uid + '/originalalbumart/' + fileid + '.jpg').put(response, this.metadata);
      uploadAlbumArtTask.on('state_changed', (snapshot) => {
        this.uploadProgress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      }, (e) => {
        const errorCode = e.code;
        if (this.errorTitles.hasOwnProperty(errorCode)) {
          this.uploadMiniMessages.push({
            title: this.errorTitles[errorCode],
            text: 'Error uploading album art: ' + this.errorMessagesMini[errorCode],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else {
          this.uploadMiniMessages.push({
            title: this.errorTitles['unknown-error'],
            text: 'Error uploading album art: ' + this.errorMessagesMini['unknown-error'],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          console.error('Error uploading album art', e);
        }
        this.isUploading = false;
      }, () => {
        uploadAlbumArtTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
          albumArtUrl = downloadURL;
          this.uploadProgress = 0;
          this.uploadStatus = 'Uploading MP3';
          const uploadSourceTask = this.storage.child('users/' + this.uid + '/originalsonguploads/' + fileid + '.mp3').putString(window.srcUploadFile.src, 'data_url', this.metadata);
          uploadSourceTask.on('state_changed', (snapshot) => {
            this.uploadProgress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          }, (e) => {
            const errorCode = e.code;
            if (this.errorTitles.hasOwnProperty(errorCode)) {
              this.uploadMiniMessages.push({
                title: this.errorTitles[errorCode],
                text: 'Error uploading MP3: ' + this.errorMessagesMini[errorCode],
                icon: 'alert',
                iconBackgroundColor: '#f53d3d'
              });
            } else {
              this.uploadMiniMessages.push({
                title: this.errorTitles['unknown-error'],
                text: 'Error uploading MP3: ' + this.errorMessagesMini['unknown-error'],
                icon: 'alert',
                iconBackgroundColor: '#f53d3d'
              });
              console.error('Error uploading MP3 source', e);
            }
            this.isUploading = false;
          }, () => {
            uploadSourceTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
              srcUrl = downloadURL;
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
                title: this.uploadForm.value.title,
                artist: this.uploadForm.value.artist,
                art: albumArtUrl,
                src: srcUrl,
                genres: genres,
                uid: this.uid
              }
              if (this.httpOptions) {
                this.http
                  .post('https://musicblobs.com/api/uploadtrack', trackInfo, this.httpOptions)
                  .subscribe(data => {
                    this.uploadStatus = 'Saving User Information';
                    const userUploadInfo = {
                      id: fileid,
                      isAvailable: true,
                      timeUploaded: new Date(),
                      lastUpdated: new Date(),
                      deleted: false
                    }
                    this.db.collection("users").doc(this.uid).collection("uploads").doc(fileid).set(userUploadInfo).then(() => {
                      this.isUploading = false;
                      $("#email-login-background").click();
                      this.pushNotifications.subscribeToTopic('uploader');
                      this.toast.create({
                        message: "Congratulations! You just successfully uploaded a track. In a few minutes you will be able to see it on your Uploads page and the User Uploads page.",
                        duration: 11000,
                        position: "top",
                        showCloseButton: true
                      });
                    }).catch(e => {
                      const errorCode = e.code;
                      if (this.errorTitles.hasOwnProperty(errorCode)) {
                        this.uploadMiniMessages.push({
                          title: this.errorTitles[errorCode],
                          text: 'Error updating user\'s uploads: ' + this.errorMessagesMini[errorCode],
                          icon: 'alert',
                          iconBackgroundColor: '#f53d3d'
                        });
                      } else {
                        this.uploadMiniMessages.push({
                          title: this.errorTitles['unknown-error'],
                          text: 'Error updating user\'s uploads: ' + this.errorMessagesMini['unknown-error'],
                          icon: 'alert',
                          iconBackgroundColor: '#f53d3d'
                        });
                        console.error('Error updating user\'s uploads', e);
                      }
                      this.isUploading = false;
                    });
                  }, error => {
                    this.uploadMiniMessages.push({
                      title: 'Failed to Add Track to Catalog',
                      text: 'There was an error adding the track to our catalog. This error has been reported and will be investigated.',
                      icon: 'alert',
                      iconBackgroundColor: '#f53d3d'
                    });
                    this.isUploading = false;
                    console.error('Error adding track to catalog', error);
                  });
              } else {
                console.error('Failed to upload track because httpOptions were not ready.');
              }
            });
          });
        });
      });
    });

  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }

  ngDoCheck() {
    const titleStatus = this.uploadForm.get('title').status;
    const artistStatus = this.uploadForm.get('artist').status;
    if (titleStatus !== this.titleStatus) {
      this.onBlur('title');
    }
    if (artistStatus !== this.artistStatus) {
      this.onBlur('artist');
    }
    this.titleStatus = titleStatus;
    this.artistStatus = artistStatus;
  }

}
