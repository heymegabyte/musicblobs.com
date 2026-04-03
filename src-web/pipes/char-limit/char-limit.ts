import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  name: "charLimit"
})
export class CharLimitPipe implements PipeTransform {
  /**
   * Takes a value and makes it lowercase.
   */
  transform(value: string, ...args) {
    if (value) {
      if (value.length > args[0]) {
        return value.substring(0, args[0] - 3) + "...";
      } else {
        return value;
      }
    } else {
      return value;
    }
  }
}
