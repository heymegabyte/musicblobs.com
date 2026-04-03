import { Injectable } from '@angular/core';
//import { Platform } from "ionic-angular";

// CordovaOnly
//import { AndroidPermissions } from '@ionic-native/android-permissions';
//import { ToastProvider } from "../toast/toast";
// CordovaOnly

//declare let window;

@Injectable()
export class AndroidPermissionsProvider {
  allPermissions = [];
  permissions: any = {};
  types = ['file', 'fileTransfer', 'media', 'ionic', 'controls', 'sharing', 'google', 'firebase'];

  constructor(
    // CordovaOnly
    //private androidPermissions: AndroidPermissions,
    //private toast: ToastProvider,
    // CordovaOnly
    //private platform: Platform
  ) {
    // CordovaOnly
    /*if(platform.is('android') && !!window.cordova) {
    this.permissions.file = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE];
    this.permissions.fileTransfer = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE];
    this.permissions.media = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE, androidPermissions.PERMISSION.RECORD_AUDIO, androidPermissions.PERMISSION.MODIFY_AUDIO_SETTINGS, androidPermissions.PERMISSION.READ_PHONE_STATE];
    this.permissions.ionic = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE, androidPermissions.PERMISSION.ACCESS_NETWORK_STATE];
    this.permissions.controls = [androidPermissions.PERMISSION.READ_EXTERNAL_STORAGE, androidPermissions.PERMISSION.RECORD_AUDIO, androidPermissions.PERMISSION.MODIFY_AUDIO_SETTINGS, androidPermissions.PERMISSION.READ_PHONE_STATE];
    this.permissions.sharing = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE];
    this.permissions.google = [androidPermissions.PERMISSION.GET_ACCOUNTS, androidPermissions.PERMISSION.USE_CREDENTIALS];
    this.permissions.firebase = [androidPermissions.PERMISSION.INTERNET, androidPermissions.PERMISSION.ACCESS_NETWORK_STATE, androidPermissions.PERMISSION.WAKE_LOCK];
    this.allPermissions = [androidPermissions.PERMISSION.WRITE_EXTERNAL_STORAGE, androidPermissions.PERMISSION.RECORD_AUDIO, androidPermissions.PERMISSION.MODIFY_AUDIO_SETTINGS, androidPermissions.PERMISSION.READ_PHONE_STATE, androidPermissions.PERMISSION.ACCESS_NETWORK_STATE, androidPermissions.PERMISSION.READ_EXTERNAL_STORAGE, androidPermissions.PERMISSION.GET_ACCOUNTS, androidPermissions.PERMISSION.USE_CREDENTIALS, androidPermissions.PERMISSION.INTERNET, androidPermissions.PERMISSION.WAKE_LOCK];
    for(const permission of this.allPermissions) {
      androidPermissions.checkPermission(permission).then(status => {
        console.log('Permission ' + permission, status.hasPermission);
        if(status.hasPermission) {
          for(const type of this.types) {
            const indexesToRemove = [];
            for(let i = 0; i < this.permissions[type].length; i++) {
              if(permission === this.permissions[type][i]) {
                indexesToRemove.unshift(i);
              }
            }
            for(const item of indexesToRemove) {
              this.permissions[type].splice(item, 1);
            }
          }
        }
      });
    }
    console.log(this.permissions);
  }*/
    // CordovaOnly
  }

  handlePermissions(type, failMessage?, infoMessage?) {
    return new Promise((resolve, reject) => {
      resolve();
      /*if (!!window.cordova && this.platform.is('android')) {
        if (infoMessage) {
          this.toast.create({ message: infoMessage });
        }
        if (this.permissions[type].length > 1) {
          this.androidPermissions.requestPermissions(this.allPermissions).then(status => {
            console.log('Status', status.hasPermission);
            if (status.hasPermission) {
              resolve(true);
            } else {
              if (failMessage) {
                this.toast.create({ message: failMessage });
              }
              console.log('Failed to get permission for type ' + type);
            }
          }).catch(e => {
            if (failMessage) {
              this.toast.create({ message: failMessage });
            }
            console.error('Failed to check for permissions for type ' + type, e);
            resolve(false);
          })
        } else if (this.permissions[type].length === 1) {
          this.androidPermissions.requestPermissions(this.allPermissions).then(status => {
            if (status.hasPermission) {
              resolve(true);
            } else {
              if (failMessage) {
                this.toast.create({ message: failMessage });
              }
              console.log('Failed to get permission for type ' + type);
            }
          }).catch(e => {
            if (failMessage) {
              this.toast.create({ message: failMessage });

            }
            console.error('Failed to request permission for type ' + type, e);
          });
        } else {
          resolve(true);
        }
      } else {
        resolve(true);
      }*/
    });
  }

}
