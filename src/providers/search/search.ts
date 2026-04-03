
import { switchMap } from 'rxjs/operators';
import { Injectable } from "@angular/core";
import { BehaviorSubject, combineLatest } from "rxjs";
import "rxjs/add/operator/switchMap";

import { CONFIG } from "../../constants/config";
import { MessagesProvider } from "../../providers/messages/messages";

declare let algoliasearch;
declare let window;
@Injectable()
export class SearchProvider {
  algolia;
  filter$;
  search;
  searchQuery$;
  prepareRepeats = 0;

  constructor(private messages: MessagesProvider) {
    this.init();
  }

  init() {
    this.algolia = algoliasearch(CONFIG.algolia.id, CONFIG.algolia.key);
    this.search = this.algolia.initIndex(CONFIG.algolia.index);
    this.searchQuery$ = this.messages.watchSearchQuery();
    this.filter$ = new BehaviorSubject(localStorage.getItem("defaultSortBy") === null ? "highestscore" : localStorage.getItem("defaultSortBy"));
  }

  prepareSearch(query) {
    if (typeof window.getView === "function") {
      if (window.getView() !== 'SearchPage') {
        this.messages.changePage({
          page: "search",
          term: query
        });
        this.messages.setSearchQuery({
          query: query,
          play: false
        });
      } else {
        this.messages.setSearchQuery({
          query: query,
          play: false
        });
      }
    } else {
      if (this.prepareRepeats < 14) {
        setTimeout(() => {
          this.prepareRepeats++;
          this.prepareSearch(query);
        }, 50);
      }
    }
  }

  playFromSearch(query) {
    if (typeof window.getView === "function") {
      if (window.getView() !== 'SearchPage') {
        this.messages.changePage({
          page: "search",
          term: query,
          autoplay: true
        });
        this.messages.setSearchQuery({
          query: query,
          play: true
        });
      } else {
        this.messages.setSearchQuery({
          query: query,
          play: true
        });
      }
    } else {
      if (this.prepareRepeats < 14) {
        setTimeout(() => {
          this.prepareRepeats++;
          this.playFromSearch(query);
        }, 50);
      }
    }
  }

  searchMusic() {
    return combineLatest([
      this.searchQuery$,
      this.filter$
    ]).pipe(switchMap(([query, orderBy]) =>
      this.search
        .search({
          query
        })
        .then(responses => {
          if (query !== false) {
            return responses.hits;
          } else {
            return [];
          }
        })
    ));
  }

  changeFilter(data) {
    this.filter$.next(data);
  }
}
