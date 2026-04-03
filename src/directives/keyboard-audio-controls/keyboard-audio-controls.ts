import { Directive, HostListener } from "@angular/core";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";

declare let $: any;

export enum KEY_CODE {
  RIGHT_ARROW = 39,
  LEFT_ARROW = 37,
  UP_ARROW = 38,
  DOWN_ARROW = 40,
  ENTER = 13,
  SPACE = 32,
  ESCAPE = 27
}

@Directive({
  selector: "[keyboard-audio-controls]" // Attribute selector
})
export class KeyboardAudioControlsDirective {
  constructor(
    private audioPlayer: AudioPlayerProvider
  ) {}

  @HostListener("window:keydown", ["$event"])
  keyEvent(event: KeyboardEvent) {
    if (this.audioPlayer.playerOpen && $('input:focus').length == 0 && $('textarea:focus').length == 0) {
      switch (event.keyCode) {
        case KEY_CODE.RIGHT_ARROW:
          this.audioPlayer.nextTrack();
          break;
        case KEY_CODE.LEFT_ARROW:
          this.audioPlayer.previousTrack();
          break;
        case KEY_CODE.ENTER:
        case KEY_CODE.SPACE:
          if (!$(".searchbar-input").is(":focus")) {
            event.preventDefault();
            this.audioPlayer.togglePlay();
          }
        case KEY_CODE.ESCAPE:
          if (window.location.pathname.substring(0, 5) === "/home") {
            this.audioPlayer.pauseSong();
          }
          break;
      }
    }
  }
}
