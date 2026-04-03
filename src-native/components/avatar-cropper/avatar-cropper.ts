import { AfterViewInit, Component, Input, OnDestroy, OnInit } from '@angular/core';
import * as firebase from "firebase/app";
import "firebase/storage";
import "firebase/auth";
import { AngularFirestore } from '@angular/fire/firestore';

import { MessagesProvider } from "../../providers/messages/messages";
import { ToastProvider } from "../../providers/toast/toast";

declare let $;
declare let window;

@Component({
  selector: 'avatar-cropper',
  templateUrl: 'avatar-cropper.html'
})
export class AvatarCropperComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input("fadeIn") fadeIn;
  avatarSection = 'cropper';
  uploadButtonReady = false;
  storage;
  uid;
  currentUser;
  isUploading: boolean = false;
  uploadProgress = 0;
  uploadMessage;
  localFileName;
  watchReady$;
  metadata: {
    cacheControl:
    "public, max-age=31536000"
  };

  constructor(public db: AngularFirestore, private messages: MessagesProvider, public toast: ToastProvider) {
  }

  ngAfterViewInit() {
    this.watchReady$ = this.messages.watchAvatarReady().subscribe(isReady => {
      if (isReady) {
        setTimeout(() => {
          $('#croppie').croppie({
            url: window.avatarImage.src,
            zoom: $('.croppie #email-login-body > div').width() / window.croppieWidth > 300 / window.croppieHeight ? $('.croppie #email-login-body > div').width() / window.croppieWidth : 300 / window.croppieHeight,
            viewport: {
              width: 200,
              height: 200
            },
            boundary: {
              width: $('.croppie #email-login-body > div').width(),
              height: 300
            }
          });
          this.uploadButtonReady = true;
        }, 0);
        if (this.watchReady$) this.watchReady$.unsubscribe();
      }
    });
  }

  ngOnInit() {
    this.localFileName = window.uploadAvatarFileName;
    this.storage = firebase.storage().ref();
  }

  closeModal() {
    $('#email-login-background').click();
  }

  uploadAvatar() {
    this.isUploading = true;
    this.currentUser = firebase.auth().currentUser;
    this.uid = this.currentUser.uid;
    this.uploadMessage = 'Uploading Avatar';
    $('#croppie').croppie('result', {
      type: 'blob',
      size: { width: 200, height: 200 },
      format: 'png'
    }).then(response => {
      const uploadAvatarTask = this.storage.child('users/' + this.uid + '/avatars/' + this.uid + '.png').put(response, this.metadata);
      uploadAvatarTask.on('state_changed', (snapshot) => {
        this.uploadProgress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
      }, e => {
        this.toast.create({
          message: "There was an error uploading your avatar. Try uploading a different image.",
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        this.isUploading = false;
        $('#email-login-background.croppie').click();
        $('#croppie').croppie('destroy');
        console.error('Error uploading avatar', e);
      }, () => {
        this.uploadProgress = 0;
        this.uploadMessage = 'Updating Your Avatar';
        uploadAvatarTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
          firebase.auth().currentUser.updateProfile(<any>{
            photoURL: downloadURL
          }).then(() => {
            this.toast.create({
              message: "Your new avatar was successfully updated.",
              duration: 11000,
              position: "top",
              showCloseButton: true
            });
            setTimeout(() => {
              this.isUploading = false;
            }, 2000);
            $('#email-login-background.croppie').click();
            $('#croppie').croppie('destroy');
          }).catch(e => {
            this.toast.create({
              message: "There was an error updating your avatar.",
              duration: 11000,
              position: "top",
              showCloseButton: true
            });
            this.isUploading = false;
            console.error('Error updating profile after changing default avatar with croppie', e);
          });
          localStorage.setItem('avatar_src_' + this.uid, downloadURL);
          localStorage.setItem('avatar_is_custom_' + this.uid, 'true');
          window.cachedIsCustomAvatar = true;
          window.cachedAvatar = downloadURL;
          this.db.collection("users").doc(this.uid).update({ avatar: downloadURL, isCustomAvatar: true }).catch(e => {
            console.error('avatar-cropper.ts 126', e);
          });
          this.db.collection("avatars").doc(this.uid).set({ avatar: downloadURL, isCustomAvatar: true }).catch(e => {
            console.error('avatar-cropper.ts 129', e);
          });
        });
      });
    });
  }

  ngOnDestroy() {
    if (this.watchReady$) this.watchReady$.unsubscribe();
  }
}
