import { Injectable, OnDestroy } from "@angular/core";
import { MessagesProvider } from "../messages/messages";
import { AudioProvider } from "../../audio/ionic-audio.module";
import { AudioPlayerProvider } from "../audio-player/audio-player";
import { throttleTime } from 'rxjs/operators';

import { CONFIG } from "../../constants/config";

declare let window;
declare let cast;
declare let chrome;
declare let $;

@Injectable()
export class CastProvider implements OnDestroy {
  session;
  sessionObj;
  player;
  remotePlayer;
  contentId;
  messageBus;
  playing: boolean = false;
  public isAvailable: boolean = false;
  public connected: boolean = false;
  public isConnecting: boolean = false;
  temporaryIgnore: boolean = false;
  playStatus$;
  songChanges$;
  public playerState;
  senderLoaded: boolean = false;
  testMessages = ['Hey', 'You'];

  constructor(
    public messages: MessagesProvider,
    public audioProvider: AudioProvider,
    public audioPlayer: AudioPlayerProvider
  ) {
    this.init();
  }

  /*initAndroid() {
    const sessionRequest = new chrome.cast.SessionRequest(CONFIG.cast.receiverId);
    const apiConfig = new chrome.cast.ApiConfig(sessionRequest, (session) => {
      this.session = session;
      this.session.addMessageListener(CONFIG.cast.namespace + '.receiver', (namespace, message) => {
        console.log('NAMESPACE', namespace);
        console.log('MESSAGE RECEVID', message);
      });
    }, (receiverEvent) => {
      if (receiverEvent === 'available') {
        this.isAvailable = true;
        this.messages.updateLoginMenu();
      } else if (receiverEvent === 'unavailable') {
        this.isAvailable = false;
        this.messages.updateLoginMenu();
      } else {
        console.warn('Unknown Chromecast receiver event from initAndroid', receiverEvent)
      }
    });
    chrome.cast.initializeApp(apiConfig, () => {
      console.info('Chromecast initialization successful.');
    }, error => {
      console.error('An error occurred during Chromecast initialization.', error);
    });
  }

  androidConnect() {
    this.session = null;
    chrome.cast.requestSession(session => {
      console.log('androidConnect() successful.');
      this.session = session;
    }, error => {
      console.error('Chromecast launch error', error);
    });
  }*/

  init() {
    window["__onGCastApiAvailable"] = (isAvailable, error) => {
      if (isAvailable) {
        setTimeout(() => {
          const sessionRequest = new chrome.cast.SessionRequest(CONFIG.cast.receiverId, [chrome.cast.Capability.AUDIO_OUT]);
          const apiConfig = new chrome.cast.ApiConfig(sessionRequest,
            (session) => {
              this.session = session;
              this.session.addMessageListener(CONFIG.cast.namespace + '.receiver', (namespace, message) => {
                console.log('NAMESPACE', namespace);
                console.log('MESSAGE RECEVID', message);
              });
            },
            (receiverEvent) => {
              if (receiverEvent === 'available') {
                this.isAvailable = true;
                this.messages.updateLoginMenu();
              } else if (receiverEvent === 'unavailable') {
                this.isAvailable = false;
                this.messages.updateLoginMenu();
              } else {
                console.warn('Unknown Chromecast receiver event', receiverEvent)
              }
            });
          chrome.cast.initialize(apiConfig, () => {
            console.info('Chromecast initialization successful.');
          }, (error) => {
            console.error('An error occurred during Chromecast initialization.', error);
          });
          cast.framework.CastContext.getInstance().setOptions({
            receiverApplicationId: CONFIG.cast.receiverId
          });
          this.player = new cast.framework.RemotePlayer();
          this.remotePlayer = new cast.framework.RemotePlayerController(
            this.player
          );
          window.___player = this.player;
          window.___remotePlayer = this.remotePlayer;
          cast.framework.CastContext.getInstance().addEventListener(
            cast.framework.CastContextEventType.CAST_STATE_CHANGED,
            event => {
              const castState = event.castState;
              this.messages.updateLoginMenu();
              this.isConnecting = false;
              this.connected = false;
              switch (castState) {
                case "NOT_CONNECTED":
                  console.warn("Chromecast is disconnected.");
                  break;
                case "CONNECTING":
                  console.info("Chromecast is connecting...");
                  this.isConnecting = true;
                  break;
                case "CONNECTED":
                  console.info("Chromecast is connected!");
                  this.connected = true;
                  this.setSession();
                  break;
                case "NO_DEVICES_AVAILABLE":
                  console.info("No Chromecast devices are currently available. Chromecast may have been disconnected manually.");
                  break;
                default:
                  break;
              }
            }
          );
          this.remotePlayer.addEventListener(
            cast.framework.RemotePlayerEventType.ANY_CHANGE,
            event => {
              switch (event.field) {
                case "playerState":
                  const playerState = event.value;
                  this.playerState = playerState;
                  if (playerState === "PLAYING") {
                    window.___remoteBuffering = false;
                    if (!this.audioPlayer._audioTrack.isPlaying) {
                      this.temporaryPlayStatusIgnore();
                      this.audioPlayer.togglePlay();
                    }
                  } else if (playerState === "PAUSED") {
                    window.___remoteBuffering = false;
                    this.temporaryPlayStatusIgnore();
                    this.audioPlayer.pauseSong();
                  } else if (playerState === "BUFFERING") {
                    window.___remoteBuffering = true;
                  }
                  break;
                case "currentTime":
                  break;
                case "isConnected":
                  const isConnected = event.value;
                  if (isConnected) {
                    if (
                      this.audioPlayer.isSongPlaying() ||
                      this.audioPlayer.isSongLoading()
                    ) {
                      this.loadAudio();
                    }
                    setTimeout(() => {
                      this.audioPlayer.fadeOutVolume(
                        Math.floor(this.audioPlayer.getVolume() * 100)
                      );
                    }, 1400);
                  } else {
                    this.audioPlayer.fadeInVolume(
                      Math.floor(this.audioPlayer.mutedVolume * 100)
                    );
                    window.___remoteBuffering = false;
                    window.___remotePlaying = false;
                  }
                  break;
                case "isMediaLoaded":
                  const isMediaLoaded = event.value;
                  if (isMediaLoaded) {
                    this.audioPlayer.fadeOutVolume(
                      Math.floor(this.audioPlayer.getVolume() * 100)
                    );
                  }
                  break;
                case "isPaused":
                  const isPaused = event.value;
                  this.playing = !isPaused;
                  break;
                case "mediaInfo":
                  const mediaInfo = event.value;
                  const title = mediaInfo.metadata.title;
                  this.contentId = mediaInfo.contentId;
                  let index = 0;
                  for (const track of this.audioPlayer.playlist) {
                    if (track.title === title && index !== this.audioPlayer.playlistIndex) {
                      this.audioPlayer.playlistIndex = index;
                    }
                    index++;
                  }
                case "isMuted":
                  break;
                case "canPause":
                  break;
                case "canSeek":
                  if (this.audioPlayer.currentTrack && this.audioPlayer.currentTrack.src) {
                    this.audioPlayer.seekTo(this.audioPlayer._audioTrack.progress);
                  }
                  break;
                default:
                  break;
              }

            });
          this.songChanges$ = this.messages.watchSongChange().subscribe(() => {
            if (this.connected) {
              this.loadAudio();
              this.audioPlayer.pauseSong();
            }
          });
          this.playStatus$ = this.messages
            .watchSongPlayStatus()
            .pipe(throttleTime(500))
            .subscribe(() => {
              if (!this.temporaryIgnore) {
                this.remotePlayer.playOrPause();
              }
            });
        }, 0);
      } else {
        console.error("Failed to load Chromecast library.", error);
      }
    };
  }

  temporaryPlayStatusIgnore() {
    this.temporaryIgnore = true;
    setTimeout(() => {
      this.temporaryIgnore = false;
    }, 0);
  }

  loadCastSenderLibrary() {
    if (!this.senderLoaded) {
      setTimeout(() => {
        if (window.location.pathname.substring(0, 5) !== '/cast') {
          $.getScript(
            "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1",
            //"https://www.gstatic.com/cv/js/sender/v1/cast_sender.js",
            function () { }
          );
        }
      }, 1400);
    }
    this.senderLoaded = true;
  }

  setSession() {
    this.session = cast.framework.CastContext.getInstance().getCurrentSession().getSessionObj();
    this.session.sendMessage(CONFIG.cast.namespace, { hey: 'hey' });
    this.session.addMessageListener(CONFIG.cast.namespace + '.receiver', (namespace, message) => {
      console.log('NAMESPACE', namespace);
      console.log('MESSAGE RECEVID', message);
    });
  }

  loadAudio() {
    this.setSession();
    let queue = [];
    let audioPlaylist = [];
    let audioPlaylistIndexes = [];
    let startIndex = this.audioPlayer.playlistIndex;
    for (let i = startIndex; i < this.audioPlayer.playlist.length; i++) {
      if (audioPlaylistIndexes.length < 14) {
        audioPlaylistIndexes.push(i);
      }
    }
    if (audioPlaylistIndexes.length < 14) {
      for (let i = 0; i < 14; i++) {
        if (audioPlaylistIndexes.length < 14) {
          audioPlaylistIndexes.push(i);
        }
      }
    }
    for (let index of audioPlaylistIndexes) {
      audioPlaylist.push(this.audioPlayer.playlist[index]);
    }
    for (let playlistTrack of audioPlaylist) {
      let item: any = playlistTrack;
      const mediaInfo = new chrome.cast.media.MediaInfo("https://audio.musicblobs.com/" + item.fileid + ".mp3", "audio/mp3");
      mediaInfo.metadata = new chrome.cast.media.MusicTrackMediaMetadata();
      if (item.artist) {
        mediaInfo.metadata.artist = item.artist;
      }
      if (item.artcors !== "") {
        const art = "https://hd-art.musicblobs.com/" + decodeURIComponent(item.fileid) + ".jpg"
        mediaInfo.metadata.images = [{ url: art }];
      }
      if (item.albumName) {
        mediaInfo.metadata.albumName = item.album;
      }
      if (item.releaseDate) {
        mediaInfo.metadata.releaseDate = item.releaseDate;
      }
      mediaInfo.metadata.title = item.title;
      mediaInfo.metadata.songName = item.title;
      mediaInfo.metadata.metadataType = chrome.cast.media.MetadataType.MUSIC_TRACK;
      const queueItem = new chrome.cast.media.QueueItem(mediaInfo);
      //queueItem.autoplay = false;
      queue.push(queueItem);
    }
    const request = new chrome.cast.media.QueueLoadRequest(queue);
    request.repeatMode = chrome.cast.media.RepeatMode.ALL;
    request.startIndex = this.audioPlayer.playlistIndex;
    this.session.queueLoad(request, () => {
    }, errorCode => {
      console.error("Error code: ", errorCode);
    });
  }

  ngOnDestroy() {
    if (this.playStatus$) this.playStatus$.unsubscribe();
    if (this.songChanges$) this.songChanges$.unsubscribe();
  }
}
