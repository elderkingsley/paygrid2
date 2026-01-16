import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '@/features/store';

const baseQuery = fetchBaseQuery({
  baseUrl: '/api/v1',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    headers.set('Accept', 'application/json');
    return headers;
  },
});

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'User',
    'Organization',
    'Department',
    'Vendor',
    'Expense',
    'Approval',
    'Workflow',
    'Account',
    'JournalEntry',
    'FiscalPeriod',
    'Budget',
    'BankAccount',
    'Transaction',
    'Disbursement',
  ],
  endpoints: () => ({}),
});
