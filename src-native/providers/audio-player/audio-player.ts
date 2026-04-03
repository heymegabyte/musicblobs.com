import { Injectable, OnDestroy } from "@angular/core";
import { AlertController, App } from "ionic-angular";
import {
  AudioProvider,
  IAudioTrack,
  ITrackConstraint
} from "../../audio/ionic-audio.module";
import { DomSanitizer } from "@angular/platform-browser";

import { MessagesProvider } from "../messages/messages";
import { MusicControlsProvider } from "../music-controls/music-controls";
import { TrackingProvider } from "../tracking/tracking";
import { PushProvider } from "../push/push";
import { FirebaseMusicProvider } from "../firebase-music/firebase-music";
import { SearchProvider } from "../search/search";

// CordovaOnly
import { BackgroundMode } from '@ionic-native/background-mode';
// CordovaOnly

declare let window;
declare let navigator;
declare let MediaMetadata;
declare let $;

@Injectable()
export class AudioPlayerProvider implements OnDestroy {
  currentTrack: ITrackConstraint = {
    src: "",
    artist: "",
    title: "",
    art: "",
    preload: ""
  };
  public _audioTrack: IAudioTrack;
  playlist: any = [];
  previousTracks = [];
  audioPlayerID: number;
  playerOpen: boolean = false;
  delayTrack;
  newPlayStatus: boolean = false;
  lastAudioTrack;
  mediaPlayerLoaded: boolean = false;
  zeroProgress: boolean = false;
  hasInit: boolean = false;
  mutedVolume: number = 1;
  playlistMeta = <any>{};
  progressNotReady: boolean = true;
  tapAlert;
  tapTimeout;
  trackFinished$;
  playerCommands$;
  disablePlays = false;
  shuffle;
  isMobile: boolean = false;
  tapToPlayOpen: boolean = false;
  playlistDate;
  currentTrackFull: any;
  public playlistIndex: number = 0;
  public trackData: any = {
    ts: "",
    id: "",
    artist: "",
    title: ""
  };
  private _htmlProperty: string =
    '<span name="finger-print" style="display:block;font-family:Ionicons;font-size:11rem; margin: 0 auto;text-align:center;" class="icon icon-md ion-md-finger-print"></span><p>Mobile browsers require user input to play music. Play the next song by tapping the screen or download our app for an improved experience.</p>';

  constructor(
    private alert: AlertController,
    private app: App,
    // CordovaOnly
    private backgroundMode: BackgroundMode,
    // CordovaOnly
    private musicProvider: FirebaseMusicProvider,
    private pushNotifications: PushProvider,
    public tracking: TrackingProvider,
    public messages: MessagesProvider,
    public audioProvider: AudioProvider,
    public musicControls: MusicControlsProvider,
    private _sanitizer: DomSanitizer,
    private search: SearchProvider
  ) {
    this.init();
  }

  init() {
    if (
      typeof window.orientation !== 'undefined'
    ) {
      this.isMobile = true;
    }
    this.trackFinished$ = this.messages.watchTrackFinished().subscribe(data => {
      this.messages.waitUntilNextTrack();
      this.nextTrack(false, true);
    });
    $(window).on("veryShortIdle", () => {
      this.progressNotReady = false;
    });
    window.tapTimeout = 11000;
    if (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) {
      window.tapTimeout = 140;
    }
    this.playerCommands$ = this.messages
      .watchAudioPlayerCommands()
      .subscribe(data => {
        switch (data.message) {
          case "music-controls-media-button-play":
            this.togglePlay();
            break;
          case "on-prepare":
            console.error('on-prepare', data);
            this.pushNotifications.subscribeToTopic('google-assistant');
            this.handleMediaSessionWithNoData();
            break;
          case "music-controls-media-button-pause":
            this.pauseSong();
            break;
          case "music-controls-media-button-play-pause":
            this.togglePlay();
            break;
          case "music-controls-media-button-stop":
            this.pauseSong();
            break;
          case "music-controls-media-button-forward":
            this.skipForward();
            break;
          case "music-controls-media-button-rewind":
            this.skipBackward();
            break;
          case "music-controls-media-button-next":
            this.nextTrack();
            break;
          case "music-controls-media-button-previous":
            this.previousTrack();
            break;
          case "media-session-play":
            this.pushNotifications.subscribeToTopic('google-assistant');
            console.error('media session play');
            this.handleMediaSessionWithNoData();
            break;
          case "seek-to":
            this.seekTo(data.position / 1000);
            break;
          case "play-from-search":
            this.pushNotifications.subscribeToTopic('google-assistant');
            console.error('play-from-search', data);
            if (!data.query) {
              this.handleMediaSessionWithNoData();
            } else {
              this.search.playFromSearch(data.query);
            }
            break;
          case "prepare-from-search":
            this.pushNotifications.subscribeToTopic('google-assistant');
            console.error('prepare-from-search', data);
            if (!data.query) {
              this.handleMediaSessionWithNoData();
            } else {
              this.search.prepareSearch(data.query);
            }
            break;
          case "set-rating":
            console.error('set-rating called - logging for debugging', data);
            this.messages.audioFavoriteRequest(data.rating);
            break;
          case "music-controls-next":
            this.nextTrack();
            break;
          case "music-controls-previous":
            this.previousTrack();
            break;
          case "music-controls-pause":
            this.pauseSong();
            break;
          case "music-controls-play":
            this.togglePlay();
            break;
          case "music-controls-destroy":
            this.pauseSong();
            break;
          // External controls (iOS only)
          case "music-controls-toggle-play-pause":
            this.togglePlay();
            break;
          case "music-controls-seek-to":
            this.seekTo(data.position / 1000);
            break;
          case "music-controls-skip-forward":
            this.skipForward();
            break;
          case "music-controls-skip-backward":
            this.skipBackward();
            break;
          // Headset events (Android only)
          // All media button events are listed below
          case "music-controls-media-button":
            console.error('media button event received', data);
            break;
          case "music-controls-headset-unplugged":
            this.pauseSong();
            break;
          case "music-controls-headset-plugged":
            break;
          default:
            console.error('Unknown audio command message', data);
            break;
        }
      });
    window.audioErrorRetries = 0;
    window.addEventListener("audioError", () => {
      if (window.audioErrorRetries < 5 || (new Date().getTime() - window.audioErrorRetryTime) > 10000) {
        window.audioErrorRetryTime = new Date().getTime();
        window.audioErrorRetries++;
        this.nextTrack();
      }
    });
    window.preloadTrack = (index, customInit) => {
      const id = customInit
        ? "custom-audio-preload"
        : "next-track-audio-preload";
      if (!customInit) {
        const element = $("link[id='" + id + "']");
        if (element.attr("href") !== ("https://audio.musicblobs.com/" + this.playlist[index].fileid + ".mp3")) {
          if (this.playlist[index].fileid) {
            element.remove();
            $("head").append(
              '<link id="' +
              id +
              '" rel="preload" href="' +
              "https://audio.musicblobs.com/" + this.playlist[index].fileid + ".mp3" +
              '" as="audio" crossorigin>'
            );
          }
        }
      } else {
        const element = $("link[id='" + id + "']");
        if (element.attr("href") !== index) {
          element.remove();
          if (index && index !== 'https://audio.musicblobs.com/undefined.mp3') {
            $("head").append(
              '<link id="' +
              id +
              '" rel="preload" href="' +
              index.replace("storage.googleapis.com/music-blobs-audio", "audio.musicblobs.com") +
              '" as="audio" crossorigin>'
            );
          }
        }
      }
    };
    window.addEventListener("trackPlaying", () => {
      this.messages.trackPlaying();
      if (window.tappedToPlay) {
        window.tapTimeout = 0;
      } else if (!window.tappedToPlay && window.waitingForTap) {
        clearTimeout(this.tapTimeout);
        window.doesNotNeedTap = true;
        this.progressNotReady = false;
      }
      this.zeroProgress = false;
      window.waitingForTap = false;
      setTimeout(() => {
        if (this.playlistIndex < this.playlist.length - 1) {
          window.preloadTrack(this.playlistIndex + 1, false);
        } else {
          window.preloadTrack(0, false);
        }
      }, 14000);
    });
    window.addEventListener("storage", item => {
      if (item.key === "isPlaying" && item.newValue === "true") {
        localStorage.setItem("isPlaying", "false");
        this.audioProvider.pause();
      }
    });
    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => {
        this.togglePlay();
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        this.pauseSong();
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => {
        this.previousTrack();
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        this.nextTrack();
      });
      navigator.mediaSession.setActionHandler("seekforward", () => {
        this.skipForward();
      });
      navigator.mediaSession.setActionHandler("seekbackward", () => {
        this.skipBackward();
      });
    }
  }

  fadeOutVolume(volume) {
    this.audioProvider.fadeOut(volume);
  }

  fadeInVolume(volume) {
    this.audioProvider.fadeIn(volume);
  }

  setVolume(volume) {
    this.audioProvider.setVolume(volume);
  }

  handleMediaSessionWithNoData() {
    if (this.playerOpen) {
      this.togglePlay();
      this.messages.changePage({
        page: "visualizer"
      });
    } else {
      this.messages.loadTrack("Be Careful-Cardi B");
    }
  }

  skipForward() {
    const duration = this.getDuration();
    const forwardTime = Math.floor(this._audioTrack.progress) + 10;
    if (forwardTime < duration) {
      this.seekTo(forwardTime);
    }
  }

  skipBackward() {
    const backwardTime = Math.floor(this._audioTrack.progress) - 10;
    this.seekTo(backwardTime < 0 ? 0 : backwardTime);
  }

  getVolume() {
    const volume = this.audioProvider.getVolume();
    if (volume) {
      return this.audioProvider.getVolume();
    } else {
      return 0;
    }
  }

  htmlProperty() {
    return this._sanitizer.bypassSecurityTrustHtml(this._htmlProperty);
  }

  addPlays(tracks) {
    for (const trackIndex of tracks) {
      if (this.playlist[trackIndex] && this.playlist[trackIndex].plays) {
        this.playlist[trackIndex].plays++;
      } else if (this.playlist[trackIndex]) {
        this.playlist[trackIndex] = 1;
      }
    }
  }

  playSong(
    track: any,
    delay: boolean,
    possiblyNeedsTap: boolean = false,
    index: number = -1,
    manualRequest: boolean = false
  ) {
    // CordovaOnly
    if (!!window.cordova) {
      this.backgroundMode.enable();
    }
    // CordovaOnly
    if (this.disablePlays) return;
    if (manualRequest) {
      this.disablePlays = true;
      setTimeout(() => {
        this.disablePlays = false;
      }, 100);
    }
    window.disableIndexChanger = true;
    setTimeout(() => {
      window.disableIndexChanger = false;
    }, 500);
    if (window.lastTrackPlayed) {
      window.dispatchEvent(
        new CustomEvent("playingSong", { detail: window.lastTrackPlayed.id })
      );
    }
    window.lastTrackPlayed = track;
    if (index !== -1) {
      this.playlistIndex = index;
      if (this.playlist[index] && this.playlist[index].plays) {
        this.playlist[index].plays++;
      } else if (this.playlist[index]) {
        this.playlist[index].plays = 1;
      }
    }
    // BrowserOnly
    if (
      possiblyNeedsTap &&
      this.isMobile &&
      !window.cordova &&
      !window.doesNotNeedTap
    ) {
      if (!this.tapToPlayOpen) {
        this.messages.makeZeroProgress();
        window.tapTrack = track;
        window.tapDelay = delay;
        window.zeroProgressTap = true;
        window.tappedToPlay = false;
        window.waitingForTap = true;
        this.tapTimeout = setTimeout(() => {
          if (!this._audioTrack.isPlaying) {
            this.tapAlert = this.alert.create({
              title: "Tap to Play",
              message: <any>this.htmlProperty(),
              buttons: [
                {
                  text: "Get the App",
                  handler: () => {
                    this.tapToPlayOpen = false;
                    this.messages.openAppLink();
                  }
                }
              ]
            });
            this.tapAlert.present();
            this.tapToPlayOpen = true;
            setTimeout(() => {
              $("body, ion-alert").on("click.mobiletap", () => {
                window.tappedToPlay = true;
                window.waitingForTap = false;
                this.togglePlay();
                this.tapToPlayOpen = false;
                $("body, ion-alert").off("click.mobiletap");
                this.tapAlert.dismiss();
                setTimeout(() => {
                  this.progressNotReady = false;
                }, 1000);
                setTimeout(() => {
                  this.messages.makeZeroProgress();
                }, 1333);
              });
            }, 0);
          }
        }, window.tapTimeout);
      }
    }
    // BrowserOnly
    this.progressNotReady = true;
    // BrowserOnly
    // is in browser or local development
    // BrowserRemove
    if (!window.cordova) {
      // is in browser or local development
      this.audioProvider.stop();
      // BrowserRemove
    }
    // BrowserOnly
    // CordovaOnly
    // CordovaRemove
    if (!!window.cordova) {
      // is using cordova media plugin
      this.audioProvider.destroy();
      // CordovaRemove
    }
    // CordovaOnly

    localStorage.setItem("isPlaying", "false");
    if (track.lastEditedSrc && (track.lastEditedSrc.toDate().getTime() > (new Date().getTime() - 60000))) {
      this.currentTrack.src = track.srccors;
    } else if (track.deleted) {
      this.currentTrack.src = "https://audio.musicblobs.com/" + track.fileid + ".mp3?v=deleted-" + new Date().getTime();
    } else {
      this.currentTrack.src = "https://audio.musicblobs.com/" + track.fileid + ".mp3";
    }
    this.currentTrack.artist = track.artist;
    this.currentTrack.title = track.title;
    this.currentTrack.art = this.getArt(track);
    this.currentTrack.preload = "metadata";
    this.currentTrackFull = track;
    // Hacky fix for pausing not working on first declared song
    let shouldLoadWebPlayer = !window.cordova;
    if (localStorage.getItem('enableExperimentalWebAudioAPI') === 'enabled') {
      shouldLoadWebPlayer = !window.cordova || !!(window.AudioContext || window.webkitAudioContext);
    }
    if (shouldLoadWebPlayer) {
      if (typeof this._audioTrack === "undefined") {
        this._audioTrack = this.audioProvider.create(this.currentTrack);
      }
    }
    this._audioTrack = this.audioProvider.create(this.currentTrack);
    setTimeout(() => {
      this.pushNotifications.requestPermission();
    }, 5000);
    if (delay) {
      if (!window.cordova) {
        clearTimeout(this.delayTrack);
        this.delayTrack = setTimeout(() => {
          this.initSong(track);
        }, 149);
      } else {
        if (this.backgroundMode.isActive()) {
          this.initSong(track);
        } else {
          clearTimeout(this.delayTrack);
          this.delayTrack = setTimeout(() => {
            this.initSong(track);
          }, 149);
        }
      }
    } else {
      this.initSong(track);
    }
  }

  getArt(track) {
    if (track.lastEditedArt && (new Date().getTime() - track.lastEditedArt.toDate().getTime() < 3600000 * 24)) {
      if (track.artcors !== "" && track.artcors) {
        return track.artcors;
      } else {
        return "/assets/images/placeholder.png";
      }
    }
    let version = 26;
    if (track.lastEditedArt) {
      version = track.lastEditedArt.toDate().getTime();
    }
    return (
      "https://hd-art.musicblobs.com/" + track.fileid + ".jpg?v=" + version
    );
  }

  initSong(track: any) {
    window.songHasInit = true;
    this.hasInit = true;
    this.zeroProgress = true;
    this.trackData = track;
    this.playerOpen = true;
    window.trackData = track;
    setTimeout(() => {
      if (!window.zeroProgressTap || window.doesNotNeedTap) {
        this.progressNotReady = false;
      }
    }, 111);
    if (window.___player && window.___remotePlayer) {
      window.___player.currentTime = 0;
      window.___remotePlayer.seek();
    }
    localStorage.setItem("isPlaying", "true");
    if (this.currentTrack.artist) {
      this.app.setTitle(
        "Playing " + this.currentTrack.title + " by " + this.currentTrack.artist
      );
    } else {
      this.app.setTitle("Playing " + this.currentTrack.title);
    }
    if (!this.isMobile) {
      this.pushNotifications.displayNotification(this.currentTrack);
    }
    this.setMediaSession(this.currentTrack, track);
    this.messages.waitUntilNextTrack();
    this.tracking.trackPlay(this.currentTrack, track);
    try {
      this._audioTrack.play();
      this.musicProvider.addToPlayCount(track);
      this.audioProvider.current = this._audioTrack.id;
      this.mediaPlayerLoaded = true;
      this.messages.notifySongChange();
      this.messages.notifyPlayStatusChange();
      // BrowserOnly
      if (!window.cordova) {
        /*setTimeout(() => {
          for (var i = 0; i < this.audioProvider.current; i++) {
            this.audioProvider.stop(i);
          }
        }, 5000);*/
      }
      // BrowserOnly
    } catch (e) {
      console.error("Error playing audio", e);
      //Chrome: Error playing audio DOMException: Failed to execute 'createMediaElementSource' on 'BaseAudioContext': AudioContext has been closed.
    }
  }

  shufflePlaylist() {
    this.shuffle = new Date().getTime();
    for (var i = 0; i < this.playlist.length; i++) {
      this.playlist[i].randomID = Math.floor(Math.random() * 1000);
    }
  }

  addShuffleProperty(tracks) {
    for (var i = 0; i < tracks.length; i++) {
      tracks[i].randomID = Math.floor(Math.random() * 1000);
    }
    return tracks;
  }

  pauseSong() {
    // CordovaOnly
    if (!!window.cordova && !this.backgroundMode.isActive()) {
      this.backgroundMode.disable();
    }
    // CordovaOnly
    localStorage.setItem("isPlaying", "false");
    if (this.currentTrack.artist) {
      this.app.setTitle(
        "Paused " + this.currentTrack.title + " by " + this.currentTrack.artist
      );
    } else {
      this.app.setTitle("Paused " + this.currentTrack.title);
    }
    this._audioTrack.pause();
    this.pushNotifications.clearNotification();
    this.messages.notifyPlayStatusChange();
  }

  togglePlay() {
    if (this._audioTrack.isPlaying) {
      // CordovaOnly
      if (!!window.cordova && !this.backgroundMode.isActive()) {
        this.backgroundMode.disable();
      }
      // CordovaOnly
      localStorage.setItem("isPlaying", "false");
      this._audioTrack.pause();
      if (this.currentTrack.artist) {
        this.app.setTitle(
          "Paused " +
          this.currentTrack.title +
          " by " +
          this.currentTrack.artist
        );
      } else {
        this.app.setTitle("Paused " + this.currentTrack.title);
      }
      this.pushNotifications.clearNotification();
    } else {
      // CordovaOnly
      if (!!window.cordova) {
        this.backgroundMode.enable();
      }
      // CordovaOnly
      localStorage.setItem("isPlaying", "true");
      this._audioTrack.play();
      if (this.currentTrack.artist) {
        this.app.setTitle(
          "Playing " +
          this.currentTrack.title +
          " by " +
          this.currentTrack.artist
        );
      } else {
        this.app.setTitle("Playing " + this.currentTrack.title);
      }
    }
    this.messages.notifyPlayStatusChange();
  }

  setPlaylist(playlist) {
    this.playlist = playlist.slice(0);
  }

  isSongPlaying() {
    if (this._audioTrack) {
      if (
        this._audioTrack.isPlaying !== this.newPlayStatus ||
        this._audioTrack !== this.lastAudioTrack
      ) {
        // for onPush on song component
        this.messages.songRefresh();
      }
      this.lastAudioTrack = this._audioTrack;
      this.newPlayStatus = this._audioTrack.isPlaying;
      this.musicControls.updateIsPlaying(this._audioTrack.isPlaying);
      return this._audioTrack.isPlaying;
    } else {
      this.newPlayStatus = false;
      this.musicControls.updateIsPlaying(false);
      return false;
    }
  }

  isSongLoading() {
    if (window.___remoteBuffering === true) {
      return true;
    } else {
      return this._audioTrack ? this._audioTrack.isLoading : false;
    }
  }

  getCurrentTrackDetails() {
    let trackWithTs: any = this.currentTrack;
    if (typeof this.trackData.ts === "object") {
      trackWithTs.ts = this.trackData.ts;
    } else {
      trackWithTs.ts = "";
    }
    return trackWithTs;
  }

  getFullTrackDetails() {
    return this.trackData;
  }

  getProgress() {
    if (window.___remoteBuffering) {
      return window.___player.currentTime;
    }
    if (this.zeroProgress) {
      return 0;
    }
    if (this._audioTrack) {
      const progress = this._audioTrack.progress;
      this.musicControls.setProgress(progress);
      return progress;
    } else {
      return 0;
    }
  }

  getTrueProgress() {
    return this._audioTrack ? this._audioTrack.progress : 0;
  }

  getDuration() {
    return this._audioTrack ? this._audioTrack.duration : 0;
  }

  seekTo(time: number) {
    if (window.___player) {
      window.___player.currentTime = time;
      window.___remotePlayer.seek();
    }
    this._audioTrack.seekTo(time);
  }

  remoteSeekTo(time: number) {
    this._audioTrack.seekTo(time);
  }

  nextTrack(getDetails = false, mightNeedTap = false) {
    if (this.getCurrentTrackDetails().art === "" && getDetails) {
      return {
        art: ""
      };
    }
    if (this.hasNextTrack()) {
      for (var i = 0; i < this.playlist.length; i++) {
        if (
          this.playlist[i].title === this._audioTrack.title &&
          this.playlist[i].artist === this._audioTrack.artist
        ) {
          if (this.playlistMeta.service === "History") {
            if (
              this.playlist[i].ts.toString() === this.trackData.ts.toString()
            ) {
              if (i + 1 < this.playlist.length) {
                if (getDetails) {
                  return this.playlist[i + 1];
                } else {
                  this.playerOpen = true;
                  this.playSong(
                    this.playlist[i + 1],
                    true,
                    mightNeedTap,
                    this.playlistIndex + 1
                  );
                }
              }
              break;
            }
          } else {
            if (i + 1 < this.playlist.length) {
              if (getDetails) {
                return this.playlist[i + 1];
              } else {
                this.playerOpen = true;
                this.playSong(
                  this.playlist[i + 1],
                  true,
                  mightNeedTap,
                  this.playlistIndex + 1
                );
              }
            }
            break;
          }
        }
      }
    } else {
      if (getDetails) {
        return this.playlist[0];
      } else {
        this.playerOpen = true;
        this.playSong(this.playlist[0], true, mightNeedTap, 0);
      }
    }
  }

  hasNextTrack() {
    if (this.getCurrentTrackDetails() !== "") {
      for (var i = 0; i < this.playlist.length; i++) {
        if (
          this.playlist[i].title === this._audioTrack.title &&
          this.playlist[i].artist === this._audioTrack.artist
        ) {
          if (this.playlistMeta.service === "History") {
            if (
              this.playlist[i].ts.toString() === this.trackData.ts.toString()
            ) {
              if (i + 1 < this.playlist.length) {
                return true;
              } else {
                return false;
              }
            }
          } else {
            if (i + 1 < this.playlist.length) {
              return true;
            } else {
              return false;
            }
          }
        }
      }
    }
  }

  previousTrack(getDetails = false) {
    if (this.getCurrentTrackDetails().art === "" && getDetails) {
      return {
        art: ""
      };
    }
    if (this.hasPreviousTrack()) {
      for (var i = 0; i < this.playlist.length; i++) {
        if (
          this.playlist[i].title === this._audioTrack.title &&
          this.playlist[i].artist === this._audioTrack.artist
        ) {
          if (this.playlistMeta.service === "History") {
            if (
              this.playlist[i].ts.toString() === this.trackData.ts.toString()
            ) {
              if (i > 0) {
                if (getDetails) {
                  return this.playlist[i - 1];
                } else {
                  this.playerOpen = true;
                  this.playSong(
                    this.playlist[i - 1],
                    true,
                    false,
                    this.playlistIndex - 1
                  );
                }
              }
              break;
            }
          } else {
            if (i > 0) {
              if (getDetails) {
                return this.playlist[i - 1];
              } else {
                this.playerOpen = true;
                this.playSong(
                  this.playlist[i - 1],
                  true,
                  false,
                  this.playlistIndex - 1
                );
              }
            }
            break;
          }
        }
      }
    } else {
      if (getDetails) {
        return this.playlist[this.playlist.length - 1];
      } else {
        this.playerOpen = true;
        this.playSong(
          this.playlist[this.playlist.length - 1],
          true,
          false,
          this.playlist.length - 1
        );
      }
    }
  }

  hasPreviousTrack() {
    for (var i = 0; i < this.playlist.length; i++) {
      if (
        this.playlist[i].title === this._audioTrack.title &&
        this.playlist[i].artist === this._audioTrack.artist
      ) {
        if (this.playlistMeta.service === "History") {
          if (this.playlist[i].ts.toString() === this.trackData.ts.toString()) {
            if (i - 1 > -1) {
              return true;
            } else {
              return false;
            }
          }
        } else {
          if (i - 1 > -1) {
            return true;
          } else {
            return false;
          }
        }
      }
    }
  }

  isTrackFinished() {
    return this._audioTrack && this._audioTrack.isFinished;
  }

  setMediaSession(track, fullTrack = false) {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        artwork: [{ src: track.art }]
      });
    }
    // CordovaOnly
    if (!!window.cordova && fullTrack) {
      this.musicControls.createPanel(fullTrack);
    }
    // CordovaOnly
  }

  ngOnDestroy() {
    if (this.trackFinished$) this.trackFinished$.unsubscribe();
    if (this.playerCommands$) this.playerCommands$.unsubscribe();
  }
}
