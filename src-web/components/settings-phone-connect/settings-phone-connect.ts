import { Component, Input, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import * as firebase from "firebase/app";

import { MessagesProvider } from "../../providers/messages/messages";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { ValidatePhoneNotTaken } from "../../validators/async-phone";
import { ToastProvider } from "../../providers/toast/toast";

import { ValidationMessages, ErrorTitles, ErrorMessagesMini } from "../../constants/validation";

declare let $;
declare let window;
declare let grecaptcha;

@Component({
  selector: 'settings-phone-connect',
  templateUrl: 'settings-phone-connect.html'
})
export class SettingsPhoneConnectComponent {
  @Input("fadeIn") fadeIn;
  @ViewChild("phoneInput") emailInput;
  loginForm;
  loginSection = 'login';
  validationMessages = ValidationMessages;
  formErrors = {
    'phone': '',
    'phonecode': ''
  };
  errorTitles = ErrorTitles;
  errorMessagesMini = ErrorMessagesMini;
  miniMessages = [];
  waitingOnResend: boolean = false;
  signingInWithPhone: boolean = false;
  waitingOnPhoneCode: boolean = false;
  resendAccessToken: boolean = false;
  confirmationResult;
  phoneNumber;
  confirmationResultError;
  phoneNumberForm;
  phoneStatus;

  constructor(private toast: ToastProvider, public messages: MessagesProvider, public formBuilder: FormBuilder, public renderer: Renderer, public asyncValidator: AsyncValidatorProvider) {
    this.init();
  }

  ngDoCheck() {
    const phoneStatus = this.loginForm.get('phone').status;
    if (phoneStatus !== this.phoneStatus) {
      this.onBlur('phone');
    }
    this.phoneStatus = phoneStatus;
  }

  init() {
    this.loginForm = this.formBuilder.group({
      phone: ['', Validators.compose([Validators.required, Validators.pattern(/^\s*(?:\+?\d{1,3})?[- (]*\d{3}(?:[- )]*\d{3})?[- ]*\d{4}(?: *[x/#]\d+)?\s*$/), Validators.minLength(10), Validators.maxLength(26)]), ValidatePhoneNotTaken.createValidator(this.asyncValidator)]
    });
    this.loginForm.valueChanges.subscribe(data => this.onValueChanged(this.loginForm, data));
    this.onValueChanged(this.loginForm);
    setTimeout(() => {
      if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
    }, 333);
    this.phoneNumberForm = this.formBuilder.group({
      phonecode: ['', Validators.compose([Validators.required, Validators.pattern(/^[0-9]*$/), Validators.minLength(6), Validators.maxLength(6)])]
    })
    setTimeout(() => {
      window.invisibleRecaptcha = new firebase.auth.RecaptchaVerifier('recaptcha-widget', {
        'size': 'invisible',
        'callback': function (response) {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
          console.log('recaptcha response', response);
          return response;
        }
      });
    }, 1000);
  }

  phoneAvailableStatus() {
    const status = this.loginForm.get('phone').status;
    if (status === 'VALID') {
      return 'Good. This phone number is not currently registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking phone number availability...';
    } else if (status === 'INVALID') {
      if (this.loginForm.value.phone !== '') {
        return 'This phone number is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  removeMiniMessage(value, index) {
    if (value === true) {
      this.miniMessages.splice(index, 1);
    }
  }

  signInWithPhone() {
    this.signingInWithPhone = true;
    this.phoneNumber = this.loginForm.value.phone;
    firebase.auth().currentUser.linkWithPhoneNumber(this.loginForm.value.phone, window.invisibleRecaptcha).then((confirmationResult) => {
      this.waitingOnPhoneCode = true;
      this.waitingOnResend = false;
      this.confirmationResult = confirmationResult;
      console.log(confirmationResult);
      this.signingInWithPhone = false;
    }).catch(e => {
      this.waitingOnResend = false;
      this.signingInWithPhone = false;
      const errorCode = e.code;
      if (this.errorTitles.hasOwnProperty(errorCode)) {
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
        console.error('Error signing in with phone number on the login page (settings page)', e);
      }
      window.invisibleRecaptcha.render().then(function (widgetId) {
        grecaptcha.reset(widgetId);
      });
      this.resendAccessToken = true;
    });
  }

  closeModal() {
    $('#email-login-background').click();
  }

  validateAccessToken() {
    this.confirmationResult.confirm(this.phoneNumberForm.value.phonecode).then(() => {
      $("#email-login-background").click();
      this.toast.create({
        message: "Successfully linked your phone number with your account!"
      });
    }).catch((e) => {
      this.confirmationResultError = true;
      const errorCode = e.code;
      if (this.errorTitles.hasOwnProperty(errorCode)) {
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
        console.error('Error validating phone number access token', e);
      }
    });
  }

  resendToken() {
    this.signInWithPhone();
    this.resendAccessToken = false;
    this.waitingOnResend = true;
    this.phoneNumberForm.value.phonecode = null;
  }

  onValueChanged(form, data?: any) {
    if (!form) return;
    for (const field in this.formErrors) {
      // clear previous error message (if any)
      this.formErrors[field] = '';
      const control = form.get(field);
      if (control && control.dirty && !control.valid && control.value !== 'undefined') {
        const messages = this.validationMessages[field];
        for (const key in control.errors) {
          if (key !== 'emailTaken' && key !== 'phoneTaken' && key !== 'usernameTaken') {
            this.formErrors[field] += messages[key] + ' ';
          }
        }
      }
    }
  }

  changePage(page) {
    $("#email-login-background").click();
    setTimeout(() => {
      this.messages.changePage({
        page: page
      });
    }, 667);
  }

  updateEntry(entryKey, loginForm = true) {
    setTimeout(() => {
      if (loginForm) {
        this.loginForm.controls[entryKey].updateValueAndValidity();
      } else {
        this.phoneNumberForm.controls[entryKey].updateValueAndValidity();
      }
    }, 0);
  }

  onBlur(entryKey, loginForm = true) {
    if (loginForm) {
      if (this.loginForm.controls[entryKey]) {
        this.loginForm.controls[entryKey].markAsTouched();
      } else {
        return;
      }
    } else {
      if (this.phoneNumberForm.controls[entryKey]) {
        this.phoneNumberForm.controls[entryKey].markAsTouched();
      } else {
        return;
      }
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      if (loginForm) {
        this.setControlCSS(ele.parentElement.parentElement.parentElement, this.loginForm.controls[entryKey]);
      } else {
        this.setControlCSS(ele.parentElement.parentElement.parentElement, this.phoneNumberForm.controls[entryKey]);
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
