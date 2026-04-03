import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'playlistDescription',
  pure: false
})
export class PlaylistDescriptionPipe implements PipeTransform {

  transform(value: any, ...args) {
    let what;
    if(value.channel === 'All Music') {
      what = 'popular music';
    } else if(value.channel === 'Popular') {
      what = 'popular music';
    } else {
      what = value.channel;
    }
    let text = 'Listening to <b>' + what + '</b> from ' + value.service;
    if(value.service === 'Favorites') {
      text = 'Listening to your favorites';
    } else if(value.service === 'History') {
      text = 'Listening to your play history';
    } else if(value.service === 'All' && value.channel === 'All') {
      text = 'Listening to <b>popular music</b>';
    }
    if(what === false || value.service === false) return '';
    return text;
  }
}
