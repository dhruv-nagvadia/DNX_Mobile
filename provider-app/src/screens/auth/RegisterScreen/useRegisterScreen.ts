import { useState, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useRegisterMutation } from '@/redux/api/auth/authApi';
import { useAppDispatch } from '@/redux/hooks';
import { setCurrentUser } from '@/redux/slices/userSlice';
import { resetAllApiCaches } from '@/redux/resetApiCaches';
import { setTokenCache } from '@/api/apiConfigs';
import { StorageKeys } from '@/utils/Constants';
import DEBUG_LOGGER, { ERROR } from '@/utils/DebugLogger';

import { RegisterErrors, RegisterForm, RegisterScreenNavigationProp } from './types';
import { validateRegister } from './validation';
import { apiErrorMessage, retryOnce } from '@/utils/apiError';
import { normalizeMobile } from '@/utils/phone';
import { useEmailVerification } from '@/hooks/useEmailVerification';

const FILE = 'useRegisterScreen';

/** All state, effects, and handlers for RegisterScreen. */
export function useRegisterScreen() {
  const navigation = useNavigation<RegisterScreenNavigationProp>();
  const dispatch = useAppDispatch();
  const [register, { isLoading: registering }] = useRegisterMutation();
  const verification = useEmailVerification();
  const isLoading = registering;

  const [form, setForm] = useState<RegisterForm>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const onChange = useCallback((key: keyof RegisterForm, value: string) => {
    // A pasted "+91 98765 43210" becomes the bare 10-digit number.
    const next = key === 'phone' ? normalizeMobile(value) : value;
    setForm((prev) => ({ ...prev, [key]: next }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const onBlur = useCallback(
    (key: keyof RegisterForm) => {
      const fieldErrors = validateRegister(form);
      setErrors((prev) => ({ ...prev, [key]: fieldErrors[key] }));
    },
    [form],
  );

  /** Creates the account (after the email check, when the server asks for one) and signs the person in. */
  const createAccount = useCallback(
    async (emailToken?: string) => {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
        emailToken,
      };
      // If the first try times out after the server already created the account, the retry is
      // signed straight in by the backend (same password) instead of failing with "already exists".
      const result = await retryOnce(() => register(payload).unwrap());

      await AsyncStorage.setMany({
        [StorageKeys.accessToken]: result.accessToken,
        [StorageKeys.refreshToken]: result.refreshToken,
      });
      setTokenCache(result.accessToken);
      resetAllApiCaches(dispatch);

      dispatch(
        setCurrentUser({
          id: result.id,
          email: result.email,
          fullName: result.fullName,
          role: result.role,
          phone: result.phone,
        }),
      );
    },
    [form, register, dispatch],
  );

  const handleError = useCallback((err: unknown) => {
    DEBUG_LOGGER('Registration failed', 'onSubmit', FILE, '58', ERROR);
    setServerError(apiErrorMessage(err, 'Could not create your account. Please try again.'));
  }, []);

  /** "Verify" next to the email: checks the address looks right, then emails a code. */
  const onVerifyEmail = useCallback(async () => {
    setServerError(null);
    const emailError = validateRegister(form).email;
    if (emailError) {
      setErrors((prev) => ({ ...prev, email: emailError }));
      return;
    }
    try {
      await verification.sendCode(
        form.email,
        /^\d{10}$/.test(form.phone.trim()) ? form.phone.trim() : undefined,
      );
    } catch (err) {
      handleError(err);
    }
  }, [form, verification, handleError]);

  const onConfirmEmailCode = useCallback(async () => {
    setServerError(null);
    const ok = await verification.confirmCode(form.email);
    // Clear a stale "verify first" message once it is done.
    if (ok) setErrors((prev) => (prev.email ? { ...prev, email: undefined } : prev));
  }, [form.email, verification]);

  const onSubmit = useCallback(async () => {
    setServerError(null);
    const validationErrors = validateRegister(form);
    // The details can't be saved until the email is confirmed (the server enforces this too).
    if (!validationErrors.email && !verification.isVerified(form.email)) {
      validationErrors.email = 'Please verify your email first';
    }
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      await createAccount(verification.tokenFor(form.email));
    } catch (err) {
      handleError(err);
    }
  }, [form, verification, createAccount, handleError]);

  const goToLogin = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return {
    emailVerified: verification.isVerified(form.email),
    emailAwaitingCode: verification.isAwaitingCode(form.email),
    emailCode: verification.code,
    emailCodeError: verification.codeError,
    emailResendIn: verification.resendIn,
    emailSending: verification.sending,
    emailConfirming: verification.verifying,
    onChangeEmailCode: verification.setCode,
    onVerifyEmail,
    onConfirmEmailCode,
    form,
    errors,
    serverError,
    isLoading,
    onChange,
    onBlur,
    onSubmit,
    goToLogin,
  };
}
