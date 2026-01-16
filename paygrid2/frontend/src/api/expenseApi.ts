import { apiSlice } from './apiSlice';
import type {
  ApiResponse,
  PaginatedResponse,
  Expense,
  ExpenseLine,
} from '@/types';

export interface ExpenseFilters {
  status?: string;
  department_id?: string;
  requester_id?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface CreateExpenseRequest {
  title: string;
  description?: string;
  department_id?: string;
  beneficiary_type: 'employee' | 'vendor';
  beneficiary_id?: string;
  bank_account_number?: string;
  bank_account_name?: string;
  bank_code?: string;
  payment_method?: 'bank_transfer' | 'cash' | 'cheque';
  due_date?: string;
  lines: Omit<ExpenseLine, 'id' | 'expense_id'>[];
}

export interface UpdateExpenseRequest extends Partial<CreateExpenseRequest> {
  id: string;
}

export const expenseApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Get expenses list
    getExpenses: builder.query<ApiResponse<PaginatedResponse<Expense>>, ExpenseFilters>({
      query: (filters) => ({
        url: '/expenses',
        params: filters,
      }),
      providesTags: (result) =>
        result?.data?.data
          ? [
              ...result.data.data.map(({ id }) => ({ type: 'Expense' as const, id })),
              { type: 'Expense', id: 'LIST' },
            ]
          : [{ type: 'Expense', id: 'LIST' }],
    }),

    // Get single expense
    getExpense: builder.query<ApiResponse<Expense>, string>({
      query: (id) => `/expenses/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Expense', id }],
    }),

    // Create expense
    createExpense: builder.mutation<ApiResponse<Expense>, CreateExpenseRequest>({
      query: (data) => ({
        url: '/expenses',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [{ type: 'Expense', id: 'LIST' }],
    }),

    // Update expense
    updateExpense: builder.mutation<ApiResponse<Expense>, UpdateExpenseRequest>({
      query: ({ id, ...data }) => ({
        url: `/expenses/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Expense', id },
        { type: 'Expense', id: 'LIST' },
      ],
    }),

    // Delete expense
    deleteExpense: builder.mutation<ApiResponse<null>, string>({
      query: (id) => ({
        url: `/expenses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Expense', id: 'LIST' }],
    }),

    // Submit expense for approval
    submitExpense: builder.mutation<ApiResponse<Expense>, string>({
      query: (id) => ({
        url: `/expenses/${id}/submit`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Expense', id },
        { type: 'Expense', id: 'LIST' },
        { type: 'Approval', id: 'LIST' },
      ],
    }),

    // Recall expense from approval
    recallExpense: builder.mutation<ApiResponse<Expense>, string>({
      query: (id) => ({
        url: `/expenses/${id}/recall`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Expense', id },
        { type: 'Expense', id: 'LIST' },
      ],
    }),

    // Upload attachment
    uploadAttachment: builder.mutation<
      ApiResponse<{ id: string; file_name: string; file_path: string }>,
      { expenseId: string; file: File }
    >({
      query: ({ expenseId, file }) => {
        const formData = new FormData();
        formData.append('file', file);
        return {
          url: `/expenses/${expenseId}/attachments`,
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: (_result, _error, { expenseId }) => [
        { type: 'Expense', id: expenseId },
      ],
    }),

    // Delete attachment
    deleteAttachment: builder.mutation<
      ApiResponse<null>,
      { expenseId: string; attachmentId: string }
    >({
      query: ({ expenseId, attachmentId }) => ({
        url: `/expenses/${expenseId}/attachments/${attachmentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { expenseId }) => [
        { type: 'Expense', id: expenseId },
      ],
    }),

    // Get expense history
    getExpenseHistory: builder.query<
      ApiResponse<{ changes: Array<{ action: string; user: string; date: string; details: Record<string, unknown> }> }>,
      string
    >({
      query: (id) => `/expenses/${id}/history`,
    }),
  }),
});

export const {
  useGetExpensesQuery,
  useGetExpenseQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useDeleteExpenseMutation,
  useSubmitExpenseMutation,
  useRecallExpenseMutation,
  useUploadAttachmentMutation,
  useDeleteAttachmentMutation,
  useGetExpenseHistoryQuery,
} = expenseApi;
