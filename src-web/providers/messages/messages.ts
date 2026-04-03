import { Injectable } from "@angular/core";
import { Observable, Subject, BehaviorSubject } from "rxjs";

@Injectable()
export class MessagesProvider {
  private changePageSubject = new Subject<any>();
  private allMusicSubject = new Subject<any>();
  private favoritesPageSubject = new BehaviorSubject<any>(false);
  private uploadsPageSubject = new BehaviorSubject<any>(false);
  private trackFinishedSubject = new Subject<any>();
  private waitUntilNextTrackSubject = new Subject<any>();
  public audioPlayerCommandSubject = new Subject<any>();
  private shareCommandSubject = new Subject<any>();
  private favoriteCommandSubject = new Subject<any>();
  private songRefreshSubject = new Subject<any>();
  private updateLoginMenuSubject = new Subject<any>();
  private songChangeSubject = new Subject<any>();
  private songPlayStatusSubject = new Subject<any>();
  private userCreatedSubject = new Subject<any>();
  private historyReadySubject = new BehaviorSubject<any>(false);
  private listChangeSubject = new Subject<any>();
  private searchClickSubject = new Subject<any>();
  private searchQuerySubject = new BehaviorSubject<any>(false);
  private favoriteUpdatesSubject = new Subject<any>();
  private makeZeroProgressSubject = new Subject<any>();
  private trackPlayingSubject = new Subject<any>();
  private shufflePlaylistSubject = new Subject<any>();
  private sortChangedSubject = new Subject<any>();
  private dataLoadedSubject = new Subject<any>();
  private contentScrollSubject = new Subject<any>();
  _contentScrollThrottle;
  contentScrollCanMessage: boolean = true;
  private emailLoginSubject = new Subject<any>();
  private closeLoginSubject = new Subject<any>();
  private missingUsernameSubject = new Subject<any>();
  private openSettingsEmailLoginSubject = new Subject<any>();
  private openSettingsPhoneLoginSubject = new Subject<any>();
  private openAvatarCropperSubject = new Subject<any>();
  private avatarReadySubject = new BehaviorSubject<any>(false);
  private songMetaSubject = new Subject<any>();
  private uploadTrackSubject = new Subject<any>();
  private externalSearchQuerySubject = new BehaviorSubject<any>({
    query: false,
    play: false
  });
  private loadTrackSubject = new Subject<any>();
  private homeSliderSubject = new Subject<any>();
  private audioFavoritesSubject = new Subject<any>();
  private appLinkSubject = new Subject<any>();
  private contactFormSubject = new Subject<any>();
  private submitLinkSubject = new Subject<any>();
  private updateSettingsProvidersSubject = new Subject<any>();

  constructor() { }

  notifyUploadsPage(status) {
    this.uploadsPageSubject.next(status);
  }

  watchUploadsUpdates(): Observable<any> {
    return this.uploadsPageSubject.asObservable();
  }

  uploadTrack() {
    this.uploadTrackSubject.next();
  }

  watchUploadTrack() {
    return this.uploadTrackSubject.asObservable();
  }
  openSongMeta(track) {
    this.songMetaSubject.next(track);
  }

  watchSongMeta() {
    return this.songMetaSubject.asObservable();
  }
  avatarReady(isReady) {
    this.avatarReadySubject.next(isReady);
  }

  watchAvatarReady() {
    return this.avatarReadySubject.asObservable();
  }

  openAvatarCropper() {
    this.openAvatarCropperSubject.next();
  }

  watchOpenAvatarCropper() {
    return this.openAvatarCropperSubject.asObservable();
  }

  openSettingsEmailLogin() {
    this.openSettingsEmailLoginSubject.next();
  }

  watchOpenSettingsEmailLogin() {
    return this.openSettingsEmailLoginSubject.asObservable();
  }

  openSettingsPhoneLogin() {
    this.openSettingsPhoneLoginSubject.next();
  }

  watchOpenSettingsPhoneLogin() {
    return this.openSettingsPhoneLoginSubject.asObservable();
  }

  missingUsername(data) {
    setTimeout(() => {
      this.missingUsernameSubject.next(data);
    }, 50000);
  }

  watchMissingUsername() {
    return this.missingUsernameSubject.asObservable();
  }

  closeLogin() {
    this.closeLoginSubject.next();
  }

  watchCloseLogin() {
    return this.closeLoginSubject.asObservable();
  }

  openEmailLogin() {
    this.emailLoginSubject.next();
  }

  watchOpenEmailLogin() {
    return this.emailLoginSubject.asObservable();
  }

  contentScroll() {
    if (this.contentScrollCanMessage) {
      this.contentScrollSubject.next();
      this.contentScrollCanMessage = false;
      this._contentScrollThrottle = setTimeout(() => {
        this.contentScrollCanMessage = true;
      }, 500);
    }
  }

  watchContentScroll() {
    return this.contentScrollSubject.asObservable();
  }

  dataLoaded() {
    this.dataLoadedSubject.next();
  }

  watchDataLoaded() {
    return this.dataLoadedSubject.asObservable();
  }

  sortChanged() {
    this.sortChangedSubject.next();
  }

  watchSortChange() {
    return this.sortChangedSubject.asObservable();
  }

  shufflePlaylist() {
    this.shufflePlaylistSubject.next();
  }

  watchShuffle() {
    return this.shufflePlaylistSubject.asObservable();
  }

  trackPlaying() {
    this.trackPlayingSubject.next();
  }

  watchTrackPlaying() {
    return this.trackPlayingSubject.asObservable();
  }

  makeZeroProgress() {
    this.makeZeroProgressSubject.next();
  }

  watchMakeZeroProgress() {
    return this.makeZeroProgressSubject.asObservable();
  }

  favoriteUpdate(song) {
    this.favoriteUpdatesSubject.next(song);
  }

  watchFavoriteUpdates() {
    return this.favoriteUpdatesSubject.asObservable();
  }

  newSearchQuery(query) {
    this.searchQuerySubject.next(query);
  }

  watchSearchQuery() {
    return this.searchQuerySubject.asObservable();
  }

  searchClicked() {
    this.searchClickSubject.next();
  }

  watchSearchClicked() {
    return this.searchClickSubject.asObservable();
  }

  listChange() {
    this.listChangeSubject.next();
  }

  watchListChange(): Observable<any> {
    return this.listChangeSubject.asObservable();
  }

  historyReady(isHistoryReady) {
    this.historyReadySubject.next(isHistoryReady);
  }

  watchHistoryReady(): Observable<any> {
    return this.historyReadySubject.asObservable();
  }

  userCreated(isUserCreated) {
    this.userCreatedSubject.next(isUserCreated);
  }

  watchUserCreated(): Observable<any> {
    return this.userCreatedSubject.asObservable();
  }

  updateLoginMenu() {
    this.updateLoginMenuSubject.next();
  }

  watchUpdateLoginMenu(): Observable<any> {
    return this.updateLoginMenuSubject.asObservable();
  }

  notifySongChange() {
    this.songChangeSubject.next();
  }

  watchSongChange() {
    return this.songChangeSubject.asObservable();
  }

  notifyPlayStatusChange() {
    this.songPlayStatusSubject.next();
  }

  watchSongPlayStatus() {
    return this.songPlayStatusSubject.asObservable();
  }

  songRefresh() {
    this.songRefreshSubject.next();
  }

  watchSongRefresh(): Observable<any> {
    return this.songRefreshSubject.asObservable();
  }

  changePage(pageDetails) {
    this.changePageSubject.next(pageDetails);
  }

  watchChangePageRequests(): Observable<any> {
    return this.changePageSubject.asObservable();
  }

  updateAllMusicList(allMusic) {
    this.allMusicSubject.next(allMusic);
  }

  watchAllMusic(): Observable<any> {
    return this.allMusicSubject.asObservable();
  }

  notifyFavoritesPage(status) {
    this.favoritesPageSubject.next(status);
  }

  watchFavoritesUpdates(): Observable<any> {
    return this.favoritesPageSubject.asObservable();
  }

  trackFinished() {
    this.trackFinishedSubject.next();
  }

  watchTrackFinished(): Observable<any> {
    return this.trackFinishedSubject.asObservable();
  }

  waitUntilNextTrack() {
    this.waitUntilNextTrackSubject.next();
  }

  watchWaitUntilNextTrack(): Observable<any> {
    return this.waitUntilNextTrackSubject.asObservable();
  }

  sendFavoriteRequest(command) {
    this.favoriteCommandSubject.next(command);
  }

  watchFavoriteRequests() {
    return this.favoriteCommandSubject.asObservable();
  }

  sendShareRequest(command) {
    this.shareCommandSubject.next(command);
  }

  watchShareRequests() {
    return this.shareCommandSubject.asObservable();
  }

  sendAudioPlayerCommand(command) {
    this.audioPlayerCommandSubject.next(command);
  }

  watchAudioPlayerCommands() {
    return this.audioPlayerCommandSubject.asObservable();
  }

  setSearchQuery(data) {
    this.externalSearchQuerySubject.next(data);
  }

  watchExternalSearchQuery() {
    return this.externalSearchQuerySubject.asObservable();
  }

  loadTrack(data) {
    this.loadTrackSubject.next(data);
  }

  watchLoadTrack() {
    return this.loadTrackSubject.asObservable();
  }

  updateHomeSlider() {
    this.homeSliderSubject.next();
  }

  watchUpdateHomeSlider() {
    return this.homeSliderSubject.asObservable();
  }

  audioFavoriteRequest(data) {
    this.audioFavoritesSubject.next(data);
  }

  watchAudioFavoriteRequests() {
    return this.audioFavoritesSubject.asObservable();
  }

  openAppLink() {
    this.appLinkSubject.next();
  }

  watchOpenAppLink() {
    return this.appLinkSubject.asObservable();
  }

  openContactForm(data) {
    this.contactFormSubject.next(data);
  }

  watchOpenContactForm() {
    return this.contactFormSubject.asObservable();
  }

  openSubmitLink(data = null) {
    this.submitLinkSubject.next(data);
  }

  watchSubmitLink() {
    return this.submitLinkSubject.asObservable();
  }

  updateSettingsProviders() {
    this.updateSettingsProvidersSubject.next();
  }

  watchUpdateSettingsProviders() {
    return this.updateSettingsProvidersSubject.asObservable();
  }
}
