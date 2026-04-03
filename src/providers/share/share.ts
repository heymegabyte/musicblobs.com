import { Injectable, OnDestroy } from "@angular/core";
import { Platform } from "ionic-angular";
// CordovaOnly
import { SocialSharing } from "@ionic-native/social-sharing";
import { AppAvailability } from "@ionic-native/app-availability";
import { AndroidPermissionsProvider } from "../android-permissions/android-permissions";
import { MessagesProvider } from "../messages/messages";
// CordovaOnly

import { CONFIG } from "../../constants/config";
import { PushProvider } from "../push/push";

declare let window;
//declare let $;

@Injectable()
export class ShareProvider implements OnDestroy {
  popupHeight;
  popupWidth;
  shareRequests$;

  constructor(
    // CordovaOnly
    private socialSharing: SocialSharing,
    private appAvailability: AppAvailability,
    private androidPermissions: AndroidPermissionsProvider,
    private messages: MessagesProvider,
    // CordovaOnly
    private platform: Platform,
    private pushNotifications: PushProvider
  ) {
    // CordovaOnly
    this.init();
    // CordovaOnly
  }

  ngOnDestroy() {
    if (this.shareRequests$) this.shareRequests$.unsubscribe();
  }

  init() {
    // CordovaOnly
    this.shareRequests$ = this.messages.watchShareRequests().subscribe(data => {
      if (data.message === 'music-controls-share') {
        const track = window.lastTrackPlayed;
        this.share("https://musicblobs.com/visualizer/" + encodeURIComponent(track.id), "track", track);
      }
    });
    // CordovaOnly
  }

  share(url, type, data) {
    // CordovaOnly
    this.androidPermissions.handlePermissions('share').then(() => {
      this.pushNotifications.subscribeToTopic('sharer');
      let options;
      let track;
      let image = "https://musicblobs.com/assets/images/default-opengraph.jpg";
      let desc = "Check out Music Blobs - you'll love it!";
      if (type === "track") {
        track = data;
        if (track.shorturl) {
          url = track.shorturl;
        }
        desc = 'Listen to ' + track.title;
        if (track.artist) {
          desc = desc + ' by ' + track.artist;
        }
        desc = desc + ' | Music Blobs';
        image = "https://og.musicblobs.com/" + track.fileid + ".jpg";
        options = {
          message:
            "Check out this song on https://musicblobs.com - it's a new service for finding trending SoundCloud music.",
          subject: desc,
          url: this.scrubUrl(url),
          files: [image],
          chooserTitle: "Thanks for sharing!"
        };
      } else if (type === "page") {
        if (data.title) {
          desc = data.title;
        }
        if (data.image) {
          image = data.image;
        }
        if (data.shorturl) {
          url = data.shorturl;
        }
        options = {
          message:
            "Check out this page on https://musicblobs.com - it's a new service for finding trending SoundCloud music.",
          subject: desc,
          url: this.scrubUrl(url),
          files: [image],
          chooserTitle: "Thanks for sharing!"
        };
      } else if (type === "profile") {
        desc = window.shareProfileMessage;
        options = {
          message:
            "Check out my personalized page on Music Blobs - fun fun.",
          subject: desc,
          url: this.scrubUrl(url),
          files: [image],
          chooserTitle: "Thanks for sharing!"
        };
      }
      if (!!window.cordova) {
        this.socialSharing
          .shareWithOptions(options)
          .then(result => {
            console.log("Successfully shared", result);
          })
          .catch(error => {
            console.error("Failed to share:", error);
          });
      }
    });
    // CordovaOnly
  }

  openPopup(url) {
    this.calculatePopupSize();
    let leftPosition;
    let topPosition;
    leftPosition = window.screen.width / 2 - (this.popupWidth / 2 + 10);
    topPosition = window.screen.height / 2 - (this.popupHeight / 2 + 50);
    window.open(
      url,
      "Window2",
      "status=no,height=" +
      this.popupHeight +
      ",width=" +
      this.popupWidth +
      ",resizable=yes,left=" +
      leftPosition +
      ",top=" +
      topPosition +
      ",screenX=" +
      leftPosition +
      ",screenY=" +
      topPosition +
      ",toolbar=no,menubar=no,scrollbars=no,location=no,directories=no"
    );
  }

  calculatePopupSize() {
    if (window.screen.width > 630) {
      this.popupHeight = 500;
      this.popupWidth = 600;
    } else {
      this.popupHeight = 300;
      this.popupWidth = 450;
    }
  }

  shareFacebook(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-facebook');
    let track;
    let image = "https://musicblobs.com/assets/images/default-opengraph.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      image = "https://og.musicblobs.com/" + track.fileid + ".jpg";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      if (data.image) {
        image = data.image;
      }
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = window.shareProfileMessage;
    }
    // CordovaOnly
    if (!!window.cordova) {
      let app;
      if (this.platform.is('ios')) {
        app = 'fb://';
      } else if (this.platform.is('android')) {
        app = 'com.facebook.katana';
      }
      this.appAvailability.check(app).then((yes: boolean) => {
        this.socialSharing.shareViaFacebook(desc, image, this.scrubUrl(url)).then(() => {
        }).catch(e => {
          console.error('Failed to share with Facebook native', e);
        });
      }, (no: boolean) => {
        this.openPopup(
          "https://www.facebook.com/dialog/share?app_id=" +
          CONFIG.facebook.id +
          "&display=popup&href=" +
          encodeURIComponent(this.scrubUrl(url))
        );
      });
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      this.openPopup(
        "https://www.facebook.com/dialog/share?app_id=" +
        CONFIG.facebook.id +
        "&display=popup&href=" +
        encodeURIComponent(this.scrubUrl(url))
      );
    }
    // BrowserOnly
  }

  shareTwitter(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-twitter');
    let track;
    let image = "https://musicblobs.com/assets/images/default-twitter.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      image = "https://twitter.musicblobs.com/" + track.fileid + ".jpg";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      if (data.image) {
        image = data.image;
      }
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = window.shareProfileMessage;
    }
    // CordovaOnly
    if (!!window.cordova) {
      let app;
      if (this.platform.is('ios')) {
        app = 'twitter://';
      } else if (this.platform.is('android')) {
        app = 'com.twitter.android';
      }
      this.appAvailability.check(app).then((yes: boolean) => {
        this.socialSharing.shareViaTwitter(desc, image, this.scrubUrl(url)).then(() => {
        }).catch(e => {
          console.error('Error sharing via Twitter Native', e);
        });
      }, (no: boolean) => {
        this.openPopup(
          "https://twitter.com/intent/tweet?url=" +
          encodeURIComponent(this.scrubUrl(url)) +
          "&text=" +
          encodeURIComponent(desc) +
          "&via=MusicBlobs&hashtags=music,blobs,musicblobs"
        );
      });
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      this.openPopup(
        "https://twitter.com/intent/tweet?url=" +
        encodeURIComponent(this.scrubUrl(url)) +
        "&text=" +
        encodeURIComponent(desc) +
        "&via=MusicBlobs&hashtags=music,blobs,musicblobs"
      );
    }
    // BrowserOnly
  }

  shareTumblr(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-tumblr');
    let track;
    //let image = "https://musicblobs.com/assets/images/default-opengraph.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    let caption = "Music Blobs is so cool.. I found so many good songs already!"
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      //image = "https://og.musicblobs.com/" + track.fileid + ".jpg";
      caption = "Check out this neat little tune I listened to on https://musicblobs.com";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      /*if (data.image) {
        image = data.image;
      }*/
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = "Check out my personalized page on Music Blobs!";
      caption = window.shareProfileMessage;
    }
    this.openPopup(
      "https://www.tumblr.com/widgets/share/tool?canonicalUrl=" +
      encodeURIComponent(this.scrubUrl(url)) +
      "&title=" +
      encodeURIComponent(desc) +
      "&caption=" +
      encodeURIComponent(caption) +
      "&tags=music,blobs,musicblobs"
    );
  }

  sharePinterest(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-pinterest');
    let track;
    //let image = "https://musicblobs.com/assets/images/default-opengraph.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      //image = "https://og.musicblobs.com/" + track.fileid + ".jpg";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      /*if (data.image) {
        image = data.image;
      }*/
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = window.shareProfileMessage;
    }
    this.openPopup(
      "http://pinterest.com/pin/create/link/?url=" + encodeURIComponent(this.scrubUrl(url))
    );
  }

  shareReddit(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-reddit');
    let track;
    //let image = "https://musicblobs.com/assets/images/default-opengraph.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      //image = "https://og.musicblobs.com/" + track.fileid + ".jpg";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      /*if (data.image) {
        image = data.image;
      }*/
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = window.shareProfileMessage;
    }
    this.openPopup(
      "https://reddit.com/submit?url=" +
      encodeURIComponent(this.scrubUrl(url)) +
      "&title=" +
      encodeURIComponent(desc)
    );
  }

  shareGooglePlus(url, type, data) {
    this.pushNotifications.subscribeToTopic('sharer-google');
    let track;
    //let image = "https://musicblobs.com/assets/images/default-schema.jpg";
    let desc = "Check out Music Blobs - you'll love it!";
    if (type === "track") {
      track = data;
      if (track.shorturl) {
        url = track.shorturl;
      }
      desc = 'Listen to ' + track.title;
      if (track.artist) {
        desc = desc + ' by ' + track.artist;
      }
      desc = desc + ' | Music Blobs';
      //image = "https://schema.musicblobs.com/" + track.fileid + ".jpg";
    } else if (type === "page") {
      if (data.title) {
        desc = data.title;
      }
      /*if (data.image) {
        image = data.image;
      }*/
      if (data.shorturl) {
        url = data.shorturl;
      }
    } else if (type === "profile") {
      desc = window.shareProfileMessage;
    }

    this.openPopup(
      "https://plus.google.com/share?url=" +
      encodeURIComponent(this.scrubUrl(url)) +
      "&text=" +
      encodeURIComponent(desc)
    );
  }

  scrubUrl(url) {
    return url.replace(/http:\/\/localhost:\d\d\d\d/g, "https://musicblobs.com");
  }
}
