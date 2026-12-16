import { createApi } from '@reduxjs/toolkit/query/react';
import { axiosBaseQuery } from '@/api/apiConfigs';
import { endpoints } from '@/api/APIUtils';
import {
  AuthData,
  AuthUser,
  ChangePasswordRequest,
  DeleteAccountRequest,
  LoginRequest,
  RegisterRequest,
  SendEmailCodeRequest,
  SendEmailCodeResponse,
  VerifyEmailCodeRequest,
  VerifyEmailCodeResponse,
  RequestPasswordResetRequest,
  ResetPasswordRequest,
  UpdateMeRequest,
} from './types';
import { ApiEnvelope } from '../types';

/** Sign-up and sign-in can land on a sleeping hosted server; give them longer than the 20s default. */
const AUTH_TIMEOUT_MS = 60_000;

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Me'],
  endpoints: (builder) => ({
    login: builder.mutation<AuthData, LoginRequest>({
      query: (data) => ({ endpoint: endpoints.login, method: 'post', data, timeout: AUTH_TIMEOUT_MS }),
      transformResponse: (res: ApiEnvelope<AuthData>) => res.data,
      invalidatesTags: ['Me'],
    }),

    sendEmailCode: builder.mutation<SendEmailCodeResponse, SendEmailCodeRequest>({
      query: (data) => ({ endpoint: endpoints.sendEmailCode, method: 'post', data, timeout: AUTH_TIMEOUT_MS }),
      transformResponse: (res: ApiEnvelope<SendEmailCodeResponse>) => res.data,
    }),

    verifyEmailCode: builder.mutation<VerifyEmailCodeResponse, VerifyEmailCodeRequest>({
      query: (data) => ({ endpoint: endpoints.verifyEmailCode, method: 'post', data, timeout: AUTH_TIMEOUT_MS }),
      transformResponse: (res: ApiEnvelope<VerifyEmailCodeResponse>) => res.data,
    }),

    register: builder.mutation<AuthData, RegisterRequest>({
      query: (data) => ({ endpoint: endpoints.register, method: 'post', data, timeout: AUTH_TIMEOUT_MS }),
      transformResponse: (res: ApiEnvelope<AuthData>) => res.data,
      invalidatesTags: ['Me'],
    }),

    getMe: builder.query<AuthUser, void>({
      query: () => ({ endpoint: endpoints.me, method: 'get' }),
      transformResponse: (res: ApiEnvelope<AuthUser>) => res.data,
      providesTags: ['Me'],
    }),

    updateMe: builder.mutation<AuthUser, UpdateMeRequest>({
      query: (data) => ({ endpoint: endpoints.me, method: 'patch', data }),
      transformResponse: (res: ApiEnvelope<AuthUser>) => res.data,
      invalidatesTags: ['Me'],
    }),

    changePassword: builder.mutation<void, ChangePasswordRequest>({
      query: (data) => ({ endpoint: endpoints.changePassword, method: 'post', data }),
      transformResponse: () => undefined,
    }),

    requestPasswordReset: builder.mutation<void, RequestPasswordResetRequest>({
      query: (data) => ({ endpoint: endpoints.forgotPassword, method: 'post', data }),
      transformResponse: () => undefined,
    }),

    resetPassword: builder.mutation<void, ResetPasswordRequest>({
      query: (data) => ({ endpoint: endpoints.resetPassword, method: 'post', data }),
      transformResponse: () => undefined,
    }),

    deleteAccount: builder.mutation<void, DeleteAccountRequest>({
      query: (data) => ({ endpoint: endpoints.deleteAccount, method: 'delete', data }),
      transformResponse: () => undefined,
    }),
  }),
});

export const {
  useLoginMutation,
  useSendEmailCodeMutation,
  useVerifyEmailCodeMutation,
  useRegisterMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useRequestPasswordResetMutation,
  useResetPasswordMutation,
  useDeleteAccountMutation,
} = authApi;
