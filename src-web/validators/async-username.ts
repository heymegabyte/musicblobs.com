import { AbstractControl } from '@angular/forms';
import { AsyncValidatorProvider } from '../providers/async-validator/async-validator';
import { map } from "rxjs/operators";

export class ValidateUsernameNotTaken {
  static createValidator(asyncValidator: AsyncValidatorProvider) {
    return (control: AbstractControl) => {
      return asyncValidator.checkUsernameNotTaken(control.value).pipe(map((res: any) => {
        return res.taken === true || res.taken === 'true' ? {usernameTaken: true} : null;
      }));
    };
  }
}
