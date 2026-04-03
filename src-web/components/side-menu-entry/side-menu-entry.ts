import { Component, Input, ChangeDetectionStrategy, OnDestroy, ChangeDetectorRef } from '@angular/core';

import { AngularFireAuth } from "@angular/fire/auth";

@Component({
  selector: 'side-menu-entry',
  templateUrl: 'side-menu-entry.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SideMenuEntryComponent implements OnDestroy {
  @Input('channelInfo') channel: any;
  auth$;
  uid = '';

  constructor(private afAuth: AngularFireAuth, private cd: ChangeDetectorRef) {
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (user) {
        const currentUser = user;
        if (currentUser && currentUser.uid) {
          this.uid = currentUser.uid;
        }
        this.cd.markForCheck();
      }
    }, err => {
      console.error('side-menu-entry.ts 25', err);
    });
  }

  getChannelIconSrc(service: string) {
    let serviceLowercase = service.toLowerCase();
    if (serviceLowercase === 'hypem') {
      return '/assets/icon/hypem.png';
    } else if (serviceLowercase === 'soundcloud') {
      return '/assets/icon/soundcloud.png';
    } else if (serviceLowercase === 'musicblobs') {
      return '/assets/icon/favicon-32x32.png';
    }
  }

  getUrl() {
    if (this.channel.service) {
      let serviceLowercase = this.channel.service.toLowerCase();
      if (serviceLowercase === 'musicblobs') {
        return "https://musicblobs.com/home";
      } else if (serviceLowercase === 'hypem' || serviceLowercase === 'soundcloud') {
        return "https://musicblobs.com/chart/" + serviceLowercase + '/' + this.channel.slug;
      } else if (this.channel === 'history') {
        return "https://musicblobs.com/history/" + this.uid;
      } else if (this.channel === 'favorites') {
        return "https://musicblobs.com/favorites/" + this.uid;
      } else if (this.channel === 'dashboard') {
        return "https://musicblobs.com/home/" + this.uid;
      } else if (this.channel === 'uploads') {
        return "https://musicblobs.com/uploads";
      } else if (this.channel === 'user-uploads') {
        return "https://musicblobs.com/uploads/" + this.uid;
      }
    }
  }

  getMenuTitle() {
    if (this.channel === 'history') {
      return 'Play History';
    } else if (this.channel === 'favorites') {
      return 'Favorites';
    } else if (this.channel === 'dashboard') {
      return 'Dashboard';
    } else if (this.channel === 'uploads') {
      return 'User Uploads';
    } else if (this.channel === 'user-uploads') {
      return 'Your Uploads';
    }
  }

  getIconName() {
    if (this.channel === 'history') {
      return 'time';
    } else if (this.channel === 'favorites') {
      return 'heart';
    } else if (this.channel === 'dashboard') {
      return 'home';
    } else if (this.channel.slug === 'uploads') {
      return 'people';
    } else if (this.channel === 'user-uploads') {
      return 'cloud-upload';
    }
  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }

}
