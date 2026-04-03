import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  name: "shuffle"
})
export class ShufflePipe implements PipeTransform {
  constructor() {}

  transform(input: any, arg: string[]) {
    if (input === null || typeof input === "undefined") {
      return;
    }
    for (var i = 0; i < input.length; i++) {
      input[i].index = i;
    }
    if (typeof arg[0] === "number" && arg[1] < arg[0]) {
      input = input.sort((a, b) => {
        let aString;
        let bString;
        if (a.hasOwnProperty("retrievedAt")) {
          aString = parseInt(a.retrievedAt) + parseInt(a.randomID);
        } else {
          aString = 10000 - a.index;
        }
        if (b.hasOwnProperty("retrievedAt")) {
          bString = parseInt(b.retrievedAt) + parseInt(b.randomID);
        } else {
          bString = 10000 - b.index;
        }
        return bString - aString;
      });
    } else {
      input = input.sort((a, b) => {
        return a.index - b.index;
      });
    }
    return input;
  }
}
