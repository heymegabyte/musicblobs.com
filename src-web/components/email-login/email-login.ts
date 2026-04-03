import { Component, Input, Renderer, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, AbstractControl, Validators } from '@angular/forms';
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { AngularFireAuth } from "@angular/fire/auth";
import * as firebase from "firebase/app";

import { LoginProvider } from "../../providers/login/login";
import { MessagesProvider } from "../../providers/messages/messages";
import { AsyncValidatorProvider } from "../../providers/async-validator/async-validator";
import { ValidateEmailNotTaken } from "../../validators/async-email";
import { ValidatePhoneNotTaken } from "../../validators/async-phone";
import { ValidateUsernameNotTaken } from "../../validators/async-username";

import { ValidationMessages, ErrorTitles, ErrorMessagesMini } from "../../constants/validation";
import { PushProvider } from "../../providers/push/push";

declare let $;
declare let window;
declare let grecaptcha;

@Component({
  selector: 'email-login',
  templateUrl: 'email-login.html'
})
export class EmailLoginComponent {
  @Input("fadeIn") fadeIn;
  @ViewChild("emailInput") emailInput;
  @ViewChild("phoneInput") phoneInput;
  @ViewChild("passwordInput") passwordInput;
  @ViewChild("emailRegisterInput") emailRegisterInput;
  @ViewChild("phoneRegisterInput") phoneRegisterInput;
  loginSection = 'login';
  loginForm: FormGroup;
  registerForm: FormGroup;
  enablePhone: boolean = localStorage.getItem('enable-phone-login') === 'true';
  miniMessages = [];
  inRecovery: boolean = false;
  passwordResetEmailSent: boolean = false;
  recoveryEmail;
  waitingOnPhoneCode: boolean = false;
  phoneNumberForm: FormGroup;
  confirmationResult;
  resendAccessToken: boolean = false;
  phoneNumber;
  spotifyAuthURL;
  confirmationResultError;
  signingInWithPhone: boolean = false;
  waitingOnResend: boolean = false;
  emailStatus;
  phoneStatus;
  userStatus;
  httpOptions;
  spotifyEnabled: boolean = false;

  validationMessages = ValidationMessages;

  formErrors = {
    'email': '',
    'emailregister': '',
    'phone': '',
    'phoneregister': '',
    'password': '',
    'passwordregister': '',
    'username': '',
    'firstname': ''
  };

  errorTitles = ErrorTitles;

  errorMessagesMini = ErrorMessagesMini;


  constructor(private pushNotifications: PushProvider, private http: HttpClient, public asyncValidator: AsyncValidatorProvider, public messages: MessagesProvider, public formBuilder: FormBuilder, public authProvider: LoginProvider, public renderer: Renderer, private afAuth: AngularFireAuth) {
    this.init();
  }

  closeModal() {
    $('#email-login-background').click();
  }

  ngDoCheck() {
    const emailStatus = this.registerForm.get('emailregister').status;
    const phoneStatus = this.registerForm.get('phoneregister').status;
    const userStatus = this.registerForm.get('username').status;
    if (emailStatus !== this.emailStatus) {
      this.onBlur('emailregister', false);
    }
    if (phoneStatus !== this.phoneStatus) {
      this.onBlur('phoneregister', false);
    }
    if (userStatus !== this.userStatus) {
      this.onBlur('username', false);
    }
    this.emailStatus = emailStatus;
    this.phoneStatus = phoneStatus;
    this.userStatus = userStatus;
  }

  async init() {
    this.loginForm = this.formBuilder.group({
      email: [localStorage.getItem('login-email'), Validators.compose([Validators.required, Validators.email])],
      phone: [localStorage.getItem('login-phone'), Validators.compose([Validators.required, Validators.pattern(/^\s*(?:\+?\d{1,3})?[- (]*\d{3}(?:[- )]*\d{3})?[- ]*\d{4}(?: *[x/#]\d+)?\s*$/), Validators.minLength(12), Validators.maxLength(26)])],
      password: ['', Validators.compose([Validators.required, Validators.pattern(/^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$/), Validators.minLength(8), Validators.maxLength(50)])]
    });
    this.registerForm = this.formBuilder.group({
      emailregister: ['', Validators.compose([Validators.required, Validators.email]), ValidateEmailNotTaken.createValidator(this.asyncValidator)],
      phoneregister: ['', Validators.compose([Validators.required, Validators.pattern(/^\s*(?:\+?\d{1,3})?[- (]*\d{3}(?:[- )]*\d{3})?[- ]*\d{4}(?: *[x/#]\d+)?\s*$/), Validators.minLength(12), Validators.maxLength(26)]), ValidatePhoneNotTaken.createValidator(this.asyncValidator)],
      username: ['', Validators.compose([Validators.required, Validators.pattern(/^[a-zA-Z0-9]*$/), Validators.minLength(4), Validators.maxLength(20)]), ValidateUsernameNotTaken.createValidator(this.asyncValidator)],
      firstname: ['', Validators.compose([Validators.pattern(/^[a-zA-Z]*$/), Validators.minLength(2), Validators.maxLength(24)])],
      passwordregister: ['', Validators.compose([Validators.required, Validators.pattern(/^(?=.*[0-9])(?=.*[a-zA-Z])([a-zA-Z0-9]+)$/), Validators.minLength(8), Validators.maxLength(50)])]
    });
    this.phoneNumberForm = this.formBuilder.group({
      phonecode: ['', Validators.compose([Validators.required, Validators.pattern(/^[0-9]*$/), Validators.minLength(6), Validators.maxLength(6)])]
    })
    this.updateLoginPreference();
    this.loginForm.valueChanges.subscribe(data => this.onValueChanged(this.loginForm, data));
    this.onValueChanged(this.loginForm);
    this.registerForm.valueChanges.subscribe(data => this.onValueChanged(this.registerForm, data));
    this.onValueChanged(this.registerForm);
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
    await this.authProvider.forceGetUser();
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
        this.http
          .post('https://musicblobs.com/api/auth/url/spotify', { url: "https://auth.musicblobs.com/api/auth/spotify" }, this.httpOptions)
          .subscribe((data: any) => {
            this.spotifyAuthURL = data.message;
            this.spotifyEnabled = true;
          }, e => {
            console.error('Error obtaining redirect URL for Spotify login', e);
          });
      });
  }

  emailAvailableStatus() {
    const status = this.registerForm.get('emailregister').status;
    if (status === 'VALID') {
      return 'Good. This e-mail address is not registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking e-mail address availability...';
    } else if (status === 'INVALID') {
      if (this.registerForm.value.emailregister !== '') {
        return 'This e-mail address is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  phoneAvailableStatus() {
    const status = this.registerForm.get('phoneregister').status;
    if (status === 'VALID') {
      return 'Good. This phone number is not currently registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking phone number availability...';
    } else if (status === 'INVALID') {
      if (this.registerForm.value.phoneregister !== '') {
        return 'This phone number is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  usernameAvailableStatus() {
    const status = this.registerForm.get('username').status;
    if (status === 'VALID') {
      return 'Good. This username is not registered to anyone.';
    } else if (status === 'PENDING') {
      return 'Checking username availability...';
    } else if (status === 'INVALID') {
      if (this.registerForm.value.username !== '') {
        return 'This username is already in use.';
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  segmentChanged(event) {
    this.signingInWithPhone = false;
    this.resendAccessToken = false;
    this.waitingOnPhoneCode = false;
    if (event.value === 'login') {
      this.inRecovery = false;
      this.miniMessages = [];
      this.passwordResetEmailSent = false;
    }
    this.updateLoginPreference();
    setTimeout(() => {
      if (this.loginSection === 'login') {
        if (this.enablePhone) {
          if (localStorage.getItem('login-phone') === null || localStorage.getItem('login-phone') === '') {
            if (window.shouldAutoFocusOnInputs) this.phoneInput.setFocus();
          }
        } else {
          if (localStorage.getItem('login-email') === null || localStorage.getItem('login-email') === '') {
            if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
          } else {
            if (window.shouldAutoFocusOnInputs) this.passwordInput.setFocus();
          }
        }
      } else {
        if (this.enablePhone) {
          if (window.shouldAutoFocusOnInputs) this.phoneRegisterInput.setFocus();
        } else {
          if (window.shouldAutoFocusOnInputs) this.emailRegisterInput.setFocus();
        }
      }
    }, 0);
    this.miniMessages = [];
    this.onValueChanged(this.loginForm);
    this.onValueChanged(this.registerForm);
  }

  removeMiniMessage(value, index) {
    if (value === true) {
      this.miniMessages.splice(index, 1);
    }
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

  onBlur(entryKey, loginForm = true) {
    if (this.signingInWithPhone) {
      if (this.phoneNumberForm.controls[entryKey]) {
        this.phoneNumberForm.controls[entryKey].markAsTouched();
      } else {
        return;
      }
      let ele = document.querySelector('[formControlName="' + entryKey + '"]');
      if (ele) {
        this.setControlCSS(ele.parentElement.parentElement.parentElement, this.phoneNumberForm.controls[entryKey]);
      }
    } else {
      if (loginForm) {
        if (this.loginForm.controls[entryKey]) {
          this.loginForm.controls[entryKey].markAsTouched();
        } else {
          return;
        }
      } else {
        if (this.registerForm.controls[entryKey]) {
          this.registerForm.controls[entryKey].markAsTouched();
        } else {
          return;
        }
      }
      let ele = document.querySelector('[formControlName="' + entryKey + '"]');
      if (ele) {
        if (loginForm) {
          this.setControlCSS(ele.parentElement.parentElement.parentElement, this.loginForm.controls[entryKey]);
        } else {
          this.setControlCSS(ele.parentElement.parentElement.parentElement, this.registerForm.controls[entryKey]);
        }
      }
    }
  }

  recoverPassword(event) {
    event.preventDefault();
    this.inRecovery = true;
    this.miniMessages = [];
    this.loginForm.controls['password'].disable();
    this.miniMessages.push({
      title: 'How to Recover Your Password',
      text: 'Enter your e-mail address above and then click Recover Password below. You will receive an e-mail with further instructions.',
      icon: 'information-circle',
      iconBackgroundColor: '#347eff'
    });
    if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
  }

  loginWithEmail(inRecovery) {
    this.pushNotifications.subscribeToTopic('email-login');
    const formData = this.loginForm.value;
    const email = formData.email;
    if (inRecovery) {
      this.afAuth.auth.sendPasswordResetEmail(email, {
        url: window.location.protocol + "//" + window.location.host + window.location.pathname + '?email=' + email//,
        //handleCodeInApp: true
      }).then(() => {
        this.passwordResetEmailSent = true;
        this.miniMessages = [];
        this.recoveryEmail = email;
      }).catch(e => {
        const errorCode = e.code;
        if (errorCode === 'auth/invalid-email') {
          this.miniMessages.push({
            title: 'Invalid E-mail Address',
            text: email + ' is an invalid e-mail address. Try using another e-mail address.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else if (errorCode === 'auth/user-not-found') {
          this.miniMessages.push({
            title: 'User Not Found',
            text: email + ' is not associated with any accounts in our database.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else if (this.errorTitles.hasOwnProperty(errorCode)) {
          console.log(errorCode);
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
          console.error('Password reset e-mail failed', e);
        }
      });
    } else {
      if (this.enablePhone) {
        this.phoneNumber = this.loginForm.value.phone;
        this.signInWithPhone();
      } else {
        this.afAuth.auth.signInWithEmailAndPassword(email, this.loginForm.value.password).then(() => {
          $("#email-login-background").click();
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
            console.error('Error signing in on login page with email/password', e);
          }
        });
      }
    }
  }

  backToLogin(event) {
    event.preventDefault();
    this.inRecovery = false;
    this.miniMessages = [];
    this.passwordResetEmailSent = false;
    this.loginForm.controls['password'].enable();
    setTimeout(() => {
      if (localStorage.getItem('login-email') === null || localStorage.getItem('login-email') === '') {
        if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
      } else {
        if (window.shouldAutoFocusOnInputs) this.passwordInput.setFocus();
      }
    }, 333);
  }

  createAccount() {
    const formData = this.registerForm.value;
    const email = formData.emailregister;
    const password = formData.passwordregister;
    window.registrationUsername = formData.username;
    window.registrationFirstname = formData.firstname;
    this.phoneNumber = this.registerForm.value.phone;
    if (this.enablePhone) {
      this.signInWithPhone();
    } else {
      this.afAuth.auth.createUserWithEmailAndPassword(email, password).then(() => {
        $("#email-login-background").click();
      }).catch(error => {
        const errorCode = error.code;
        //const errorMessage = error.message;
        if (errorCode == 'auth/weak-password') {
          this.miniMessages.push({
            title: 'Password Too Weak',
            text: 'The password you used was too weak and our security system flagged it as insecure. Try making the password longer.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else if (errorCode === 'auth/invalid-email') {
          this.miniMessages.push({
            title: 'Invalid E-mail Address',
            text: email + ' is an invalid e-mail address. Try using another e-mail address.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else if (errorCode === 'auth/email-already-in-use') {
          this.miniMessages.push({
            title: 'E-mail Already In Use',
            text: 'There is already an account registered with ' + email + '. Try using another e-mail or use the password recovery feature.',
            icon: 'alert',
            iconBackgroundColor: '#f53d3d'
          });
        } else if (this.errorTitles.hasOwnProperty(errorCode)) {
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
          console.error('Error creating user email/password account', error);
        }
      });
    }
  }

  signInWithPhone() {
    this.pushNotifications.subscribeToTopic('phone-login');
    this.signingInWithPhone = true;
    this.afAuth.auth.signInWithPhoneNumber(this.phoneNumber, window.invisibleRecaptcha).then((confirmationResult) => {
      // Signed in
      this.waitingOnPhoneCode = true;
      this.waitingOnResend = false;
      this.confirmationResult = confirmationResult;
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
        console.error('Error signing in with phone number on the login page (not register page)', e);
      }
      window.invisibleRecaptcha.render().then(function (widgetId) {
        grecaptcha.reset(widgetId);
      });
      this.resendAccessToken = true;
    });
  }

  loginWithSpotify() {
    this.pushNotifications.subscribeToTopic('spotify');
    this.authProvider.loginWithSpotify(this.spotifyAuthURL);
    $("#email-login-background").click();
  }

  resendToken() {
    this.signInWithPhone();
    this.resendAccessToken = false;
    this.waitingOnResend = true;
    this.phoneNumberForm.value.phonecode = null;
  }

  setControlCSS(element: any, control: AbstractControl) {
    this.renderer.setElementClass(element, 'ng-untouched', control.untouched);
    this.renderer.setElementClass(element, 'ng-touched', control.touched);
    this.renderer.setElementClass(element, 'ng-pristine', control.pristine);
    this.renderer.setElementClass(element, 'ng-dirty', control.dirty);
    this.renderer.setElementClass(element, 'ng-valid', control.valid);
    this.renderer.setElementClass(element, 'ng-invalid', !control.valid);
  }

  validateAccessToken() {
    this.confirmationResult.confirm(this.phoneNumberForm.value.phonecode).then(() => {
      $("#email-login-background").click();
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

  updateEntry(entryKey, loginForm = true) {
    if (this.waitingOnPhoneCode) {
      this.phoneNumberForm.controls[entryKey].updateValueAndValidity();
    } else {
      if (entryKey === 'email') {
        localStorage.setItem('login-email', this.loginForm.value.email);
      } else if (entryKey === 'phone') {
        localStorage.setItem('login-phone', this.loginForm.value.phone);
      }
      setTimeout(() => {
        if (loginForm) {
          this.loginForm.controls[entryKey].updateValueAndValidity();
        } else {
          this.registerForm.controls[entryKey].updateValueAndValidity();
        }
      }, 0);
    }
  }

  updateLoginPreference() {
    if (this.enablePhone) {
      this.loginForm.controls['email'].disable();
      this.registerForm.controls['emailregister'].disable();
      this.loginForm.controls['password'].disable();
      this.registerForm.controls['passwordregister'].disable();
      this.loginForm.controls['phone'].enable();
      this.registerForm.controls['phoneregister'].enable();
    } else {
      this.loginForm.controls['email'].enable();
      this.registerForm.controls['emailregister'].enable();
      this.loginForm.controls['password'].enable();
      this.registerForm.controls['passwordregister'].enable();
      this.loginForm.controls['phone'].disable();
      this.registerForm.controls['phoneregister'].disable();
    }
    localStorage.setItem('enable-phone-login', this.enablePhone.toString());
    setTimeout(() => {
      if (this.loginSection === 'login') {
        if (this.enablePhone) {
          if (window.shouldAutoFocusOnInputs) this.phoneInput.setFocus();
        } else {
          if (localStorage.getItem('login-email') === null || localStorage.getItem('login-email') === '') {
            if (window.shouldAutoFocusOnInputs) this.emailInput.setFocus();
          } else {
            if (window.shouldAutoFocusOnInputs) this.passwordInput.setFocus();
          }
        }
      } else {
        if (this.enablePhone) {
          if (window.shouldAutoFocusOnInputs) this.phoneRegisterInput.setFocus();
        } else {
          if (window.shouldAutoFocusOnInputs) this.emailRegisterInput.setFocus();
        }
      }
    }, 333);
  }

  loginWithFacebook() {
    this.authProvider.loginWithFacebook();
    $("#email-login-background").click();
    this.pushNotifications.subscribeToTopic('facebook');
  }

  loginWithGoogle() {
    this.authProvider.loginWithGoogle();
    $("#email-login-background").click();
    this.pushNotifications.subscribeToTopic('google');
  }

  loginWithTwitter() {
    this.authProvider.loginWithTwitter();
    $("#email-login-background").click();
    this.pushNotifications.subscribeToTopic('twitter');
  }

  changePage(page) {
    $("#email-login-background").click();
    setTimeout(() => {
      this.messages.changePage({
        page: page
      });
    }, 667);
  }

}
