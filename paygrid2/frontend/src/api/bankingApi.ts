import { apiSlice } from './apiSlice';
import type {
  ApiResponse,
  PaginatedResponse,
  BankAccount,
  BankTransaction,
  Bank,
  BankVerificationResponse,
} from '@/types';

export const bankingApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get bank accounts
    getBankAccounts: builder.query<ApiResponse<PaginatedResponse<BankAccount>>, { page?: number; per_page?: number }>({
      query: (params) => ({
        url: '/banking/accounts',
        params,
      }),
      providesTags: [{ type: 'BankAccount', id: 'LIST' }],
    }),

    // Get Paystack balance
    getPaystackBalance: builder.query<ApiResponse<{ balance: number; currency: string }>, void>({
      query: () => '/banking/balance',
    }),

    // Get bank transactions
    getTransactions: builder.query<
      ApiResponse<PaginatedResponse<BankTransaction>>,
      { page?: number; per_page?: number; bank_account_id?: string; type?: string }
    >({
      query: (params) => ({
        url: '/banking/transactions',
        params,
      }),
      providesTags: [{ type: 'Transaction', id: 'LIST' }],
    }),

    // Create DVA
    createDVA: builder.mutation<ApiResponse<BankAccount>, void>({
      query: () => ({
        url: '/banking/dva/create',
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'BankAccount', id: 'LIST' }],
    }),

    // Verify bank account
    verifyBankAccount: builder.mutation<
      ApiResponse<BankVerificationResponse>,
      { account_number: string; bank_code: string }
    >({
      query: (data) => ({
        url: '/banking/verify-account',
        method: 'POST',
        body: data,
      }),
    }),

    // Get list of banks
    getBanks: builder.query<ApiResponse<Bank[]>, void>({
      query: () => '/banking/banks',
    }),
  }),
});

export const {
  useGetBankAccountsQuery,
  useGetPaystackBalanceQuery,
  useGetTransactionsQuery,
  useCreateDVAMutation,
  useVerifyBankAccountMutation,
  useGetBanksQuery,
} = bankingApi;
