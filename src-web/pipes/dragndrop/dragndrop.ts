import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dragndrop',
})
export class DragndropPipe implements PipeTransform {

  transform(input: any, args: string[]): any {
    if (input === null || typeof input === "undefined") {
      return;
    }
    if (args[0] === "dragndrop") {
      input.sort((a: any, b: any) => {
        if (a.sortindex < b.sortindex) {
          return 1;
        } else if (a.sortindex > b.sortindex) {
          return -1;
        } else {
          return 0;
        }
      });
      return input;
    } else {
      return input;
    }
  }
}
