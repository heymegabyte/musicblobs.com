import { Component, Input, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, AbstractControl, Validators } from '@angular/forms';
import { AngularFireAuth } from "@angular/fire/auth";

import { MessagesProvider } from "../../providers/messages/messages";

declare let $;
declare let window;

@Component({
  selector: 'password-reset',
  templateUrl: 'password-reset.html'
})
export class PasswordResetComponent {
  @Input("fadeIn") fadeIn;
  @ViewChild("passwordInput") passwordInput;
  passwordSection = 'reset';
  miniMessages = [];
  resetForm: FormGroup;
  hasError: boolean = false;
  errorMessage;
  errorTitle;
  fullErrorDetails;
  emailAddress;

  validationMessages = {
    'password': {
      'required': 'Password is required.',
      'pattern': 'Password must be include one letter and one number. It should only contain alphanumeric characters (e.g. A-Z and 0-9).',
      'minlength': 'Password must be at least 8 characters long.',
      'maxlength': 'Password cannot be more than 50 characters long.'
    }
  };

  formErrors = {
    'password': ''
  };

  errorTitles = {
    'auth/expired-action-code': 'Password Reset Link Expired',
    'auth/invalid-action-code': 'Invalid Reset Link',
    'auth/user-disabled': 'User Disabled',
    'auth/user-not-found': 'User Not Found',
    'auth/weak-password': 'Password Too Weak',
    'unknown-error': 'An Unknown Error Occurred'
  };

  errorMessages = {
    'auth/expired-action-code': 'The password reset code in the link you used to get to this page is expired. If you are trying to reset your password then you will have to request a new password reset link.',
    'auth/invalid-action-code': 'The password reset code in the link you used to get to this page is invalid. This could happen if you have already used the link or requested another link. If you believe there is a technical error then please contact our support team using the link below.',
    'auth/user-disabled': 'The link that you used to get to this page is for a user that has been disabled. Try signing up for a new account or contact our support using the links below.',
    'auth/user-not-found': 'There is no user that corresponds to the reset code that was in the link you used to get to this page. Try signing up for a new account or contact our support using the links below.',
    'unknown-error': 'An unknown error has occurred. This error has been reported to our technical team and will be investigated. Please contact our support team using the link below for more help.'
  }

  errorMessagesMini = {
    'auth/invalid-email': 'The e-mail address we attempted to login with is invalid.',
    'auth/wrong-password': 'The password we attempted to login with is invalid.',
    'auth/expired-action-code': 'The password reset code in the link you used to get to this page is expired. Try resetting your password again.',
    'auth/invalid-action-code': 'The password reset code in the link you used to get to this page is invalid.',
    'auth/user-disabled': 'The link that you used to get to this page is for a user that has been disabled.',
    'auth/user-not-found': 'There is no user that corresponds to the reset code that was in the link you used to get to this page.',
    'auth/weak-password': 'The password is too weak. Try using uppercase and lowercase and numbers.',
    'unknown-error': 'An unknown error has occurred. This error has been reported to our technical team and will be investigated.'
  }

  constructor(public formBuilder: FormBuilder, private afAuth: AngularFireAuth, public renderer: Renderer, public messages: MessagesProvider) {
    this.init();
  }

  init() {
    setTimeout(() => {
      if (!this.hasError) {
        if (window.shouldAutoFocusOnInputs) this.passwordInput.setFocus();
      }
    }, 3000);
    if (window.firebaseCustomAuth) {
      const url = decodeURIComponent(window.firebaseCustomAuth.continueUrl)
      this.emailAddress = url.substring(url.lastIndexOf('email=') + 6);
      console.log('oobCode', window.firebaseCustomAuth.oobCode);
      this.afAuth.auth.verifyPasswordResetCode(window.firebaseCustomAuth.oobCode).then(() => {
        // all good
      }).catch((e) => {

        this.hasError = true;
        const errorCode = e.code;
        this.fullErrorDetails = JSON.stringify(e);
        if (errorCode === 'auth/expired-action-code' || errorCode === 'auth/invalid-action-code' || errorCode === 'auth/user-disabled' || errorCode === 'auth/user-not-found') {
          this.errorTitle = this.errorTitles[errorCode];
          this.errorMessage = this.errorMessages[errorCode];
        } else {
          console.error('Error with password reset code', e);
          this.errorTitle = this.errorTitles['unknown-error'];
          this.errorMessage = this.errorMessages['unknown-error'];
        }
      });
    }
    this.resetForm = this.formBuilder.group({
      password: ['', Validators.compose([Validators.required, Validators.pattern(/^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$/), Validators.minLength(8), Validators.maxLength(50)])]
    });
    this.resetForm.valueChanges.subscribe(data => this.onValueChanged(this.resetForm, data));
    this.onValueChanged(this.resetForm);
  }

  updateEntry(entryKey) {
    setTimeout(() => {
      this.resetForm.controls[entryKey].updateValueAndValidity();
    }, 0);
  }

  onBlur(entryKey) {
    if (this.resetForm.controls[entryKey]) {
      this.resetForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.resetForm.controls[entryKey]);
    }
  }

  changePage(page) {
    $("#password-background").click();
    setTimeout(() => {
      this.messages.changePage({
        page: page
      });
    }, 667);
  }

  resetPassword() {
    const password = this.resetForm.value.password;
    this.afAuth.auth.confirmPasswordReset(window.firebaseCustomAuth.oobCode, password).then(() => {
      this.miniMessages.push({
        title: 'Successfully Changed Password',
        text: 'You successfully changed your password. Hold on a sec while we log you in with your new credentials.',
        icon: 'checkmark',
        iconBackgroundColor: '#33cd5f'
      });
      this.afAuth.auth.signInWithEmailAndPassword(this.emailAddress, password).then(() => {
        setTimeout(() => {
          $("#password-background").click();
        }, 2400);
      }).catch(e => {
        const errorCode = e.code;
        if (errorCode === 'auth/invalid-email' || errorCode === 'auth/user-disabled' || errorCode === 'auth/user-not-found' || errorCode === 'auth/wrong-password') {
          this.miniMessages.push({
            title: this.errorTitles[errorCode],
            text: this.errorMessagesMini[errorCode],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else {
          this.miniMessages.push({
            title: this.errorTitles['unknown-error'],
            text: this.errorMessagesMini['unknown-error'],
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
          console.error('Error logging in after resetting password', e);
        }
      });
    }).catch((e) => {
      const errorCode = e.code;
      if (errorCode === 'auth/expired-action-code' || errorCode === 'auth/invalid-action-code' || errorCode === 'auth/user-disabled' || errorCode === 'auth/user-not-found' || errorCode === 'auth/weak-password') {
        this.miniMessages.push({
          title: this.errorTitles[errorCode],
          text: this.errorMessagesMini[errorCode],
          icon: 'alert',
          iconBackgroundColor: '#f53d3d'
        });
      } else {
        this.miniMessages.push({
          title: this.errorTitles['unknown-error'],
          text: this.errorMessagesMini['unknown-error'],
          icon: 'alert',
          iconBackgroundColor: '#f53d3d'
        });
        console.error('Error resetting password', e);
      }
    });
  }

  closeModal() {
    $('#password-background').click();
  }

  mailSupport() {
    // CordovaOnly
    if (!!window.cordova) {
      if (this.fullErrorDetails) {
        window.openSystem('mailto:help@musicblobs.com?subject=' + encodeURIComponent('An error with the password reset feature') + '&body=' + encodeURIComponent('Include this with the email:') + encodeURIComponent(this.emailAddress) + encodeURIComponent(this.fullErrorDetails), "_system");
      } else {
        window.openSystem('mailto:help@musicblobs.com?subject=' + encodeURIComponent('Help with the password reset feature') + '&body=' + encodeURIComponent('Include this with the email:') + encodeURIComponent(this.emailAddress), "_system");
      }
    }
    // CordovaOnly
    // BrowserOnly
    if (!window.cordova) {
      if (this.fullErrorDetails) {
        window.open('mailto:help@musicblobs.com?subject=' + encodeURIComponent('An error with the password reset feature') + '&body=' + encodeURIComponent('Include this with the email:') + encodeURIComponent(this.emailAddress) + encodeURIComponent(this.fullErrorDetails));
      } else {
        window.open('mailto:help@musicblobs.com?subject=' + encodeURIComponent('Help with the password reset feature') + '&body=' + encodeURIComponent('Include this with the email:') + encodeURIComponent(this.emailAddress));
      }
    }
    // BrowserOnly
  }

  openLogin() {
    $("#password-background").click();
    setTimeout(() => {
      this.messages.openEmailLogin();
    }, 667);
  }

  onValueChanged(form, data?: any) {
    if (!form) return;
    for (const field in this.formErrors) {
      // clear previous error message (if any)
      this.formErrors[field] = '';
      const control = form.get(field);
      if (control && control.dirty && !control.valid) {
        const messages = this.validationMessages[field];
        for (const key in control.errors) {
          this.formErrors[field] += messages[key] + ' ';
        }
      }
    }
  }

  setControlCSS(element: any, control: AbstractControl) {
    this.renderer.setElementClass(element, 'ng-untouched', control.untouched);
    this.renderer.setElementClass(element, 'ng-touched', control.touched);
    this.renderer.setElementClass(element, 'ng-pristine', control.pristine);
    this.renderer.setElementClass(element, 'ng-dirty', control.dirty);
    this.renderer.setElementClass(element, 'ng-valid', control.valid);
    this.renderer.setElementClass(element, 'ng-invalid', !control.valid);
  }

}
