import { Injectable, OnDestroy } from "@angular/core";
import { AngularFireAuth } from "@angular/fire/auth";

declare let FB;

@Injectable()
export class OpenGraphProvider implements OnDestroy {
  auth$;
  signedIn: boolean = false;
  loggedInWithFacebook: boolean = false;

  constructor(public afAuth: AngularFireAuth) {
    this.init();
  }

  init() {
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user || user.isAnonymous) {
        return;
      }
      let provider = user.providerData[0].providerId;
      if (provider === "facebook.com") {
        this.loggedInWithFacebook = true;
      }
    }, err => {
      console.error('open-graph.ts 26', err);
    });
  }

  listen(id, playlist = false, paused = false, musician = false) {
    FB.api(
      "/me/music.listens",
      "POST",
      {
        paused: paused,
        song: "http://musicblobs.com/visualizer/"
      },
      function(response) {
        if (response && !response.error) {
          /* handle the result */
        }
      }
    );
  }

  ngOnDestroy() {
    this.auth$.unsubscribe();
  }
}
