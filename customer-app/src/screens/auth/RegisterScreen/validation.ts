import { RegisterErrors, RegisterForm } from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Longest name we accept — keeps invoices, emails and profile headers tidy. */
export const MAX_NAME_LENGTH = 80;

/** True when the text looks like a real email address (used to enable "Verify"). */
export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}
/** Indian mobile numbers: 10 digits starting 6-9. The +91 prefix is implicit. */
const PHONE_RE = /^[6-9]\d{9}$/;
const PIN_RE = /^\d{6}$/;

/** Returns a map of field errors; empty object means the form is valid. */
export function validateRegister(form: RegisterForm): RegisterErrors {
  const errors: RegisterErrors = {};

  if (!form.fullName.trim()) errors.fullName = 'Full name is required';
  else if (form.fullName.trim().length < 2) errors.fullName = 'Enter your full name';
  else if (form.fullName.trim().length > MAX_NAME_LENGTH)
    errors.fullName = `Name is too long — use ${MAX_NAME_LENGTH} characters or fewer`;

  if (!form.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address';

  if (!form.phone.trim()) errors.phone = 'Phone number is required';
  else if (!PHONE_RE.test(form.phone.trim())) errors.phone = 'Enter a valid 10-digit Indian mobile number starting with 6-9.';

  if (!form.pincode.trim()) errors.pincode = 'PIN code is required';
  else if (!PIN_RE.test(form.pincode.trim())) errors.pincode = 'Enter a valid 6-digit PIN code';

  if (!form.password) errors.password = 'Password is required';
  else if (form.password.length < 8) errors.password = 'Use at least 8 characters';

  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (form.confirmPassword !== form.password)
    errors.confirmPassword = 'Passwords do not match';

  return errors;
}
