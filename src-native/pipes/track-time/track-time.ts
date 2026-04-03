import { Pipe, PipeTransform } from "@angular/core";

@Pipe({
  name: "trackTime"
})
export class TrackTimePipe implements PipeTransform {
  transform(value: string, ...args) {
    if(parseInt(value).toString() === 'NaN') value = '0.0001';
    let progress = parseInt(value);
    const overHourLong = 3600 < progress;
    let hours;
    if (overHourLong) {
      hours = Math.floor(progress / 3600);
      progress = progress - hours * 3600;
    }
    const minutes = Math.floor(progress / 60);
    progress = progress - minutes * 60
    const seconds = progress;
    if (overHourLong) {
      return (
        this.prettyPrint(hours, "0", 1) +
        ":" +
        this.prettyPrint(minutes, "0", 2) +
        ":" +
        this.prettyPrint(seconds, "0", 2)
      );
    } else {
      const minuteDigits = minutes > 9 ? 2 : 1;
      return (
        this.prettyPrint(minutes, "0", minuteDigits) +
        ":" +
        this.prettyPrint(seconds, "0", 2)
      );
    }
  }

  prettyPrint(string, padding, length) {
    return (new Array(length + 1).join(padding) + string).slice(-length);
  }
}
