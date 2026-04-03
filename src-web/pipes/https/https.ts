import { Pipe, PipeTransform } from '@angular/core';

/**
 * Generated class for the HttpsPipe pipe.
 *
 * See https://angular.io/api/core/Pipe for more info on Angular Pipes.
 */
@Pipe({
  name: 'https',
})
export class HttpsPipe implements PipeTransform {
  /**
   * Takes a value and makes it lowercase.
   */
  transform(value: string) {
    if(!value) return;
    return value.replace('http://', 'https://');
  }
}
