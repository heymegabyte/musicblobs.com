import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'blobScore',
})
export class BlobScorePipe implements PipeTransform {
  transform(value: number) {
    if(!value) {
      return 0;
    }
    return value > 999 ? (value / 1000).toFixed(1) + 'k' : value;
  }
}
