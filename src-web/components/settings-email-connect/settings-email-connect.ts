import { Component, Input, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import * as firebase from "firebase/app";

import { ToastProvider } from "../../providers/toast/toast";
import { MessagesProvider } from "../../providers/messages/messages";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { ValidateEmailNotTaken } from "../../validators/async-email";

import { ValidationMessages, ErrorTitles, ErrorMessagesMini } from "../../constants/validation";

declare let $;
declare let window;

@Component({
  selector: 'settings-email-connect',
  templateUrl: 'settings-email-connect.html'
})
export class SettingsEmailConnectComponent {
  @Input("fadeIn") fadeIn;
  @ViewChild("emailInput") emailInput;
  loginForm;
  loginSection = 'login';
  validationMessages = ValidationMessages;
  formErrors = {
    'email': '',
    'password': ''
  };
  errorTitles = ErrorTitles;
  errorMessagesMini = ErrorMessagesMini;
  miniMessages = [];
  emailStatus;

  constructor(public toast: ToastProvider, public messages: MessagesProvider, public formBuilder: FormBuilder, public renderer: Renderer, public asyncValidator: AsyncValidatorProvider) {
    this.init();
  }

  ngDoCheck() {
    const emailStatus = this.loginForm.get('email').status;
    if (emailStatus !== this.emailStatus) {
      this.onBlur('email');
    }
    this.emailStatus = emailStatus;
  }

  init() {
    this.loginForm = this.formBuilder.group({
      email: ['', Validators.compose([Validators.required, Validators.email]), ValidateEmailNotTaken.createValidator(this.asyncValidator)],
      password: ['', Validators.compose([Validators.required, Validators.pattern(/^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$/), Validators.minLength(8), Validators.maxLength(50)])]
    });
    this.loginForm.valueChanges.subscribe(data => this.onValueChanged(this.loginForm, data));
    this.onValueChanged(this.loginForm);
    setTimeout(() => {
      if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
    }, 333);
  }

  emailAvailableStatus() {
    const status = this.loginForm.get('email').status;
    if (status === 'VALID') {
      return 'Good. This e-mail address is not registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking e-mail address availability...';
    } else if (status === 'INVALID') {
      if (this.loginForm.value.email !== '') {
        return 'This e-mail address is already in use.';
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

  closeModal() {
    $('#email-login-background').click();
  }

  loginWithEmail() {
    const credential = firebase.auth.EmailAuthProvider.credential(this.loginForm.value.email, this.loginForm.value.password);
    firebase.auth().currentUser.linkAndRetrieveDataWithCredential(credential).then(data => {
      $("#email-login-background").click();
      this.toast.create({
        message: "Successfully linked " + this.loginForm.value.email + " to your account.",
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
    }).catch(e => {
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
        console.error('Unknown error logging in with e-mail credentials with e-mail link', e);
      }
    });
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

  updateEntry(entryKey) {
    setTimeout(() => {
      this.loginForm.controls[entryKey].updateValueAndValidity();
    }, 0);
  }

  onBlur(entryKey) {
    if (this.loginForm.controls[entryKey]) {
      this.loginForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.loginForm.controls[entryKey]);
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
