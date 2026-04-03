
import { take } from 'rxjs/operators';
import { ChangeDetectorRef, Component, Input, OnInit, Renderer } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { DomSanitizer } from "@angular/platform-browser";
import { AngularFirestore } from '@angular/fire/firestore';
import "rxjs/add/operator/take";
import { Chart } from "chart.js";
import { AlertController, Platform } from "ionic-angular";
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import firebase from "firebase/app";
import "firebase/storage";
import "firebase/auth";

// CordovaOnly
import { DeviceFeedback } from '@ionic-native/device-feedback';
import { AppAvailability } from "@ionic-native/app-availability";
// CordovaOnly

import { MessagesProvider } from "../../providers/messages/messages";
import { ToastProvider } from "../../providers/toast/toast";
import { ErrorTitles, ErrorMessagesMini } from "../../constants/validation";
import { CHANNELS, CHANNELTABLE } from "../../constants/channels";
import { LoginProvider } from "../../providers/login/login";
import { VizLoaderProvider } from "../../providers/viz-loader/viz-loader";

declare let window;
declare let $;

@Component({
  selector: "song-meta",
  templateUrl: "song-meta.html"
})
export class SongMetaComponent implements OnInit {
  @Input("fadeIn") fadeIn;
  @Input("track") track;
  formErrors = {
    'title': '',
    'artist': ''
  };
  songMetaSection = "details";
  chart;
  lines;
  charts = [];
  isChart: boolean = false;
  chartReady: boolean = false;
  embedCode;
  embedSrc;
  hasEditPermission: boolean = false;
  hasDeletePermission: boolean = false;
  userData;
  hidden;
  editorActive: boolean = false;
  isUserUpload: boolean = false;
  replacingAlbumArt: boolean = false;
  replacingSrc: boolean = false;
  savingEdits: boolean = false;
  newSrcFileName: string = '';
  newAlbumArtFileName: string = '';
  fullUrl: string = '';
  checkedCount: number = 0;
  editorButtonStatus: string = 'Save Changes';
  preferenceHasChanged: boolean = false;
  hasUploadedNewAlbumArt: boolean = false;
  hasUploadedNewSrc: boolean = false;
  albumArtMiniMessages = [];
  uploadMiniMessages = [];
  srcMiniMessages = [];
  imageLoaded: boolean = false;
  validImageType: boolean = false;
  validImageSize: boolean = false;
  localAlbumArtName = null;
  albumArtReady: boolean = false;
  croppieInitialized: boolean = false;
  croppieDone: boolean = false;
  croppieReady: boolean = false;
  validSrcType: boolean = false;
  validSrcSize: boolean = false;
  localSrcName = null;
  uploadProgress = 0;
  currentUser;
  uid;
  titleStatus;
  artistStatus;
  storage;
  uploadForm;
  httpOptions;
  debugLogged: boolean = false;
  showEmbedWarning: boolean = false;
  allUploadsChecked: boolean = false;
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
  metadata: {
    cacheControl:
    "public, max-age=31536000"
  };
  errorTitles = ErrorTitles;

  errorMessagesMini = ErrorMessagesMini;
  isMobile: boolean = false;

  constructor(
    public db: AngularFirestore,
    public sanitizer: DomSanitizer,
    public toast: ToastProvider,
    private authProvider: LoginProvider,
    // CordovaOnly
    private feedback: DeviceFeedback,
    private platform: Platform,
    private appAvailability: AppAvailability,
    // CordovaOnly
    private cd: ChangeDetectorRef,
    public renderer: Renderer,
    public formBuilder: FormBuilder,
    private alert: AlertController,
    private messages: MessagesProvider,
    private http: HttpClient,
    private trackLoader: VizLoaderProvider
  ) {
    this.isMobile = window.isProbablyMobile || !!window.cordova;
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

  newDate(date) {
    return new Date(date);
  }

  openVendor(link, isSoundCloud = false) {
    // CordovaOnly
    if (!!window.cordova) {
      if (isSoundCloud) {
        let app;
        if (this.platform.is('ios')) {
          app = 'soundcloud://';
        } else if (this.platform.is('android')) {
          app = 'com.soundcloud.android';
        }
        this.appAvailability.check(app).then((yes: boolean) => {
          if (link.nativeLink) {
            window.openSystem(link.nativeLink, "_system");
          } else {
            window.open(link.soundcloud);
          }
        }, (no: boolean) => {
          window.open(link.soundcloud)
        });
      } else {
        window.open(link);
      }
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      if (isSoundCloud) {
        window.open(link.soundcloud, "_blank");
      } else {
        window.open(link, "_blank");
      }
    }
    // BrowserOnly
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
    this.updateEntry(entryKey);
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

  preferenceChange() {
    this.checkedCount = 0;
    this.preferenceHasChanged = true;
    for (const preference of Object.keys(this.preferences)) {
      if (this.preferences[preference] === true) {
        if (preference !== 'all-music') {
          this.checkedCount++;
        }
      }
    }
  }

  closeModal() {
    $('#email-login-background').click();
  }

  getDate(thing) {
    if (typeof thing === "string") {
      return new Date(thing);
    } else {
      return thing.toDate();
    }
  }

  ngOnInit() {
    this.showEmbedWarning = this.track.lastEditedArt && (new Date().getTime() - this.track.lastEditedArt.toDate().getTime()) < 3600000 * 24;
    this.allUploadsChecked = this.track.on['Uploads - All Uploads'];
    this.hidden = !this.track.available;
    this.isUserUpload = this.track.isUpload;
    this.uploadForm = this.formBuilder.group({
      title: [this.track.title, Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(80)])],
      artist: [this.track.artist, Validators.compose([Validators.minLength(2), Validators.maxLength(50)])]
    });
    this.onValueChanged(this.uploadForm);
    this.uploadForm.valueChanges.subscribe(data => this.onValueChanged(this.uploadForm, data));
    this.storage = firebase.storage().ref();
    this.editorButtonStatus = "Save Changes";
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
    this.embedSrc = this.sanitizer.bypassSecurityTrustResourceUrl(
      "https://embed.musicblobs.com/embed/?id=" +
      encodeURIComponent(this.track.fileid) +
      "&artist=" +
      encodeURIComponent(this.track.artist) +
      "&title=" +
      encodeURIComponent(this.track.title)
    );
    this.embedCode =
      '<iframe src="' +
      "https://embed.musicblobs.com/embed/?id=" +
      encodeURIComponent(this.track.fileid) +
      "&artist=" +
      encodeURIComponent(this.track.artist) +
      "&title=" +
      encodeURIComponent(this.track.title) +
      '" frameborder="0" style="width:100%;height:100%;min-height:624px;"></iframe>';
    this.fullUrl = "https://musicblobs.com/visualizer/" + encodeURIComponent(this.track.id);
  }

  renderChart() {
    if (!this.track.id) {
      return;
    }
    if (this.chartReady) {
      setTimeout(() => {
        this.chart = new Chart("canvas", {
          type: "scatter",
          height: 370,
          data: {
            datasets: this.lines
          },
          options: {
            maintainAspectRatio: false,
            legend: {
              display: true,
              labels: {
                text: "Charts " + this.track.title + " Was Seen On",
                fontFamily: "'Montserrat'"
              }
            },
            scales: {
              yAxes: [
                {
                  scaleLabel: {
                    display: true,
                    labelString: "Rank on Chart",
                    fontFamily: "'Montserrat'",
                    fontStyle: "bold",
                    fontSize: 16
                  },
                  ticks: {
                    reverse: true,
                    min: 1,
                    max: this.track.service === "HypeM" ? 20 : 50
                  }
                }
              ],
              xAxes: [
                {
                  type: "time",
                  distribution: "linear",
                  maxTicksLimit: 24,
                  scaleLabel: {
                    display: true,
                    labelString: "Time Seen",
                    fontFamily: "'Montserrat'",
                    fontStyle: "bold",
                    fontSize: 16
                  },
                  ticks: {
                    maxTicksLimit: 20,
                    autoSkip: true
                  },
                  time: {
                    displayFormats: {
                      day: "MMM D"
                    },
                    stepSize: 1,
                    tooltipFormat: "MMM D hA",
                    unit: "day"
                  }
                }
              ]
            }
          },
          defaults: {
            global: {
              defaultFontFamily: "'Montserrat'"
            }
          }
        });
      }, 333);
    } else {
      this.db
        .collection("music")
        .doc(this.track.id)
        .collection("rankHistory")
        .snapshotChanges().pipe(
          take(1))
        .subscribe((snaps: any) => {
          const data = snaps.map(snap => {
            const time = new Date(parseInt(snap.payload.doc.id));
            return {
              time: time,
              ...snap.payload.doc.data()
            };
          });
          this.charts = [];
          this.lines = {};
          for (const point of data) {
            if (this.charts.indexOf(point.chart === -1)) {
              this.charts.push(point.chart);
            }
            if (!this.lines[point.chart]) {
              this.lines[point.chart] = {
                label:
                  point.chart === "Popular"
                    ? "HypeM's Top 50 Most Popular Songs"
                    : "Top 50 " + point.chart + " on SoundCloud",
                showLine: true,
                fill: false,
                backgroundColor: CHANNELTABLE[point.chart].color.primary,
                data: []
              };
            }
            this.lines[point.chart].data.push({
              x: point.time,
              y: point.rank
            });
          }
          const keys = Object.keys(this.lines);
          let tempArray = [];
          for (var i = 0; i < keys.length; i++) {
            tempArray.push(this.lines[keys[i]]);
          }
          this.lines = tempArray;
          for (var j = 0; j < this.lines.length; j++) {
            let lineData = this.lines[j].data;
            let dataIndexToRemove = [];
            for (var k = 0; k < lineData.length - 1; k++) {
              if (lineData[k].y === lineData[k + 1].y) {
                dataIndexToRemove.unshift(k + 1);
              }
            }
            for (const index of dataIndexToRemove) {
              lineData.splice(index, 1);
            }
            this.lines[j].data = lineData;
          }
          this.chartReady = true;
          this.chart = new Chart("canvas", {
            height: 370,
            type: "scatter",
            data: {
              datasets: this.lines
            },
            options: {
              maintainAspectRatio: false,
              legend: {
                display: true,
                labels: {
                  text: "Charts " + this.track.title + " Was Seen On",
                  fontFamily: "'Montserrat'"
                }
              },
              scales: {
                yAxes: [
                  {
                    scaleLabel: {
                      display: true,
                      labelString: "Rank on Chart",
                      fontFamily: "'Montserrat'",
                      fontStyle: "bold",
                      fontSize: 16
                    },
                    ticks: {
                      reverse: true,
                      min: 1,
                      max: 50
                    }
                  }
                ],
                xAxes: [
                  {
                    type: "time",
                    distribution: "linear",
                    maxTicksLimit: 24,
                    scaleLabel: {
                      display: true,
                      labelString: "Time Seen",
                      fontFamily: "'Montserrat'",
                      fontStyle: "bold",
                      fontSize: 16
                    },
                    ticks: {
                      maxTicksLimit: 20,
                      autoSkip: true
                    },
                    time: {
                      displayFormats: {
                        day: "MMM D"
                      },
                      stepSize: 1,
                      tooltipFormat: "MMM D hA",
                      unit: "day"
                    }
                  }
                ]
              }
            },
            defaults: {
              global: {
                defaultFontFamily: "'Montserrat'"
              }
            }
          });
        }, err => {
          console.error('song-meta.ts 523', err);
        });
    }
  }

  alertCopySuccess() {
    // CordovaOnly
    if (!!window.cordova && this.platform.is('android')) {
      this.feedback.haptic(1);
    }
    // CordovaOnly
    this.toast.create({
      message: "The track embed code was copied to your clipboard.",
      duration: 11000,
      position: "top",
      showCloseButton: true
    });
  }

  alertSuccess(message) {
    // CordovaOnly
    if (!!window.cordova && this.platform.is('android')) {
      this.feedback.haptic(1);
    }
    // CordovaOnly
    this.toast.create({
      message: message,
      duration: 11000,
      position: "top",
      showCloseButton: true
    });
  }

  getGenres() {
    let genres = [];
    const keys = Object.keys(this.track.on);
    const charts = this.track.on;
    for (var i = 0; i < keys.length; i++) {
      if (charts[keys[i]]) {
        const genre = keys[i].substring(keys[i].indexOf(" - ") + 3);
        genres.push(genre);
      }
    }
    return genres;
  }

  getArt() {
    if (this.track.lastEditedArt && (new Date().getTime() - this.track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (this.track.artcors !== "" && this.track.artcors) {
        return this.track.artcors;
      } else {
        return "/assets/images/placeholder.png";
      }
    }
    let version = 26;
    if (this.track.lastEditedArt) {
      version = this.track.lastEditedArt.toDate().getTime();
    }
    if (this.track && this.track.artcors !== "" && this.track.artcors) {
      if (window.webpSupported) {
        return (
          "https://hd-art-webp.musicblobs.com/" +
          this.track.fileid +
          ".webp?v=" + version
        );
      } else {
        return (
          "https://hd-art.musicblobs.com/" +
          this.track.fileid +
          ".jpg?v=" + version
        );
      }
    }
  }

  soundCloudIsSoundCloud() {
    if (this.track.soundcloud && this.track.soundcloud.substring(0, 'https://soundcloud.com'.length) === 'https://soundcloud.com') {
      return true;
    } else {
      return false;
    }
  }

  segmentChanged(event) {
    if (event.value === "chart") {
      this.isChart = true;
      this.renderChart();
    } else {
      this.isChart = false;
    }
    if (event.value === "details") {
      if (this.replacingAlbumArt) {
        setTimeout(() => {
          $('#croppie').croppie({
            viewport: {
              width: 200,
              height: 200
            },
            boundary: {
              width: $('.croppie #email-login-body > div').width(),
              height: 240
            }
          });
          $('#croppie').croppie('bind', {
            url: window.albumArtImage.src
          }).then(response => {
            this.croppieDone = true;
          }).catch(error => {
            console.error(error);
          });
        }, 500);
      }
    }
  }

  openStream(url) {
    // CordovaOnly
    if (!!window.cordova) {
      window.openSystem(url, "_system");
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      window.open(url, "_blank");
    }
    // BrowserOnly
  }

  openVisualizer() {
    this.trackLoader.loadTrackWithTrack(this.track).then(() => {
      this.messages.changePage({
        page: "visualizer",
        song: this.track.id
      });
      $('#email-login-background').click();
    });
  }

  openPostURL(url) {
    // CordovaOnly
    if (!!window.cordova) {
      if (url.substring(0, 'https://soundcloud.com'.length) === 'https://soundcloud.com') {
        window.openLink(this.track);
      } else {
        window.openLink(url, false);
      }
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      window.open(url, "_blank");
    }
    // BrowserOnly
  }

  getGenreLink(genre) {
    if (genre === "All Uploads") {
      return "https://musicblobs.com/uploads";
    } else if (genre === "Popular") {
      return "https://musicblobs.com/chart/hypem/popular";
    } else {
      return "https://musicblobs.com/chart/soundcloud/" + CHANNELTABLE[genre].slug;
    }
  }

  openGenreLink(genre) {
    $('#email-login-background').click();
    if (genre === "All Uploads") {
      this.messages.changePage({
        page: "uploads"
      });
    } else if (genre === "Popular") {
      this.messages.changePage({
        page: "chart",
        service: "hypem",
        slug: "popular"
      });
    } else {
      this.messages.changePage({
        page: "chart",
        service: "soundcloud",
        slug: CHANNELTABLE[genre].slug
      });
    }
  }

  async toggleEditMode() {
    let hasFailure = false;
    if (this.editorActive) {
      // Save changes
      this.savingEdits = true;
      if (this.track.title !== this.uploadForm.value.title) {
        this.editorButtonStatus = 'Saving New Title';
        await this.db.collection("music").doc(this.track.id).update({
          title: this.uploadForm.value.title,
          lastEdited: new Date()
        }).catch(e => {
          this.savingEdits = false;
          this.editorButtonStatus = 'Save Changes';
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.uploadMiniMessages.push({
              title: this.errorTitles[errorCode],
              text: 'Error saving title: ' + this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.uploadMiniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: 'Error saving title: ' + this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Error updating song title', e);
          }
          hasFailure = true;
        });
      }
      if (this.track.artist !== this.uploadForm.value.artist) {
        this.editorButtonStatus = 'Saving New Artist Name';
        await this.db.collection("music").doc(this.track.id).update({
          artist: this.uploadForm.value.artist,
          lastEdited: new Date()
        }).catch(e => {
          this.savingEdits = false;
          this.editorButtonStatus = 'Save Changes';
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.uploadMiniMessages.push({
              title: this.errorTitles[errorCode],
              text: 'Error saving artist name: ' + this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.uploadMiniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: 'Error saving artist name: ' + this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Error updating artist name', e);
          }
          hasFailure = true;
        });
      }
      if (this.preferenceHasChanged) {
        this.editorButtonStatus = 'Saving New Genres';
        let on = {};
        if (this.isUserUpload) {
          for (const preference of Object.keys(this.preferences)) {
            if (this.preferences[preference]) {
              for (const channel of CHANNELS.LIST) {
                if (channel.slug === preference) {
                  on['Uploads - ' + channel.chart] = true;
                }
              }
            }
          }
          if (this.allUploadsChecked) {
            on['Uploads - All Uploads'] = true;
          }
          for (const originalGenre of Object.keys(this.track.on)) {
            if (this.track.on[originalGenre] && (originalGenre.substring(0, 10) === 'SoundCloud' || originalGenre.substring(0, 5) === 'HypeM')) {
              on[originalGenre] = true;
            }
          }
        } else {
          for (const preference of Object.keys(this.preferences)) {
            if (this.preferences[preference]) {
              for (const channel of CHANNELS.LIST) {
                if (channel.slug === preference) {
                  on[channel.service + ' - ' + channel.chart] = true;
                }
              }
            }
          }
        }
        let chart;
        for (const preference of Object.keys(this.preferences)) {
          if (this.preferences[preference]) {
            for (const channel of CHANNELS.LIST) {
              if (channel.slug === preference) {
                chart = channel.chart;
              }
            }
          }
        }
        await this.db.collection("music").doc(this.track.id).update({
          chart: chart,
          on: on,
          lastEdited: new Date()
        }).catch(e => {
          this.savingEdits = false;
          this.editorButtonStatus = 'Save Changes';
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.uploadMiniMessages.push({
              title: this.errorTitles[errorCode],
              text: 'Error saving genres: ' + this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.uploadMiniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: 'Error saving genres: ' + this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Error updating genres', e);
          }
          hasFailure = true;
        });
      }
      if (this.replacingSrc && this.replacingAlbumArt) {
        this.uploadSrcAndArt();
      } else if (this.replacingSrc) {
        this.uploadSrc();
      } else if (this.replacingAlbumArt) {
        this.uploadArt();
      } else {
        this.editorActive = false;
        this.savingEdits = false;
        if (!hasFailure) {
          let alert = this.alert.create({
            title: "Successfully Updated Track",
            message:
              "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
            buttons: [
              {
                text: "Refresh Page",
                handler: () => {
                  window.location.reload(false);
                }
              },
              {
                text: "No Thanks",
                role: 'cancel',
                handler: () => {
                  //
                }
              }
            ]
          });
          alert.present();
        }
      }
    } else {
      this.uploadForm.value.title = this.track.title;
      this.uploadForm.value.artist = this.track.artist;
      for (const genre of this.getGenres()) {
        for (const channel of CHANNELS.LIST) {
          if (genre === channel.chart) {
            this.preferences[channel.slug] = true;
            if (genre !== 'all-music') {
              this.checkedCount++;
            }
          }
        }
      }
      setTimeout(() => {
        this.preferenceHasChanged = false;
        this.hasUploadedNewAlbumArt = false;
        this.hasUploadedNewSrc = false;
        this.editorButtonStatus = 'Save Changes';
        this.cd.detectChanges();
      }, 0);
      this.editorActive = true;
    }
  }

  async uploadSrcAndArt() {
    this.editorButtonStatus = 'Uploading Album Art';
    this.uploadProgress = 0;
    this.currentUser = await this.authProvider.forceGetUser();
    this.uid = this.currentUser.uid;
    this.uploadMiniMessages = [];
    let albumArtUrl, srcUrl;
    const fileid = decodeURIComponent(this.track.fileid);
    $('#croppie').croppie('result', {
      type: 'blob',
      size: { width: 500, height: 500 },
      format: 'jpeg'
    }).then(response => {
      const uploadAlbumArtTask = this.storage.child('users/' + this.uid + '/albumart/' + fileid + '.jpg').put(response, this.metadata);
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
        this.savingEdits = false;
        this.editorButtonStatus = 'Save Changes';
        this.replacingAlbumArt = false;
      }, () => {
        uploadAlbumArtTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
          albumArtUrl = downloadURL;
          this.uploadProgress = 0;
          this.editorButtonStatus = 'Uploading MP3';
          const uploadSourceTask = this.storage.child('users/' + this.uid + '/songuploads/' + fileid + '.mp3').putString(window.srcUploadFile.src, 'data_url', this.metadata);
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
            this.savingEdits = false;
            this.editorButtonStatus = 'Save Changes';
          }, () => {
            uploadSourceTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
              srcUrl = downloadURL;
              this.uploadProgress = 0;
              this.editorButtonStatus = 'Saving to Catalog';
              this.db.collection("music").doc(this.track.id).update({
                art: albumArtUrl,
                artcors: albumArtUrl,
                srccors: srcUrl,
                lastEditedSrc: new Date(),
                lastEdited: new Date(),
                lastEditedArt: new Date()
              }).then(() => {
                this.editorButtonStatus = 'Saving User Information';
                const userUploadInfo = {
                  lastUpdated: new Date()
                }
                if (this.hasDeletePermission) {
                  this.savingEdits = false;
                  this.editorActive = false;
                  this.editorButtonStatus = 'Save Changes';
                  this.replacingAlbumArt = false;
                  let alert = this.alert.create({
                    title: "Successfully Updated Track",
                    message:
                      "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
                    buttons: [
                      {
                        text: "Refresh Page",
                        handler: () => {
                          window.location.reload(false);
                        }
                      },
                      {
                        text: "No Thanks",
                        role: 'cancel',
                        handler: () => {
                          //
                        }
                      }
                    ]
                  });
                  alert.present();
                } else {
                  this.db.collection("users").doc(this.uid).collection("uploads").doc(fileid).update(userUploadInfo).then(() => {
                    this.savingEdits = false;
                    this.editorActive = false;
                    this.editorButtonStatus = 'Save Changes';
                    this.replacingAlbumArt = false;
                    let alert = this.alert.create({
                      title: "Successfully Updated Track",
                      message:
                        "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
                      buttons: [
                        {
                          text: "Refresh Page",
                          handler: () => {
                            window.location.reload(false);
                          }
                        },
                        {
                          text: "No Thanks",
                          role: 'cancel',
                          handler: () => {
                            //
                          }
                        }
                      ]
                    });
                    alert.present();
                  }).catch(e => {
                    const errorCode = e.code;
                    if (this.errorTitles.hasOwnProperty(errorCode)) {
                      this.uploadMiniMessages.push({
                        title: this.errorTitles[errorCode],
                        text: 'Error updating user uploads information: ' + this.errorMessagesMini[errorCode],
                        icon: 'alert',
                        iconBackgroundColor: '#f53d3d'
                      });
                    } else {
                      this.uploadMiniMessages.push({
                        title: this.errorTitles['unknown-error'],
                        text: 'Error updating user uploads information: ' + this.errorMessagesMini['unknown-error'],
                        icon: 'alert',
                        iconBackgroundColor: '#f53d3d'
                      });
                      console.error('Error updating user uploads information', e);
                    }
                    this.savingEdits = false;
                    this.editorButtonStatus = 'Save Changes';
                    this.replacingAlbumArt = false;
                  });
                }
              }).catch(e => {
                const errorCode = e.code;
                if (this.errorTitles.hasOwnProperty(errorCode)) {
                  this.uploadMiniMessages.push({
                    title: this.errorTitles[errorCode],
                    text: 'Error updating the catalog: ' + this.errorMessagesMini[errorCode],
                    icon: 'alert',
                    iconBackgroundColor: '#f53d3d'
                  });
                } else {
                  this.uploadMiniMessages.push({
                    title: this.errorTitles['unknown-error'],
                    text: 'Error updating the catalog: ' + this.errorMessagesMini['unknown-error'],
                    icon: 'alert',
                    iconBackgroundColor: '#f53d3d'
                  });
                  console.error('Error updating the catalog', e);
                }
                this.savingEdits = false;
                this.editorButtonStatus = 'Save Changes';
                this.replacingAlbumArt = false;
              });
            });
          });
        });
      });
    });
  }

  async uploadArt() {
    this.editorButtonStatus = 'Uploading Album Art';
    this.uploadProgress = 0;
    this.currentUser = await this.authProvider.forceGetUser();
    this.uid = this.currentUser.uid;
    this.uploadMiniMessages = [];
    let albumArtUrl;
    const fileid = decodeURIComponent(this.track.fileid);
    $('#croppie').croppie('result', {
      type: 'blob',
      size: { width: 500, height: 500 },
      format: 'jpeg'
    }).then(response => {
      const uploadAlbumArtTask = this.storage.child('users/' + this.uid + '/albumart/' + fileid + '.jpg').put(response, this.metadata);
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
        this.savingEdits = false;
        this.editorButtonStatus = 'Save Changes';
        this.replacingAlbumArt = false;
      }, () => {
        uploadAlbumArtTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
          albumArtUrl = downloadURL;
          this.uploadProgress = 0;
          this.editorButtonStatus = 'Saving to Catalog';
          this.db.collection("music").doc(this.track.id).update({
            art: albumArtUrl,
            artcors: albumArtUrl,
            lastEdited: new Date(),
            lastEditedArt: new Date()
          }).then(() => {
            this.editorButtonStatus = 'Saving User Information';
            const userUploadInfo = {
              lastUpdated: new Date()
            }
            if (this.hasDeletePermission) {
              this.savingEdits = false;
              this.editorActive = false;
              this.editorButtonStatus = 'Save Changes';
              this.replacingAlbumArt = false;
              let alert = this.alert.create({
                title: "Successfully Updated Track",
                message:
                  "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
                buttons: [
                  {
                    text: "Refresh Page",
                    handler: () => {
                      window.location.reload(false);
                    }
                  },
                  {
                    text: "No Thanks",
                    role: 'cancel',
                    handler: () => {
                      //
                    }
                  }
                ]
              });
              alert.present();
            } else {
              this.db.collection("users").doc(this.uid).collection("uploads").doc(fileid).update(userUploadInfo).then(() => {
                this.savingEdits = false;
                this.editorActive = false;
                this.editorButtonStatus = 'Save Changes';
                this.replacingAlbumArt = false;
                let alert = this.alert.create({
                  title: "Successfully Updated Track",
                  message:
                    "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
                  buttons: [
                    {
                      text: "Refresh Page",
                      handler: () => {
                        window.location.reload(false);
                      }
                    },
                    {
                      text: "No Thanks",
                      role: 'cancel',
                      handler: () => {
                        //
                      }
                    }
                  ]
                });
                alert.present();
              }).catch(e => {
                const errorCode = e.code;
                if (this.errorTitles.hasOwnProperty(errorCode)) {
                  this.uploadMiniMessages.push({
                    title: this.errorTitles[errorCode],
                    text: 'Error updating user uploads information: ' + this.errorMessagesMini[errorCode],
                    icon: 'alert',
                    iconBackgroundColor: '#f53d3d'
                  });
                } else {
                  this.uploadMiniMessages.push({
                    title: this.errorTitles['unknown-error'],
                    text: 'Error updating user uploads information: ' + this.errorMessagesMini['unknown-error'],
                    icon: 'alert',
                    iconBackgroundColor: '#f53d3d'
                  });
                  console.error('Error updating user uploads information', e);
                }
                this.savingEdits = false;
                this.editorButtonStatus = 'Save Changes';
                this.replacingAlbumArt = false;
              });
            }
          }).catch(e => {
            const errorCode = e.code;
            if (this.errorTitles.hasOwnProperty(errorCode)) {
              this.uploadMiniMessages.push({
                title: this.errorTitles[errorCode],
                text: 'Error updating the catalog: ' + this.errorMessagesMini[errorCode],
                icon: 'alert',
                iconBackgroundColor: '#f53d3d'
              });
            } else {
              this.uploadMiniMessages.push({
                title: this.errorTitles['unknown-error'],
                text: 'Error updating the catalog: ' + this.errorMessagesMini['unknown-error'],
                icon: 'alert',
                iconBackgroundColor: '#f53d3d'
              });
              console.error('Error uploading MP3 source', e);
            }
            this.savingEdits = false;
            this.editorButtonStatus = 'Save Changes';
            this.replacingAlbumArt = false;
          });
        });
      });
    });
  }

  async uploadSrc() {
    this.uploadProgress = 0;
    this.currentUser = await this.authProvider.forceGetUser();
    this.uid = this.currentUser.uid;
    this.uploadMiniMessages = [];
    let srcUrl;
    const fileid = decodeURIComponent(this.track.fileid);
    this.editorButtonStatus = 'Uploading MP3';
    const uploadSourceTask = this.storage.child('users/' + this.uid + '/songuploads/' + fileid + '.mp3').putString(window.srcUploadFile.src, 'data_url', this.metadata);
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
      this.savingEdits = false;
      this.editorButtonStatus = 'Save Changes';
      this.replacingAlbumArt = false;
    }, () => {
      uploadSourceTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
        srcUrl = downloadURL;
        this.uploadProgress = 0;
        this.editorButtonStatus = 'Saving to Catalog';
        this.db.collection("music").doc(this.track.id).update({
          srccors: srcUrl,
          lastEdited: new Date(),
          lastEditedSrc: new Date()
        }).then(() => {
          this.editorButtonStatus = 'Saving User Information';
          const userUploadInfo = {
            lastUpdated: new Date()
          }
          if (this.hasDeletePermission) {
            this.editorActive = false;
            this.savingEdits = false;
            this.editorButtonStatus = 'Save Changes';
            let alert = this.alert.create({
              title: "Successfully Updated Track",
              message:
                "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
              buttons: [
                {
                  text: "Refresh Page",
                  handler: () => {
                    window.location.reload(false);
                  }
                },
                {
                  text: "No Thanks",
                  role: 'cancel',
                  handler: () => {
                    //
                  }
                }
              ]
            });
            alert.present();
          } else {
            this.db.collection("users").doc(this.uid).collection("uploads").doc(fileid).update(userUploadInfo).then(() => {
              this.editorActive = false;
              this.savingEdits = false;
              this.editorButtonStatus = 'Save Changes';
              let alert = this.alert.create({
                title: "Successfully Updated Track",
                message:
                  "The track was successfully updated. Refresh the page to verify that the catalog was updated.",
                buttons: [
                  {
                    text: "Refresh Page",
                    handler: () => {
                      window.location.reload(false);
                    }
                  },
                  {
                    text: "No Thanks",
                    role: 'cancel',
                    handler: () => {
                      //
                    }
                  }
                ]
              });
              alert.present();
            }).catch(e => {
              const errorCode = e.code;
              if (this.errorTitles.hasOwnProperty(errorCode)) {
                this.uploadMiniMessages.push({
                  title: this.errorTitles[errorCode],
                  text: 'Error updating user uploads information: ' + this.errorMessagesMini[errorCode],
                  icon: 'alert',
                  iconBackgroundColor: '#f53d3d'
                });
              } else {
                this.uploadMiniMessages.push({
                  title: this.errorTitles['unknown-error'],
                  text: 'Error updating user uploads information: ' + this.errorMessagesMini['unknown-error'],
                  icon: 'alert',
                  iconBackgroundColor: '#f53d3d'
                });
                console.error('Error updating user uploads information', e);
              }
              this.savingEdits = false;
              this.editorButtonStatus = 'Save Changes';
              this.replacingAlbumArt = false;
            });
          }
        }).catch(e => {
          const errorCode = e.code;
          if (this.errorTitles.hasOwnProperty(errorCode)) {
            this.uploadMiniMessages.push({
              title: this.errorTitles[errorCode],
              text: 'Error updating the catalog: ' + this.errorMessagesMini[errorCode],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
          } else {
            this.uploadMiniMessages.push({
              title: this.errorTitles['unknown-error'],
              text: 'Error updating the catalog: ' + this.errorMessagesMini['unknown-error'],
              icon: 'alert',
              iconBackgroundColor: '#f53d3d'
            });
            console.error('Error uploading MP3 source', e);
          }
          this.savingEdits = false;
          this.editorButtonStatus = 'Save Changes';
          this.replacingAlbumArt = false;
        });
      });
    });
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
        if (file.size / 1024 / 1024 > 14) {
          this.validSrcSize = false;
          this.srcMiniMessages.push({
            title: 'File Size is Too Large',
            text: 'Sorry, we currently only support files that are smaller than 14MB.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          this.localSrcName = null;
        } else {
          this.replacingSrc = true;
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
            this.replacingAlbumArt = false;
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
          this.replacingAlbumArt = false;
        }
        this.albumArtReady = true;
        if (this.validImageType && this.validImageSize) {
          if (!this.croppieInitialized) {
            this.replacingAlbumArt = true;
            $('#croppie').croppie({
              viewport: {
                width: 200,
                height: 200
              },
              boundary: {
                width: $('.croppie #email-login-body > div').width(),
                height: 240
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

  removeFromSearch(id) {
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
        this.http
          .post('https://musicblobs.com/api/catalog/remove', { id: id }, this.httpOptions)
          .subscribe((data: any) => {
            console.log('Successfully removed song with ID ' + id + ' from catalog.');
          }, e => {
            console.error('Error removing song with ID ' + id + ' from catalog.', e);
          });
      });
  }

  addToSearch(id) {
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
        this.http
          .post('https://musicblobs.com/api/catalog/add', { id: id }, this.httpOptions)
          .subscribe((data: any) => {
            console.log('Successfully added song with ID ' + id + ' to the catalog.');
          }, e => {
            console.error('Error adding song with ID ' + id + ' to the catalog.', e);
          });
      });
  }

  hideFromCatalog() {
    if (this.hidden) {
      this.db.collection("music").doc(this.track.id).update({
        available: true
      }).then(() => {
        this.hidden = false;
        try {
          this.addToSearch(this.track.id);
        } catch (e) {
          console.error('Failed to add song with ID ' + this.track.id + ' back to search catalog', e);
        }
        let alert = this.alert.create({
          title: "Track Added Back to Catalog",
          message:
            "This track has been successfully added back to our catalog. Refresh the page to see the changes.",
          buttons: [
            {
              text: "Refresh Page",
              handler: () => {
                window.location.reload(false);
              }
            }
          ]
        });
        alert.present();
      }).catch(e => {
        const errorCode = e.code;
        if (this.errorTitles.hasOwnProperty(errorCode)) {
          this.uploadMiniMessages.push({
            title: this.errorTitles[errorCode],
            text: 'Error removing track from catalog: ' + this.errorMessagesMini[errorCode],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else {
          this.uploadMiniMessages.push({
            title: this.errorTitles['unknown-error'],
            text: 'Error removing track from catalog: ' + this.errorMessagesMini['unknown-error'],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          console.error('Error removing track from catalog', e);
        }
      });
    } else {
      try {
        this.removeFromSearch(this.track.id);
      } catch (e) {
        console.error('Failed to remove song with ID ' + this.track.id + ' from search catalog', e);
      }
      this.db.collection("music").doc(this.track.id).update({
        available: false
      }).then(() => {
        this.hidden = true;
        let alert = this.alert.create({
          title: "Track Removed from Catalog",
          message:
            "This track has been successfully hidden from our catalog. It will remain temporarily available to users who already added it to their favorites, have the song in their play history, and also on your Uploads page. If you need this song permanently deleted immediately then please contact help@musicblobs.com. Refresh the page to verify your changes.",
          buttons: [
            {
              text: "Refresh Page",
              handler: () => {
                window.location.reload(false);
              }
            }
          ]
        });
        alert.present();
      }).catch(e => {
        const errorCode = e.code;
        if (this.errorTitles.hasOwnProperty(errorCode)) {
          this.uploadMiniMessages.push({
            title: this.errorTitles[errorCode],
            text: 'Error removing track from catalog: ' + this.errorMessagesMini[errorCode],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else {
          this.uploadMiniMessages.push({
            title: this.errorTitles['unknown-error'],
            text: 'Error removing track from catalog: ' + this.errorMessagesMini['unknown-error'],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          console.error('Error removing track from catalog', e);
        }
      });
    }
  }

  deleteTrack() {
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
        this.http
          .post('https://musicblobs.com/api/delete', { id: this.track.id }, this.httpOptions)
          .subscribe((data: any) => {
            console.log('Successfully deleted song with ID ' + this.track.id + ' from catalog.');
            let alert = this.alert.create({
              title: "Track Deleted",
              message:
                "This track has been successfully deleted from our catalog. The song has been wiped from our servers - copies of the song may still exist in intermediate caches. Refresh the page to verify your changes.",
              buttons: [
                {
                  text: "Refresh Page",
                  handler: () => {
                    window.location.reload(false);
                  }
                }
              ]
            });
            alert.present();
          }, e => {
            let alert = this.alert.create({
              title: "Failed to Delete Track",
              message:
                "There was an error deleteing the track. Check the console for more details.",
              buttons: [
                {
                  text: "Refresh Page",
                  handler: () => {
                    window.location.reload(false);
                  }
                }
              ]
            });
            alert.present();
            console.error('Error deleteing song with ID ' + this.track.id + ' from catalog.', e);
          });
      });
  }

  cancelEdit() {
    this.uploadForm.value.title = this.track.title;
    this.uploadForm.value.artist = this.track.artist;
    for (const genre of this.getGenres()) {
      for (const channel of CHANNELS.LIST) {
        if (genre === channel.chart) {
          this.preferences[channel.slug] = true;
          if (genre !== 'all-music') {
            this.checkedCount++;
          }
        }
      }
    }
    window.albumArtImage = null;
    window.srcUploadFile = null;
    this.replacingAlbumArt = false;
    this.localSrcName = null;
    $('#croppie').croppie('destroy');
    setTimeout(() => {
      this.editorActive = false;
    }, 0);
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

  ngDoCheck() {
    if (this.authProvider.userData.documentsOwned) {
      this.hasDeletePermission = this.authProvider.userData.isAdmin;
      if (!this.debugLogged && this.hasDeletePermission) {
        console.info(this.track);
        this.debugLogged = true;
      }
      this.hasEditPermission = this.authProvider.userData.isEditor || this.authProvider.userData.documentsOwned[this.track.id];
    } else {
      this.hasDeletePermission = this.authProvider.userData.isAdmin;
      if (!this.debugLogged && this.hasDeletePermission) {
        console.info(this.track);
        this.debugLogged = true;
      }
      this.hasEditPermission = this.authProvider.userData.isEditor;
    }
  }
}
