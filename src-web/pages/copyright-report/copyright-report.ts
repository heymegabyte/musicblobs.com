import { Component, Renderer } from '@angular/core';
import { IonicPage } from 'ionic-angular';
import { FormBuilder, AbstractControl, Validators } from '@angular/forms';
import { HttpClient } from "@angular/common/http";

import { AudioPlayerProvider } from "../../providers/audio-player/audio-player";
import { MetaProvider } from "../../providers/meta/meta";
import { MessagesProvider } from "../../providers/messages/messages";
import { CastProvider } from "../../providers/cast/cast";
import { ToastProvider } from "../../providers/toast/toast";

declare let window;

@IonicPage({
  name: "copyright-report",
  segment: "copyright/report"
})
@Component({
  selector: 'page-copyright-report',
  templateUrl: 'copyright-report.html',
})
export class CopyrightReportPage {
  copyrightReportForm;
  miniMessages = [];
  wasSubmitted: boolean = false;
  validationMessages = {
    'urls': {
      'required': 'Track URL(s) is required.',
      'minlength': 'Track URL(s) must be at least 14 characters long.',
      'maxlength': 'Track URL(s) cannot be more than 1000 characters long.'
    },
    'details': {
      'required': 'Copyright details are required.',
      'minlength': 'Copyright details must be at least 50 characters long.',
      'maxlength': 'Copyright details cannot be more than 1400 characters long.'
    },
    'first': {
      'required': 'First name is required.',
      'minlength': 'First name must be at least 2 characters long.',
      'maxlength': 'First name cannot be more than 80 characters long.'
    },
    'last': {
      'required': 'Last name is required.',
      'minlength': 'Last name must be at least 2 characters long.',
      'maxlength': 'Last name cannot be more than 120 characters long.'
    },
    'holder': {
      'required': 'The copyright holder is required.',
      'minlength': 'The copyright holder name must be at least 3 characters long.',
      'maxlength': 'The copyright holder name cannot be more than 240 characters long.'
    },
    'address': {
      'required': 'An address is required.',
      'minlength': 'The address must be at least 8 characters long.',
      'maxlength': 'The address cannot be more than 180 characters long.'
    },
    'city': {
      'required': 'A city is required.',
      'minlength': 'The city name must be at least 3 characters long.',
      'maxlength': 'The city name cannot be more than 140 characters long.'
    },
    'zip': {
      'required': 'A postal code is required.',
      'minlength': 'The postal code must be at least 4 characters long.',
      'maxlength': 'The postal code cannot be more than 14 characters long.'
    },
    'country': {
      'required': 'A country is required.',
      'minlength': 'The country name must be at least 2 characters long.',
      'maxlength': 'The country name cannot be more than 100 characters long'
    },
    'email': {
      'required': 'An e-mail address is required.',
      'email': 'The e-mail address must be valid.',
      'minlength': 'The e-mail address must be at least 5 characters long.',
      'maxlength': 'The e-mail address cannot be more than 254 characters long.'
    },
    'phone': {
      'required': 'A telephone number is required.',
      'minlength': 'The telephone number must be at least 10 characters long.',
      'maxlength': 'The telephone number cannot be more than 50 characters long.',
      'pattern': 'The telephone number must use a standard phone number format with country code (e.g. +1 (123) 456-8888).'
    },
    'fullname': {
      'required': 'An electronic signature is required.',
      'minlength': 'Your electronic signature should be your full name and must be at least 5 characters long.',
      'maxlength': 'Your electronic signature cannot be more than 200 characters long.'
    }
  };

  formErrors = {
    'urls': '',
    'details': '',
    'first': '',
    'last': '',
    'holder': '',
    'address': '',
    'city': '',
    'zip': '',
    'country': '',
    'email': '',
    'phone': '',
    'fullname': ''
  };

  constructor(
    public audioPlayer: AudioPlayerProvider,
    private meta: MetaProvider,
    private messages: MessagesProvider,
    public formBuilder: FormBuilder,
    public cast: CastProvider,
    public renderer: Renderer,
    private http: HttpClient,
    private toast: ToastProvider
  ) {
    this.copyrightReportForm = this.formBuilder.group({
      urls: ['', Validators.compose([Validators.required, Validators.minLength(14), Validators.maxLength(1000)])],
      details: ['', Validators.compose([Validators.required, Validators.minLength(50), Validators.maxLength(1400)])],
      first: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(80)])],
      last: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(120)])],
      holder: ['', Validators.compose([Validators.required, Validators.minLength(3), Validators.maxLength(240)])],
      address: ['', Validators.compose([Validators.required, Validators.minLength(8), Validators.maxLength(180)])],
      city: ['', Validators.compose([Validators.required, Validators.minLength(3), Validators.maxLength(140)])],
      zip: ['', Validators.compose([Validators.required, Validators.minLength(4), Validators.maxLength(14)])],
      country: ['', Validators.compose([Validators.required, Validators.minLength(2), Validators.maxLength(100)])],
      email: ['', Validators.compose([Validators.email, Validators.required, Validators.minLength(5), Validators.maxLength(254)])],
      phone: ['', Validators.compose([Validators.pattern(/^\s*(?:\+?\d{1,3})?[- (]*\d{3}(?:[- )]*\d{3})?[- ]*\d{4}(?: *[x/#]\d+)?\s*$/), Validators.required, Validators.minLength(10), Validators.maxLength(50)])],
      fullname: ['', Validators.compose([Validators.required, Validators.minLength(5), Validators.maxLength(200)])],
      relationship: ['', Validators.compose([Validators.required])],
      faith: [false, Validators.compose([Validators.required, Validators.requiredTrue])],
      accurate: [false, Validators.compose([Validators.required, Validators.requiredTrue])],
      acknowledge: [false, Validators.compose([Validators.required, Validators.requiredTrue])],
      copyright: [false, Validators.compose([Validators.required, Validators.requiredTrue])]
    });
    this.copyrightReportForm.valueChanges.subscribe(data => this.onValueChanged(this.copyrightReportForm, data));
    this.onValueChanged(this.copyrightReportForm);
  }

  ionViewWillEnter() {
    window.removeWebSplash();
  }

  ionViewDidEnter() {
    this.cast.loadCastSenderLibrary();
    this.meta.refreshMeta();
  }

  changePage(page) {
    this.messages.changePage({
      page: page
    });
  }

  updateEntry(entryKey) {
    this.copyrightReportForm.controls[entryKey].updateValueAndValidity();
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

  setControlCSS(element: any, control: AbstractControl) {
    this.renderer.setElementClass(element, 'ng-untouched', control.untouched);
    this.renderer.setElementClass(element, 'ng-touched', control.touched);
    this.renderer.setElementClass(element, 'ng-pristine', control.pristine);
    this.renderer.setElementClass(element, 'ng-dirty', control.dirty);
    this.renderer.setElementClass(element, 'ng-valid', control.valid);
    this.renderer.setElementClass(element, 'ng-invalid', !control.valid);
  }

  onBlur(entryKey) {
    if (this.copyrightReportForm.controls[entryKey]) {
      this.copyrightReportForm.controls[entryKey].markAsTouched();
    } else {
      return;
    }
    let ele = document.querySelector('[formControlName="' + entryKey + '"]');
    if (ele) {
      this.setControlCSS(ele.parentElement.parentElement.parentElement, this.copyrightReportForm.controls[entryKey]);
    }
  }

  submitContactForm() {
    this.wasSubmitted = true;
    this.http.post("https://musicblobs.com/api/copyright/report", {
      urls: this.copyrightReportForm.value.urls,
      details: this.copyrightReportForm.value.details,
      first: this.copyrightReportForm.value.first,
      last: this.copyrightReportForm.value.last,
      holder: this.copyrightReportForm.value.holder,
      address: this.copyrightReportForm.value.address,
      city: this.copyrightReportForm.value.city,
      zip: this.copyrightReportForm.value.zip,
      country: this.copyrightReportForm.value.country,
      email: this.copyrightReportForm.value.email,
      phone: this.copyrightReportForm.value.phone,
      fullname: this.copyrightReportForm.value.fullname,
      relationship: this.copyrightReportForm.value.relationship
    }).subscribe(res => {
      this.toast.create({
        message: "Your complaint has been successfully submitted. You will receive a confirmation e-mail shortly.",
        position: "middle"
      });
    }, err => {
      console.error('Error submitting copyright report contact form', err);
      this.wasSubmitted = false;
      this.miniMessages.push({
        title: 'An Error Occurred',
        text: 'An error occurred. Please verify that the information is valid and try again later.',
        icon: 'alert',
        iconBackgroundColor: '#f53d3d'
      });
    });
  }

}
