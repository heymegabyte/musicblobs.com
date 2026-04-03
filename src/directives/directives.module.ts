import { NgModule } from "@angular/core";
import { WaveformDirective } from "./waveform/waveform";
import { KeyboardAudioControlsDirective } from "./keyboard-audio-controls/keyboard-audio-controls";
import { AppKeyboardDirective } from "./app-keyboard/app-keyboard";
import { IdleTimerDirective } from './idle-timer/idle-timer';
import { RippleEffectDirective } from './ripple-effect/ripple-effect';
import { SelectAllDirective } from './select-all/select-all';
import { DebounceClickDirective } from './haptic-feed-back-android/haptic-feed-back-android';

@NgModule({
  declarations: [
    WaveformDirective,
    KeyboardAudioControlsDirective,
    AppKeyboardDirective,
    IdleTimerDirective,
    RippleEffectDirective,
    SelectAllDirective,
    DebounceClickDirective
  ],
  imports: [],
  exports: [
    WaveformDirective,
    KeyboardAudioControlsDirective,
    AppKeyboardDirective,
    IdleTimerDirective,
    RippleEffectDirective,
    SelectAllDirective,
    DebounceClickDirective
  ]
})
export class DirectivesModule {}
