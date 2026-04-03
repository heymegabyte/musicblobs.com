import { AsyncValidatorProvider } from '../providers/async-validator/async-validator';
import { map } from "rxjs/operators";

export class ValidateIDNotTaken {
  static createValidator(asyncValidator: AsyncValidatorProvider) {
    return () => {
      return asyncValidator.checkIDNotTaken().pipe(map((res: any) => {
        return res.taken === true || res.taken === 'true' ? {idTaken: true} : null;
      }));
    };
  }
}
