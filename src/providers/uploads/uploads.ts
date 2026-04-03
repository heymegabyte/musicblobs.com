import { Injectable, OnDestroy } from '@angular/core';
import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';

import { MessagesProvider } from "../messages/messages";

@Injectable()
export class UploadsProvider implements OnDestroy {
  auth$;
  noUploads: boolean = true;
  noUploadsOtherUser: boolean = true;
  otherUserUploadedTracks;
  otherUserUploads$;
  uid;
  uploads;
  uploadsMap;
  uploads$;

  constructor(public afAuth: AngularFireAuth, private db: AngularFirestore, public messages: MessagesProvider) {
    this.init();
  }

  init() {
    this.auth$ = this.afAuth.authState.subscribe(user => {
      if (!user) {
        return;
      }
      this.uid = user.uid;
      this.uploads$ = this.db
        .collection("users")
        .doc(this.uid)
        .collection("uploads", ref =>
          ref.where("isAvailable", "==", true).orderBy("timeUploaded", "desc")
        )
        .snapshotChanges()
        .subscribe(data => {
          if (data.length > 0) {
            this.noUploads = false;
          }
          this.uploads = data.map(x => {
            return {
              uploaddoc: x.payload.doc,
              uploaddocid: x.payload.doc.id,
              ...x.payload.doc.data()
            };
          });
          this.uploadsMap = {};
          for (let i = 0; i < this.uploads.length; i++) {
            this.uploadsMap[this.uploads[i].id] = this.uploads[
              i
            ].isAvailable;
          }
          this.messages.songRefresh();
          this.messages.notifyUploadsPage(true);
        }, err => {
          console.error('uploads.ts 56', err);
        });
    }, err => {
      console.error('uploads.ts 59', err);
    });
  }

  otherUserUploads(uid) {
    return new Promise(resolve => {
      this.otherUserUploads$ = this.db.collection("users").doc(uid).collection("uploads", ref =>
        ref.where("isAvailable", "==", true).orderBy("timeUploaded", "desc")
      )
        .valueChanges()
        .subscribe(data => {
          if (data.length > 0) {
            this.noUploadsOtherUser = false;
          }
          this.otherUserUploadedTracks = data;
          resolve(data);
        }, err => {
          console.error('uploads.ts 72', err);
        });
    });
  }

  ngOnDestroy() {
    if(this.auth$) this.auth$.unsubscribe();
    if(this.uploads$) this.uploads$.unsubscribe();
    if(this.otherUserUploads$) this.otherUserUploads$.unsubscribe();
  }

}
