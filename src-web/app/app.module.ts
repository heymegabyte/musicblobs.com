import { BrowserModule } from "@angular/platform-browser";
import { ErrorHandler, Injectable, Injector, NgModule } from "@angular/core";
import { HttpModule } from "@angular/http";
import { HttpClientModule } from "@angular/common/http";
import { IonicApp, IonicErrorHandler, IonicModule } from "ionic-angular";
import { Pro } from "@ionic/pro";
import { DragulaModule } from 'ng2-dragula';
import { ToastCmp } from "ionic-angular";
ToastCmp.prototype.ionViewDidEnter = function () { };

declare let window;

Pro.init("42d87643", {
  appVersion: "1.4.3"
});

@Injectable()
export class MusicBlobsErrorClass implements ErrorHandler {
  ionicErrorHandler: IonicErrorHandler;

  constructor(injector: Injector) {
    try {
      this.ionicErrorHandler = injector.get(IonicErrorHandler);
    } catch (e) {
      // Unable to get the IonicErrorHandler provider, ensure
      // IonicErrorHandler has been added to the providers list below
      console.error("Something went wrong with the IonicErrorHandler", e);
    }
  }

  handleError(err: any): void {
    Pro.monitoring.handleNewError(err);
    // Remove this if you want to disable Ionic's auto exception handling
    // in development mode.
    this.ionicErrorHandler && this.ionicErrorHandler.handleError(err);
    if (err.toString().substring(0, 23) === "URIError: URI malformed") {
      localStorage.setItem("hardFail", err);
      alert('A terminal error has occurred. Music Blobs will attempt to fix the issue by reloading the app.');
      window.location = window.location.reload(true);
    }
  }
}

import {
  IonicAudioModule,
  defaultAudioProviderFactory
} from "../audio/ionic-audio.module";

import { AngularFireModule } from "@angular/fire";
import { AngularFirestoreModule } from "@angular/fire/firestore";
import { AngularFireAuthModule } from "@angular/fire/auth";

export const firebaseConfig = {
  apiKey: "AIzaSyCki70PKXOKif7Rj8yVeQamIFgWjd_-4t4",
  authDomain: "music-blobs.firebaseapp.com",
  databaseURL: "https://music-blobs.firebaseio.com",
  projectId: "music-blobs",
  storageBucket: "music-blobs.appspot.com",
  messagingSenderId: "103214312989"
};

import { MyApp } from "./app.component";

import { DirectivesModule } from "../directives/directives.module";
import { ComponentsModule } from "../components/components.module";
import { FirebaseMusicProvider } from "../providers/firebase-music/firebase-music";
import { PipesModule } from "../pipes/pipes.module";
import { AudioPlayerProvider } from "../providers/audio-player/audio-player";
import { FavoritesProvider } from "../providers/favorites/favorites";
import { LoginProvider } from "../providers/login/login";
import { ActionSheetProvider } from "../providers/action-sheet/action-sheet";
import { MessagesProvider } from "../providers/messages/messages";
import { TrackingProvider } from "../providers/tracking/tracking";
import { MusicControlsProvider } from "../providers/music-controls/music-controls";
import { PushProvider } from "../providers/push/push";
import { AlertProvider } from "../providers/alert/alert";
import { CastProvider } from "../providers/cast/cast";
import { SearchProvider } from "../providers/search/search";
import { ShareProvider } from "../providers/share/share";

import { SwiperModule } from "ngx-swiper-wrapper";
import { SWIPER_CONFIG } from "ngx-swiper-wrapper";
import { SwiperConfigInterface } from "ngx-swiper-wrapper";
import { OpenGraphProvider } from "../providers/open-graph/open-graph";
import { MetaProvider } from "../providers/meta/meta";
import { AsyncValidatorProvider } from '../providers/async-validator/async-validator';
import { UploadsProvider } from '../providers/uploads/uploads';
import { ToastProvider } from '../providers/toast/toast';
import { VizLoaderProvider } from '../providers/viz-loader/viz-loader';
import { AndroidPermissionsProvider } from '../providers/android-permissions/android-permissions';

// CordovaOnly
import { StatusBar } from "@ionic-native/status-bar";
import { Device } from "@ionic-native/device";
import { Facebook } from "@ionic-native/facebook";
import { GooglePlus } from "@ionic-native/google-plus";
import { TwitterConnect } from "@ionic-native/twitter-connect";
import { Firebase } from "@ionic-native/firebase";
import { SocialSharing } from "@ionic-native/social-sharing";
import { InAppBrowser } from "@ionic-native/in-app-browser";
import { AppAvailability } from "@ionic-native/app-availability";
import { LaunchReview } from '@ionic-native/launch-review';
//import { ActionSheet } from '@ionic-native/action-sheet';
import { Toast } from '@ionic-native/toast';
import { DeviceFeedback } from '@ionic-native/device-feedback';
import { AndroidPermissions } from '@ionic-native/android-permissions';
import { BackgroundMode } from '@ionic-native/background-mode';
import { Deeplinks } from '@ionic-native/deeplinks';
import { HeaderColor } from '@ionic-native/header-color';
import { SplashScreen } from '@ionic-native/splash-screen';
// CordovaOnly


const DEFAULT_SWIPER_CONFIG: SwiperConfigInterface = {
  direction: "horizontal",
  slidesPerView: "auto"
};

@NgModule({
  declarations: [MyApp],
  imports: [
    BrowserModule,
    HttpModule,
    SwiperModule,
    IonicModule.forRoot(MyApp, {
      mode: "md",
      pageTransition: "md-transition",
      preloadModules: true,
      locationStrategy: "path"
    }),
    HttpClientModule,
    IonicAudioModule.forRoot(defaultAudioProviderFactory),
    AngularFireModule.initializeApp(firebaseConfig),
    AngularFirestoreModule,
    AngularFirestoreModule,
    AngularFireAuthModule,
    PipesModule,
    ComponentsModule,
    DirectivesModule,
    DragulaModule
  ],
  bootstrap: [IonicApp],
  entryComponents: [MyApp],
  providers: [
    IonicErrorHandler,
    [{ provide: ErrorHandler, useClass: MusicBlobsErrorClass }],
    {
      provide: SWIPER_CONFIG,
      useValue: DEFAULT_SWIPER_CONFIG
    },


    FirebaseMusicProvider,
    AudioPlayerProvider,
    FavoritesProvider,
    LoginProvider,
    ActionSheetProvider,
    MessagesProvider,
    TrackingProvider,
    MusicControlsProvider,
    PushProvider,
    AlertProvider,
    CastProvider,
    SearchProvider,
    ShareProvider,
    OpenGraphProvider,
    MetaProvider,
    AsyncValidatorProvider,
    UploadsProvider,
    // CordovaOnly
    StatusBar,
    Device,
    Facebook,
    GooglePlus,
    TwitterConnect,
    Firebase,
    SocialSharing,
    InAppBrowser,
    AppAvailability,
    LaunchReview,
    //ActionSheet,
    AndroidPermissions,
    Toast,
    DeviceFeedback,
    BackgroundMode,
    Deeplinks,
    SplashScreen,
    HeaderColor,
    // CordovaOnly
    ToastProvider,
    VizLoaderProvider,
    AndroidPermissionsProvider
  ]
})
export class AppModule { }
