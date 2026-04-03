import { Component, Input, Renderer, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import { AngularFireAuth } from "@angular/fire/auth";
import { AngularFirestore } from '@angular/fire/firestore';

import { ToastProvider } from "../../providers/toast/toast";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { ValidateEmailNotTaken } from "../../validators/async-email";
import { ValidateUsernameNotTaken } from "../../validators/async-username";

declare let $;

@Component({
  selector: 'missing-username',
  templateUrl: 'missing-username.html'
})
export class MissingUsernameComponent implements OnDestroy, OnInit {
  @Input("fadeIn") fadeIn;
  @Input("requestedData") requestedData;
  usernameForm;
  emailRequested: boolean = true;
  usernameRequested: boolean = true;
  firstnameRequested: boolean = true;
  user;
  auth$;
  usernameSection = 'username';
  emailStatus;
  userStatus;

  validationMessages = {
    'email': {
      'required': 'E-mail is required.',
      'email': 'E-mail must be a valid e-mail.'
    },
    'firstname': {
      'pattern': 'First name should only contain characters A-Z.',
      'minlength': 'First name must be at least 2 characters long.',
      'maxlength': 'First name cannot be more than 24 characters long.'
    },
    'username': {
      'required': 'Username is required.',
      'pattern': 'Username should only contain alphanumeric characters (e.g. A-Z and 0-9).',
      'minlength': 'Username must be at least 4 characters long.',
      'maxlength': 'Username cannot be more than 20 characters long.'
    }
  };

  formErrors = {
    'email': '',
    'username': '',
    'firstname': ''
  };

  constructor(public toast: ToastProvider, public db: AngularFirestore, private afAuth: AngularFireAuth, public asyncValidator: AsyncValidatorProvider, public formBuilder: FormBuilder, public renderer: Renderer) {
    this.init();
  }

  closeModal() {
    $('#missing-username-background').click();
  }

  ngDoCheck() {
    const emailStatus = this.usernameForm.get('email').status;
    const userStatus = this.usernameForm.get('username').status;
    if (emailStatus !== this.emailStatus) {
      this.onBlur('email');
    }
    if (userStatus !== this.userStatus) {
      this.onBlur('username');
    }
    this.emailStatus = emailStatus;
    this.userStatus = userStatus;
  }

  init() {
    this.usernameForm = this.formBuilder.group({
      email: ['', Validators.compose([Validators.required, Validators.email]), ValidateEmailNotTaken.createValidator(this.asyncValidator)],
      username: ['', Validators.compose([Validators.required, Validators.pattern(/^[a-zA-Z0-9]*$/), Validators.minLength(4), Validators.maxLength(20)]), ValidateUsernameNotTaken.createValidator(this.asyncValidator)],
      firstname: ['', Validators.compose([Validators.pattern(/^[a-zA-Z]*$/), Validators.minLength(2), Validators.maxLength(24)])]
    });
    this.onValueChanged(this.usernameForm);
    this.usernameForm.valueChanges.subscribe(data => this.onValueChanged(this.usernameForm, data));
    this.auth$ = this.afAuth.authState.subscribe(user => {
      this.user = user;
    });
  }

  ngOnInit() {
    if (!this.requestedData.email) {
      this.usernameForm.controls['email'].disable();
      this.emailRequested = false;
    }
    if (!this.requestedData.username) {
      this.usernameForm.controls['username'].disable();
      this.usernameRequested = false;
    }
    if (!this.requestedData.firstname) {
      this.usernameForm.controls['firstname'].disable();
      this.firstnameRequested = false;
    }
  }

  emailAvailableStatus() {
    const status = this.usernameForm.get('email').status;
    if (status === 'VALID') {
      return 'Good. This e-mail address is not registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking e-mail address availability...';
    } else if (status === 'INVALID') {
      if (this.usernameForm.value.email !== '') {
        return 'This e-mail address is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  usernameAvailableStatus() {
    const status = this.usernameForm.get('username').status;
    if (status === 'VALID') {
      return 'Good. This username is not registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking username availability...';
    } else if (status === 'INVALID') {
      if (this.usernameForm.value.username !== '') {
        return 'This username is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  updateEntry(entryKey) {
    setTimeout(() => {
      this.usernameForm.controls[entryKey].updateValueAndValidity();
    }, 0);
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

  onBlur(entryKey) {
    if (this.usernameForm.controls[entryKey]) {
      this.usernameForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.usernameForm.controls[entryKey]);
    }
  }

  submitInformation() {
    if (this.user) {
      let newInformation: any = {};
      if (this.emailRequested) {
        newInformation.email = this.usernameForm.value.email;
      }
      if (this.usernameRequested) {
        newInformation.displayName = this.usernameForm.value.username;
      }
      if (this.firstnameRequested) {
        newInformation.name = this.usernameForm.value.firstname;
      }
      this.db.collection("users").doc(this.user.uid).update(newInformation).then(() => {
        this.toast.create({
          message: 'Your information has been updated. Happy listening.',
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        $("#missing-username-background").click();
      }).catch(e => {
        this.toast.create({
          message: 'There was an issue updating your information. If the problem persist, please contact help@musicblobs.com.',
          duration: 11000,
          position: "top",
          showCloseButton: true
        });
        $("#missing-username-background").click();
        console.error('Error submitting information from username form', e);
      });
    } else {
      this.toast.create({
        message: 'There was an issue updating your information. If the problem persist, please contact help@musicblobs.com.',
        duration: 11000,
        position: "top",
        showCloseButton: true
      });
      $("#missing-username-background").click();
      console.error('Tried to submit information on missing username form without uid');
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

  ngOnDestroy() {
    if (this.auth$) this.auth$.unsubscribe();
  }

}
