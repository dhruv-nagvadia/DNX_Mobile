import { RegisterErrors, RegisterForm } from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Longest name we accept — keeps invoices, emails and profile headers tidy. */
export const MAX_NAME_LENGTH = 80;
/** Indian mobile numbers: 10 digits starting 6-9. The +91 prefix is implicit. */
const PHONE_RE = /^[6-9]\d{9}$/;

/** True when the text looks like a real email address (used to enable "Verify"). */
export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** Returns a map of field errors; empty object means the form is valid. */
export function validateRegister(form: RegisterForm): RegisterErrors {
  const errors: RegisterErrors = {};
  if (!form.fullName.trim()) {
    errors.fullName = 'Business owner name is required';
  } else if (form.fullName.trim().length > MAX_NAME_LENGTH) {
    errors.fullName = `Name is too long — use ${MAX_NAME_LENGTH} characters or fewer`;
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_RE.test(form.email)) {
    errors.email = 'Enter a valid email';
  }

  if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';
  }

  if (!form.password) {
    errors.password = 'Password is required';
  } else if (form.password.length < 8) {
    errors.password = 'Minimum 8 characters';
  }

  return errors;
}
