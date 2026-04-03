import { NgModule } from '@angular/core';
import { SortMusicPipe } from './sort-music/sort-music';
import { KeysPipe } from './keys/keys';
import { ProgressPipe } from './progress/progress';
import { HttpsPipe } from './https/https';
import { TrackHoursPipe } from './track-hours/track-hours';
import { CharLimitPipe } from './char-limit/char-limit';
import { BlobScorePipe } from './blob-score/blob-score';
import { SafeHtmlPipe } from './safe-html/safe-html';
import { TrackTimePipe } from './track-time/track-time';
import { PlaylistDescriptionPipe } from './playlist-description/playlist-description';
import { ShufflePipe } from './shuffle/shuffle';
import { DragndropPipe } from './dragndrop/dragndrop';
import { ConvertToMegabytesPipe } from './convert-to-megabytes/convert-to-megabytes';

@NgModule({
	declarations: [SortMusicPipe,
    KeysPipe,
    ProgressPipe,
    HttpsPipe,
    TrackHoursPipe,
    CharLimitPipe,
    BlobScorePipe,
    SafeHtmlPipe,
    TrackTimePipe,
    PlaylistDescriptionPipe,
    ShufflePipe,
    DragndropPipe,
    ConvertToMegabytesPipe],
	imports: [],
	exports: [SortMusicPipe,
    KeysPipe,
    ProgressPipe,
    HttpsPipe,
    TrackHoursPipe,
    CharLimitPipe,
    BlobScorePipe,
    SafeHtmlPipe,
    TrackTimePipe,
    PlaylistDescriptionPipe,
    ShufflePipe,
    DragndropPipe,
    ConvertToMegabytesPipe]
})
export class PipesModule {}
