import { Pipe, PipeTransform } from "@angular/core";

import { MessagesProvider } from "../../providers/messages/messages";

@Pipe({
  name: "sortMusic"
})
export class SortMusicPipe implements PipeTransform {
  constructor(private messages: MessagesProvider) {}
  transform(input: any, args: string[]): any {
    if (input === null || typeof input === "undefined") {
      return;
    }
    if (args[0] !== "history-override") {
      let uniques = [];
      input = input.filter(item => {
        if (item && uniques.indexOf(item.srccors) === -1) {
          uniques.push(item.srccors);
          return true;
        } else {
          return false;
        }
      });
    }
    if (args[0] === "history-override") {
      return input;
    } else if (args[0] === "highestscore") {
      input.sort((a: any, b: any) => {
        if (a.musicblob > b.musicblob) {
          return -1;
        } else if (a.musicblob < b.musicblob) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "lowestscore") {
      input.sort((a: any, b: any) => {
        if (a.musicblob > b.musicblob) {
          return 1;
        } else if (a.musicblob < b.musicblob) {
          return -1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "mosthours") {
      input.sort((a: any, b: any) => {
        if (a.hoursNumberOne > b.hoursNumberOne) {
          return -1;
        } else if (a.hoursNumberOne < b.hoursNumberOne) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "leasthours") {
      input.sort((a: any, b: any) => {
        if (a.hoursNumberOne < b.hoursNumberOne) {
          return -1;
        } else if (a.hoursNumberOne > b.hoursNumberOne) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "mostplays") {
      input.sort((a: any, b: any) => {
        if (a.plays < b.plays) {
          return 1;
        } else if (a.plays > b.plays) {
          return -1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "leastplays") {
      input.sort((a: any, b: any) => {
        if (a.plays < b.plays) {
          return -1;
        } else if (a.plays > b.plays) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "mostfavorites") {
      input.sort((a: any, b: any) => {
        if (a.favorites < b.favorites) {
          return 1;
        } else if (a.favorites > b.favorites) {
          return -1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "leastfavorites") {
      input.sort((a: any, b: any) => {
        if (a.favorites < b.favorites) {
          return -1;
        } else if (a.favorites > b.favorites) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "artistnameaz") {
      input.sort((a: any, b: any) => {
        if (a.artist < b.artist) {
          return -1;
        } else if (a.artist > b.artist) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "artistnameza") {
      input.sort((a: any, b: any) => {
        if (a.artist > b.artist) {
          return -1;
        } else if (a.artist < b.artist) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "songnameaz") {
      input.sort((a: any, b: any) => {
        if (a.title < b.title) {
          return -1;
        } else if (a.title > b.title) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "songnameza") {
      input.sort((a: any, b: any) => {
        if (a.title > b.title) {
          return -1;
        } else if (a.title < b.title) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "oldest") {
      input.sort((a: any, b: any) => {
        if (a.firstSeen.toDate().getTime() > b.firstSeen.toDate().getTime()) {
          return -1;
        } else if (a.firstSeen.toDate().getTime() < b.firstSeen.toDate().getTime()) {
          return 1;
        } else {
          return 0;
        }
      });
    } else if (args[0] === "newest") {
      input.sort((a: any, b: any) => {
        if (a.firstSeen.toDate().getTime() < b.firstSeen.toDate().getTime()) {
          return -1;
        } else if (a.firstSeen.toDate().getTime() > b.firstSeen.toDate().getTime()) {
          return 1;
        } else {
          return 0;
        }
      });
    }
    this.messages.songRefresh();
    setTimeout(() => {
      this.messages.listChange();
    }, 10);
    return input;
  }
}
