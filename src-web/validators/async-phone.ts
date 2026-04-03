import { AbstractControl } from '@angular/forms';
import { AsyncValidatorProvider } from '../providers/async-validator/async-validator';
import { map } from "rxjs/operators";

export class ValidatePhoneNotTaken {
  static createValidator(asyncValidator: AsyncValidatorProvider) {
    return (control: AbstractControl) => {
      return asyncValidator.checkPhoneNotTaken(control.value).pipe(map((res: any) => {
        return res.taken === true || res.taken === 'true' ? {phoneTaken: true} : null;
      }));
    };
  }
}
