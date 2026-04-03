
import {delay} from 'rxjs/operators';
import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient, HttpHeaders } from "@angular/common/http";

import * as firebase from "firebase/app";
import { AngularFireAuth } from "@angular/fire/auth";

declare let window;

@Injectable()
export class AsyncValidatorProvider implements OnDestroy {
  httpOptions;
  auth$;

  constructor(private http: HttpClient, private afAuth: AngularFireAuth) {

    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      firebase
        .auth()
        .currentUser.getIdToken()
        .then(token => {
          this.httpOptions = {
            headers: new HttpHeaders({
              "Content-Type": "application/json",
              Authorization: "Bearer " + token
            })
          };
        });
    }, err => {
      console.error('async-validator.ts 34', err);
    });
  }

  checkEmailNotTaken(email: string) {
    if (this.httpOptions) {
      return this.http
        .post('https://musicblobs.com/api/validation', { email: email }, this.httpOptions).pipe(
        delay(1000));
    } else {
      console.warn('Attempting to check if e-mail is taken before HTTP headers are ready.');
    }
  }

  checkIDNotTaken() {
    if (this.httpOptions) {
      let musicid;
      if (window.validateUploadArtist) {
        musicid = window.validateUploadTitle + ' - ' + window.validateUploadArtist;
      } else {
        musicid = window.validateUploadTitle;
      }
      return this.http
        .post('https://musicblobs.com/api/validation', { musicid: musicid }, this.httpOptions).pipe(
        delay(1000));
    } else {
      console.warn('Attempting to check if music ID is taken before HTTP headers are ready.');
    }
  }

  checkUsernameNotTaken(username: string) {
    if (this.httpOptions) {
      return this.http
        .post('https://musicblobs.com/api/validation', { username: username }, this.httpOptions).pipe(
        delay(1000));
    } else {
      console.warn('Attempting to check if username is taken before HTTP headers are ready.');
    }
  }

  checkPhoneNotTaken(phone: string) {
    if (this.httpOptions) {
      return this.http
        .post('https://musicblobs.com/api/validation', { phone: phone }, this.httpOptions).pipe(
        delay(1000));
    } else {
      console.warn('Attempting to check if phone number is taken before HTTP headers are ready.');
    }
  }

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }
}
