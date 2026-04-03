import { Injectable } from "@angular/core";
import { AlertController } from "ionic-angular";
import { MessagesProvider } from "../messages/messages";

// CordovaOnly
import { LaunchReview } from '@ionic-native/launch-review';
// CordovaOnly

declare let window;

@Injectable()
export class AlertProvider {
  currentAlert;

  constructor(
    // CordovaOnly
    private review: LaunchReview,
    // CordovaOnly
    private alertCtrl: AlertController,
    private messages: MessagesProvider
  ) {
  }

  song(payload) {
    if (this.currentAlert) {
      this.currentAlert.dismiss();
    }
    this.currentAlert = this.alertCtrl.create({
      title: payload.title,
      cssClass: 'song-push-fix',
      message:
        '<img class="song-push-notification push-image" src="' +
        payload.icon +
        '">' +
        payload.body,
      buttons: [
        {
          text: "Cancel",
          role: "cancel"
        },
        {
          text: "Listen",
          handler: () => {
            let navTransition = this.currentAlert.dismiss();
            navTransition.then(() => {
              if (payload.customurl) {
                window.location.href = payload.customurl;
              } else if(payload.trackbyid) {
                this.messages.loadTrack(payload.trackbyid);
              } else {
                this.messages.changePage(JSON.parse(payload.change_page_data));
              }
            });
          }
        }
      ]
    });
    this.currentAlert.present();
  }

  needsReview() {
    // CordovaOnly
    if (!!window.cordova) {
      if (this.currentAlert) {
        this.currentAlert.dismiss();
      }
      this.currentAlert = this.alertCtrl.create({
        title: "Do You Like Our App?",
        message: "We noticed that you have used our app a decent amount. Would you like to leave a review in the app store?",
        buttons: [
          {
            text: "Cancel",
            role: "cancel"
          },
          {
            text: "Leave Review",
            handler: () => {
              this.leaveReview();
            }
          }
        ]
      });
      this.currentAlert.present();
    }
    // CordovaOnly
  }

  leaveReview() {
    // CordovaOnly
    if (!!window.cordova) {
      if (this.review.isRatingSupported()) {
        this.review.rating()
          .then(() => {}).catch(e => {
            console.error('Error launching review rating module', e);
          });
      } else {
        this.review.launch();
      }
    }
    // CordovaOnly
  }
}
