import { IAudioTrack } from "./ionic-audio-interfaces";
import { Injectable, Optional } from "@angular/core";

declare let window;
declare let $;
window.AudioContext = window["AudioContext"] || window["webkitAudioContext"];

/**
 * Creates an HTML5 audio track
 *
 * @export
 * @class WebAudioTrack
 * @constructor
 * @implements {IAudioTrack}
 */
@Injectable()
export class WebAudioTrack implements IAudioTrack {
  private audio: HTMLAudioElement;
  public isPlaying: boolean = false;
  public isFinished: boolean = false;
  private _progress: number = 0;
  private _completed: number = 0;
  private _duration: number;
  private _id: number;
  private _isLoading: boolean;
  private _hasLoaded: boolean;
  private $audio;

  constructor(public src: string, @Optional() public preload: string = "none") {
    if (window.ctx && window.ctx.state !== "closed") {
      window.ctx.close();
    }
    let AudioContext =
      window.AudioContext || window.webkitAudioContext || false;
    if (AudioContext) {
      window.ctx = new AudioContext();
    } else {
      console.error("Old browser - no support for AudioContexts");
    }
    this.createAudio();
  }

  private onTimeUpdate(e: Event) {
    if (this.isPlaying && this.audio.currentTime > 0) {
      this._progress = this.audio.currentTime;
      this._completed =
        this.audio.duration > 0
          ? Math.trunc((this.audio.currentTime / this.audio.duration) * 100) /
          100
          : 0;
    }
  }

  createAudio() {
    window.ctxSource = this._id;
    this.audio = new Audio();
    if (window.lastVolume) {
      this.audio.volume = window.lastVolume;
    }
    this.audio.crossOrigin = "anonymous";
    this.$audio = $(this.audio);

    if (window.ctx) {
      window.audioSrc = window.ctx.createMediaElementSource(this.audio);
      window.analyser = window.ctx.createAnalyser();
      window.audioSrc.connect(window.analyser);
      //window.audioSrc.connect(window.ctx.createDelay(0.3));
      window.audioSrc.connect(window.ctx.destination);
    }

    this.audio.src = this.src;
    this.audio.preload = this.preload;
    //this.audio.controls = true;
    //this.audio.autoplay = false;
    window.audioTest = this.$audio;
    if (this.$audio.get(0)) {
      this.$audio.bind("timeupdate", (e: Event) => {
        this.onTimeUpdate(e);
      });
      this.$audio.bind("error", err => {
        console.warn("Audio error => track " + this.src, err);
        window.dispatchEvent(new Event("audioError"));
        this.isPlaying = false;
      });
      this.$audio.bind("canplay", () => {
        this._isLoading = false;
        this._hasLoaded = true;
      });
      this.$audio.bind("playing", () => {
        window.dispatchEvent(new Event("trackPlaying"));
        this.isFinished = false;
        this.isPlaying = true;
      });
      this.$audio.bind("ended", () => {
        this.isPlaying = false;
        this.isFinished = true;
        this._progress = 0;
        this._completed = 0;
        this._hasLoaded = false;
        //this.destroy();
        //console.log("Finished playback");
      });
      this.$audio.bind("durationchange", (e: any) => {
        this._duration = e.target.duration;
      });
    } else {
      this.audio.addEventListener("timeupdate", (e) => {
        this.onTimeUpdate(e);
      }, false);
      this.audio.addEventListener("error", (err) => {
        console.warn("Audio error => track " + this.src, err);
        window.dispatchEvent(new Event("audioError"));
        this.isPlaying = false;
      }, false);
      this.audio.addEventListener("canplay", () => {
        this._isLoading = false;
        this._hasLoaded = true;
      }, false);
      this.audio.addEventListener("playing", () => {
        window.dispatchEvent(new Event("trackPlaying"));
        this.isFinished = false;
        this.isPlaying = true;
      }, false);
      this.audio.addEventListener("ended", () => {
        this.isPlaying = false;
        this.isFinished = true;
        this._progress = 0;
        this._completed = 0;
        this._hasLoaded = false;
        //this.destroy();
        //console.log("Finished playback");
      }, false);
      this.audio.addEventListener("durationchange", (e: any) => {
        this._duration = e.target.duration;
      }, false);
    }
  }

  static formatTime(value: number) {
    let s = Math.trunc(value % 60);
    let m = Math.trunc((value / 60) % 60);
    let h = Math.trunc((value / 60 / 60) % 60);
    return h > 0
      ? `${h < 10 ? "0" + h : h}:${m < 10 ? "0" + m : m}:${
      s < 10 ? "0" + s : s
      }`
      : `${m < 10 ? "0" + m : m}:${s < 10 ? "0" + s : s}`;
  }

  /**
   * Gets the track id
   *
   * @property id
   * @type {number}
   */
  public get id(): number {
    return this._id;
  }

  /**
   * Sets the track id
   *
   * @property id
   */
  public set id(v: number) {
    this._id = v;
  }

  /**
   * Gets the track duration, or -1 if it cannot be determined
   *
   * @property duration
   * @readonly
   * @type {number}
   */
  public get duration(): number {
    return this._duration;
  }

  /**
   * Gets current track time (progress)
   *
   * @property progress
   * @readonly
   * @type {number}
   */
  public get progress(): number {
    return this._progress;
  }

  /**
   * Gets current track progress as a percentage
   *
   * @property completed
   * @readonly
   * @type {number}
   */
  public get completed(): number {
    return this._completed;
  }

  /**
   * Gets any errors logged by HTML5 audio
   *
   * @property error
   * @readonly
   * @type {MediaError}
   */
  public get error(): MediaError {
    return this.audio && this.audio.error;
  }

  /**
   * Gets a boolean value indicating whether the current source can be played
   *
   * @property canPlay
   * @readonly
   * @type {boolean}
   */
  public get canPlay(): boolean {
    let format = `audio/${this.audio.src.substr(
      this.audio.src.lastIndexOf(".") + 1
    )}`;
    return this.audio && this.audio.canPlayType(format) != "";
  }

  /**
   * Gets a boolean value indicating whether the track is in loading state
   *
   * @property isLoading
   * @readonly
   * @type {boolean}
   */
  public get isLoading(): boolean {
    return this._isLoading;
  }

  /**
   * Gets a boolean value indicating whether the track has finished loading
   *
   * @property hadLoaded
   * @readonly
   * @type {boolean}
   */
  public get hasLoaded(): boolean {
    return this._hasLoaded;
  }

  fadeOut(volume) {
    for (var i = volume; i >= 0; i--) {
      (i => {
        setTimeout(() => {
          if (this.audio) {
            this.audio.volume = i / 100;
          }
        }, (100 - i) * 4);
      })(i);
    }
  }

  fadeIn(volume) {
    for (var i = 0; i <= volume; i++) {
      (i => {
        setTimeout(() => {
          if (this.audio) {
            this.audio.volume = i / 100;
          }
        }, i * 4);
      })(i);
    }
  }

  setVolume(volume) {
    if (this.audio) {
      this.audio.volume = volume;
    }
  }

  getVolume(): number {
    if (this.audio) {
      return this.audio.volume;
    } else {
      return 0;
    }
  }

  /**
   * Plays current track
   *
   * @method play
   */
  play() {
    if (!this.audio) {
      this.createAudio();
    }

    if (!this._hasLoaded) {
      //console.log(`Loading track ${this.src}`);
      this._isLoading = true;
    }

    //var source = this.ctx.createMediaElementSource(this.audio);
    //source.connect(this.ctx.destination);
    if (this.$audio.get(0)) {
      this.$audio
        .get(0)
        .play()
        .catch(error => {
          console.warn("Error playing audio:", error);
        });
    } else {
      this.audio.play();
    }
    //console.log("___remotePlaying variable", window.___remotePlaying);
    if (window.___remotePlaying) {
      this.audio.volume = 0;
      this.audio.muted = true;
    }
  }

  /**
   * Pauses current track
   *
   * @method pause
   */
  pause() {
    if (!this.isPlaying) return;
    //console.log(`Pausing track ${this.src}`);
    if (this.$audio.get(0)) {
      this.$audio.get(0).pause();
    } else {
      this.audio.pause();
    }
    this.isPlaying = false;
  }

  /**
   * Stops current track and releases audio
   *
   * @method stop
   */
  stop() {
    if (!this.audio) return;
    /*if (window.songHasInit) {
      this.seekTo(0);
    }*/
    this.pause();
    this.isFinished = true;
    if (window.ctx && window.ctx.state !== "closed") {
      window.ctx.close();
    }
    this.audio.removeEventListener("timeupdate", (e) => {
      this.onTimeUpdate(e);
    });
    this.destroy();
  }

  /**
   * Seeks to a new position within the track
   *
   * @method seekTo
   * @param {number} time the new position to seek to
   */
  seekTo(time: number) {
    if (!this.audio) return;
    if (isNaN(time)) return;
    window.dispatchEvent(new Event("seeking"));
    this.audio.currentTime = time;
  }

  /**
   * Releases audio resources
   *
   * @method destroy
   */
  destroy() {
    if (!this.audio) return;
    if (this.$audio.get(0)) {
      this.$audio.unbind("timeupdate error canplay playing ended durationchange");
    }
    this.audio = null;
    this.$audio = null;
  }
}
