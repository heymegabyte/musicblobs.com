import { NgModule } from "@angular/core";
import { IonicModule } from "ionic-angular";
import { MomentModule } from 'ngx-moment';

import { PlayerComponent } from "./player/player";
import { SongComponent } from "./song/song";
import { PipesModule } from "../pipes/pipes.module";
import { NavButtonsComponent } from "./nav-buttons/nav-buttons";
import { DirectivesModule } from "../directives/directives.module";
import { SideMenuEntryComponent } from "./side-menu-entry/side-menu-entry";
import { SearchBarComponent } from "./search-bar/search-bar";
import { PageTitleComponent } from './page-title/page-title';
import { LogoComponent } from './logo/logo';
import { VisualizerProgressComponent } from './visualizer-progress/visualizer-progress';

import { SwiperModule } from 'ngx-swiper-wrapper';
import { ClipboardModule } from 'ngx-clipboard';
import { AudioControlBarComponent } from './audio-control-bar/audio-control-bar';
import { MusicCardComponent } from './music-card/music-card';
import { MusicListFooterComponent } from './music-list-footer/music-list-footer';
import { HistoryFilterFooterComponent } from './history-filter-footer/history-filter-footer';
import { EmailLoginComponent } from './email-login/email-login';
import { MiniMessageComponent } from './mini-message/mini-message';
import { PasswordResetComponent } from './password-reset/password-reset';
import { MissingUsernameComponent } from './missing-username/missing-username';
import { SettingsEmailConnectComponent } from './settings-email-connect/settings-email-connect';
import { SettingsPhoneConnectComponent } from './settings-phone-connect/settings-phone-connect';
import { AvatarCropperComponent } from './avatar-cropper/avatar-cropper';
import { DashboardFooterComponent } from './dashboard-footer/dashboard-footer';
import { NotifyPanelComponent } from './notify-panel/notify-panel';
import { SongMetaComponent } from './song-meta/song-meta';
import { UploadTrackComponent } from './upload-track/upload-track';
import { SubmitLinkComponent } from './submit-link/submit-link';

@NgModule({
  declarations: [
    PlayerComponent,
    SongComponent,
    NavButtonsComponent,
    SideMenuEntryComponent,
    SearchBarComponent,
    PageTitleComponent,
    LogoComponent,
    VisualizerProgressComponent,
    AudioControlBarComponent,
    MusicCardComponent,
    MusicListFooterComponent,
    HistoryFilterFooterComponent,
    EmailLoginComponent,
    MiniMessageComponent,
    PasswordResetComponent,
    MissingUsernameComponent,
    SettingsEmailConnectComponent,
    SettingsPhoneConnectComponent,
    AvatarCropperComponent,
    DashboardFooterComponent,
    NotifyPanelComponent,
    SongMetaComponent,
    UploadTrackComponent,
    SubmitLinkComponent
  ],
  imports: [IonicModule, PipesModule, DirectivesModule, SwiperModule, MomentModule, ClipboardModule],
  exports: [
    PlayerComponent,
    SongComponent,
    NavButtonsComponent,
    SideMenuEntryComponent,
    SearchBarComponent,
    PageTitleComponent,
    LogoComponent,
    VisualizerProgressComponent,
    AudioControlBarComponent,
    MusicCardComponent,
    MusicListFooterComponent,
    HistoryFilterFooterComponent,
    EmailLoginComponent,
    MiniMessageComponent,
    PasswordResetComponent,
    MissingUsernameComponent,
    SettingsEmailConnectComponent,
    SettingsPhoneConnectComponent,
    AvatarCropperComponent,
    DashboardFooterComponent,
    NotifyPanelComponent,
    SongMetaComponent,
    UploadTrackComponent,
    SubmitLinkComponent
  ]
})
export class ComponentsModule {}
