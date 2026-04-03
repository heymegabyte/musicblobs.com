import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'convertToMegabytes',
})
export class ConvertToMegabytesPipe implements PipeTransform {
  transform(value: string, ...args) {
    return (parseInt(value) / 1024 / 1024).toFixed(2);
  }
}
