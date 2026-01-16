import { apiSlice } from './apiSlice';
import type { ApiResponse, PaginatedResponse, ExpenseApproval } from '@/types';

export interface ApprovalFilters {
  status?: string;
  page?: number;
  per_page?: number;
}

export const approvalApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get pending approvals for current user
    getPendingApprovals: builder.query<ApiResponse<PaginatedResponse<ExpenseApproval>>, ApprovalFilters>({
      query: (filters) => ({
        url: '/approvals/pending',
        params: filters,
      }),
      providesTags: (result) =>
        result?.data?.data
          ? [
              ...result.data.data.map(({ id }) => ({ type: 'Approval' as const, id })),
              { type: 'Approval', id: 'PENDING' },
            ]
          : [{ type: 'Approval', id: 'PENDING' }],
    }),

    // Get approval history for current user
    getApprovalHistory: builder.query<ApiResponse<PaginatedResponse<ExpenseApproval>>, ApprovalFilters>({
      query: (filters) => ({
        url: '/approvals/history',
        params: filters,
      }),
      providesTags: [{ type: 'Approval', id: 'HISTORY' }],
    }),

    // Get single approval with expense details
    getApproval: builder.query<ApiResponse<ExpenseApproval>, string>({
      query: (id) => `/approvals/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Approval', id }],
    }),

    // Approve expense
    approveExpense: builder.mutation<
      ApiResponse<ExpenseApproval>,
      { id: string; comments?: string }
    >({
      query: ({ id, comments }) => ({
        url: `/approvals/${id}/approve`,
        method: 'POST',
        body: { comments },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Approval', id },
        { type: 'Approval', id: 'PENDING' },
        { type: 'Approval', id: 'HISTORY' },
        { type: 'Expense', id: 'LIST' },
      ],
    }),

    // Reject expense
    rejectExpense: builder.mutation<
      ApiResponse<ExpenseApproval>,
      { id: string; reason: string }
    >({
      query: ({ id, reason }) => ({
        url: `/approvals/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Approval', id },
        { type: 'Approval', id: 'PENDING' },
        { type: 'Approval', id: 'HISTORY' },
        { type: 'Expense', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetPendingApprovalsQuery,
  useGetApprovalHistoryQuery,
  useGetApprovalQuery,
  useApproveExpenseMutation,
  useRejectExpenseMutation,
} = approvalApi;
