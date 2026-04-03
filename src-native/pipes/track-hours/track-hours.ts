import { Pipe, PipeTransform } from '@angular/core';

/**
 * Generated class for the TrackHoursPipe pipe.
 *
 * See https://angular.io/api/core/Pipe for more info on Angular Pipes.
 */
@Pipe({
  name: 'trackHours',
})
export class TrackHoursPipe implements PipeTransform {
  /**
   * Takes a value and makes it lowercase.
   */
  transform(value: string, ...args) {
    let hours = parseInt(value);
    let returnString;
    if(hours > 72) {
      returnString = Math.floor(hours / 24) + 'd';
    } else {
      returnString = hours + 'h';
    }
    return returnString;
  }
}
