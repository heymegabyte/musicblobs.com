import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ChangeDetectionStrategy
} from "@angular/core";

import { ActionSheetProvider } from "../../providers/action-sheet/action-sheet";
import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";

declare let window;

@Component({
  selector: "visualizer-progress",
  templateUrl: "visualizer-progress.html",
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VisualizerProgressComponent implements OnInit, OnDestroy {
  @Input("favorite") isFavorite;
  ignoreSeek: boolean = false;
  mouseProgress: number = 0;
  mouseDown: boolean = false;
  progressCalculating: boolean = false;
  open: boolean = false;
  metaCycle;
  mobileShowIndex = 0;
  songChange$;
  disableTransition: boolean = false;
  _refresher;
  modTrackPlays: number = 0;

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private actionSheet: ActionSheetProvider,
    public authService: LoginProvider,
    private cd: ChangeDetectorRef,
    private messages: MessagesProvider
  ) { }

  handleDate(date) {
    if (typeof date === "string") {
      return new Date(date);
    } else {
      return date.toDate();
    }
  }

  ngOnInit() {
    this.songChange$ = this.messages.watchSongChange().subscribe(() => {
      this.disableTransition = true;
      this.cd.markForCheck();
      setTimeout(() => {
        this.disableTransition = false;
        this.cd.markForCheck();
      }, 0);
    });
    this.checkMobileMeta();
    this.metaCycle = setInterval(() => {
      this.checkMobileMeta();
    }, 5000);
    this.cd.markForCheck();
    this._refresher = setInterval(() => {
      this.cd.markForCheck();
    }, 200);
  }

  checkMobileMeta() {
    if (
      this.mobileShowIndex === 4 &&
      !this.isSortedByDate() &&
      !this.isSortedByHours()
    ) {
      this.mobileShowIndex = 0;
    }
    if (this.mobileShowIndex === 0) {
      this.mobileShowIndex = 1;
    } else if (this.mobileShowIndex === 1) {
      this.mobileShowIndex = 2;
    } else if (this.mobileShowIndex === 2) {
      this.mobileShowIndex = 4;
    } else if (this.mobileShowIndex === 4) {
      this.mobileShowIndex = 0;
    }
  }

  fixToggle() {
    if (this.audioPlayer.isSongPlaying()) {
      this.mouseProgress = this.audioPlayer.getProgress();
    }
  }

  getProgress() {
    if (!this.progressCalculating) {
      this.fixToggle();
      return this.audioPlayer.getProgress();
    }
  }

  isSortedByHours() {
    return (
      this.actionSheet.sortBy === "mosthours" ||
      this.actionSheet.sortBy === "leasthours"
    );
  }

  isSortedByDate() {
    return (
      this.actionSheet.sortBy === "newest" ||
      this.actionSheet.sortBy === "oldest"
    );
  }

  currentTime() {
    return this.audioPlayer.getProgress();
  }

  totalTime() {
    return this.audioPlayer.getDuration();
  }

  setProgress(event: MouseEvent) {
    if (!this.ignoreSeek) {
      this.audioPlayer.seekTo(this.progressMouseDown(event));
      this.mouseDown = false;
    }
    this.ignoreSeek = false;
    this.progressCalculating = true;
    setTimeout(() => {
      this.progressCalculating = false;
    }, 1000);
  }

  progressMouseDown(event: MouseEvent) {
    if (!this.ignoreSeek) {
      this.mouseDown = true;
      let completeProgress = window.innerWidth;
      let currentProgress = event.clientX;
      this.mouseProgress =
        (currentProgress / completeProgress) * this.getDuration();
      return this.mouseProgress;
    }
  }

  progressMouseMove(event: MouseEvent) {
    if (this.mouseDown) {
      this.progressMouseDown(event);
    }
  }

  progressMouseLeave(event: MouseEvent) {
    if (this.mouseDown) {
      this.setProgress(event);
    }
  }

  progressWidth() {
    if (this.disableTransition) {
      return 0;
    } else {
      if (this.mouseDown || !this.audioPlayer.isSongPlaying()) {
        return this.mouseProgress / this.getDuration();
      } else {
        return this.getProgress() / this.getDuration();
      }
    }
  }

  getDuration() {
    return this.audioPlayer.getDuration();
  }

  ngOnDestroy() {
    clearInterval(this.metaCycle);
    this.songChange$.unsubscribe();
  }
}
