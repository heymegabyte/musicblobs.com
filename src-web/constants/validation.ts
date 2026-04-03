export const ValidationMessages = {
  'email': {
    'required': 'E-mail is required.',
    'email': 'E-mail must be a valid e-mail.'
  },
  'emailregister': {
    'required': 'E-mail is required.',
    'email': 'E-mail must be a valid e-mail.'
  },
  'phone': {
    'required': 'Phone number is required.',
    'pattern': 'Must use a standard phone number format with country code (e.g. +1 (123) 456-8888).',
    'minlength': 'Phone number must be at least 10 digits long.',
    'maxlength': 'The number you entered is too long. Try a standard phone number format (e.g. +1 (123) 456-8888).'
  },
  'phoneregister': {
    'required': 'Phone number is required.',
    'pattern': 'Must use a standard phone number format with country code (e.g. +1 (123) 456-8888).',
    'minlength': 'Phone number must be at least 10 digits long.',
    'maxlength': 'The number you entered is too long. Try a standard phone number format (e.g. +1 (123) 456-8888).'
  },
  'password': {
    'required': 'Password is required.',
    'pattern': 'Password must be include one letter and one number. It should only contain alphanumeric characters (e.g. A-Z and 0-9).',
    'minlength': 'Password must be at least 8 characters long.',
    'maxlength': 'Password cannot be more than 50 characters long.'
  },
  'passwordregister': {
    'required': 'Password is required.',
    'pattern': 'Password must be include one letter and one number. It should only contain alphanumeric characters (e.g. A-Z and 0-9).',
    'minlength': 'Password must be at least 8 characters long.',
    'maxlength': 'Password cannot be more than 50 characters long.'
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
  },
  'phonecode': {
    'required': 'Phone confirmation code required. This was sent to your phone that accepts text messages.',
    'pattern': 'Phone confirmation code should only contain digits (e.g. 0-9).',
    'minlength': 'Phone confirmation code should be 6 digits.',
    'maxlength': 'Phone confirmation code should be 6 digits.'
  }
};

export const ErrorTitles = {
  'storage/unauthorized': 'Unauthorized Storage Action',
  'auth/invalid-email': 'Invalid E-mail Address',
  'auth/wrong-password': 'Wrong Password',
  'auth/expired-action-code': 'Password Reset Link Expired',
  'auth/invalid-action-code': 'Invalid Reset Link',
  'auth/user-disabled': 'User Disabled',
  'auth/user-not-found': 'User Not Found',
  'auth/weak-password': 'Password Too Weak',
  'auth/captcha-check-failed': 'Captcha Check Failed',
  'auth/invalid-phone-number': 'Invalid Phone Number Format',
  'auth/quota-exceeded': 'SMS Quota Limit Exceeded',
  'auth/invalid-verification-code': 'Invalid Verification Code',
  'auth/missing-verification-code': 'Missing Verification Code',
  'auth/too-many-requests': 'Too Many Requests',
  'auth/provider-already-linked': 'Operation Already Complete',
  'auth/invalid-credential': 'Invalid Credentials',
  'auth/credential-already-in-use': 'Credentials Already In Use',
  'auth/email-already-in-use': 'E-mail Address Already In Use',
  'auth/invalid-verification-id': 'Invalid Verification ID',
  'auth/requires-recent-login': 'Requires Recent Login',
  'auth/cancelled-popup-request': 'Cancelled Popup Request',
  'auth/popup-blocked': 'Popup Blocked',
  'auth/popup-closed-by-user': 'Popup Closed',
  'permission-denied': 'Permission Denied',
  'unknown-error': 'An Unknown Error Occurred'
};

export const ErrorMessagesMini = {
  'storage/unauthorized': 'You are currently unauthorized to perform this storage operation.',
  'auth/invalid-email': 'The e-mail address is invalid. Try fixing the formatting of the e-mail address or using a different e-mail address.',
  'auth/wrong-password': 'The password we attempted to login with is invalid.',
  'auth/expired-action-code': 'The password reset code in the link you used to get to this page is expired. Try resetting your password again.',
  'auth/invalid-action-code': 'The password reset code in the link you used to get to this page is invalid.',
  'auth/user-disabled': 'The link that you used to get to this page is for a user that has been disabled.',
  'auth/user-not-found': 'There is no user that corresponds to the data submitted.',
  'auth/weak-password': 'The password is too weak. Try using uppercase and lowercase and numbers.',
  'auth/captcha-check-failed': 'The captcha check failed. Try again in a couple minutes or sign in with a different method',
  'auth/invalid-phone-number': 'The phone number\'s format is invalid. Enter your number using a proper format (e.g. +1 (412) 345-6789).',
  'auth/quota-exceeded': 'Sorry but we reached our SMS quota. Try again another day and for today use a different login type.',
  'auth/invalid-verification-code': 'The verification code you used was invalid. Please repeat the process or use a different sign in method.',
  'auth/missing-verification-code': 'This error should never happen and has been reported to our team. Try again.',
  'auth/too-many-requests': 'This device has been temporarily blocked because too many requests were made. Try again later.',
  'auth/provider-already-linked': 'That provider has already been linked to the current user.',
  'auth/invalid-credential': 'The provider\'s credential is not valid.',
  'auth/credential-already-in-use': 'Another user is already using those credentials. (For account merges, delete one account first.)',
  'auth/email-already-in-use': 'That e-mail address is already being used by another user. (For account merges, delete one account first.)',
  'auth/invalid-verification-id': 'The verification ID of the credential is not valid.',
  'auth/requires-recent-login': 'Try logging out, logging back in, and then trying again.',
  'auth/cancelled-popup-request': 'Multiple popups were triggered. Only one popup at a time is allowed.',
  'auth/popup-blocked': 'A popup was blocked. Try turning off your popup blocker.',
  'auth/popup-closed-by-user': 'You closed the popup before completing the operation. Try again.',
  'unknown-error': 'An unknown error has occurred. This error has been reported to our technical team and will be investigated.',
  'permission-denied': 'You do not have priviledges to update this resource. Contact help@musicblobs.com for further assistance.'
}
