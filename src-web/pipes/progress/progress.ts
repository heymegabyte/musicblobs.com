import { Pipe, PipeTransform } from '@angular/core';

declare let window;

/**
 * Generated class for the ProgressPipe pipe.
 *
 * See https://angular.io/api/core/Pipe for more info on Angular Pipes.
 */
@Pipe({
  name: 'progress',
})

export class ProgressPipe implements PipeTransform {
  /**
   * Takes a value and makes it lowercase.
   */
  transform(value: number) {
    if (value === null) {
      return '0px';
    } else {
      if(window.innerWidth > 500) {
        return value * (window.innerWidth - 100) + 'px';
      } else if(window.innerWidth > 400) {
        return value * (window.innerWidth - 85) + 'px';
      } else {
        return value * (window.innerWidth - 70) + 'px';
      }
    }
  }
}
