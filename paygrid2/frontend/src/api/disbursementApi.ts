import { apiSlice } from './apiSlice';
import type { ApiResponse, PaginatedResponse, Disbursement, Expense } from '@/types';

export interface DisbursementFilters {
  status?: string;
  page?: number;
  per_page?: number;
}

export const disbursementApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get all disbursements
    getDisbursements: builder.query<ApiResponse<PaginatedResponse<Disbursement>>, DisbursementFilters>({
      query: (filters) => ({
        url: '/disbursements',
        params: filters,
      }),
      providesTags: (result) =>
        result?.data?.data
          ? [
              ...result.data.data.map(({ id }) => ({ type: 'Disbursement' as const, id })),
              { type: 'Disbursement', id: 'LIST' },
            ]
          : [{ type: 'Disbursement', id: 'LIST' }],
    }),

    // Get pending disbursements (approved expenses awaiting payment)
    getPendingDisbursements: builder.query<ApiResponse<PaginatedResponse<Expense>>, DisbursementFilters>({
      query: (filters) => ({
        url: '/disbursements/pending',
        params: filters,
      }),
      providesTags: [{ type: 'Disbursement', id: 'PENDING' }],
    }),

    // Get single disbursement
    getDisbursement: builder.query<ApiResponse<Disbursement>, string>({
      query: (id) => `/disbursements/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Disbursement', id }],
    }),

    // Process disbursement (initiate payment)
    processDisbursement: builder.mutation<
      ApiResponse<Disbursement>,
      { expenseId: string; bankAccountId?: string }
    >({
      query: ({ expenseId, bankAccountId }) => ({
        url: `/disbursements/${expenseId}/process`,
        method: 'POST',
        body: { bank_account_id: bankAccountId },
      }),
      invalidatesTags: [
        { type: 'Disbursement', id: 'LIST' },
        { type: 'Disbursement', id: 'PENDING' },
        { type: 'Expense', id: 'LIST' },
        { type: 'BankAccount', id: 'LIST' },
      ],
    }),

    // Retry failed disbursement
    retryDisbursement: builder.mutation<ApiResponse<Disbursement>, string>({
      query: (id) => ({
        url: `/disbursements/${id}/retry`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Disbursement', id },
        { type: 'Disbursement', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetDisbursementsQuery,
  useGetPendingDisbursementsQuery,
  useGetDisbursementQuery,
  useProcessDisbursementMutation,
  useRetryDisbursementMutation,
} = disbursementApi;
