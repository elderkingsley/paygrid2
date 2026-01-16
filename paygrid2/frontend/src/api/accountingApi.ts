import { apiSlice } from './apiSlice';
import type {
  ApiResponse,
  PaginatedResponse,
  ChartOfAccount,
  JournalEntry,
  FiscalPeriod,
  Budget,
} from '@/types';

export interface TrialBalanceAccount {
  account_code: string;
  account_name: string;
  account_type: string;
  debit: number;
  credit: number;
}

export interface TrialBalanceResponse {
  accounts: TrialBalanceAccount[];
  total_debit: number;
  total_credit: number;
  is_balanced: boolean;
}

export interface IncomeStatementAccount {
  account_code: string;
  account_name: string;
  amount: number;
}

export interface IncomeStatementResponse {
  period: string;
  revenue: {
    accounts: IncomeStatementAccount[];
    total: number;
  };
  expenses: {
    accounts: IncomeStatementAccount[];
    total: number;
  };
  net_income: number;
}

export interface BalanceSheetResponse {
  as_of_date: string;
  assets: {
    accounts: IncomeStatementAccount[];
    total: number;
  };
  liabilities: {
    accounts: IncomeStatementAccount[];
    total: number;
  };
  equity: {
    accounts: IncomeStatementAccount[];
    total: number;
  };
  total_liabilities_and_equity: number;
  is_balanced: boolean;
}

export const accountingApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Chart of Accounts
    getAccounts: builder.query<ApiResponse<PaginatedResponse<ChartOfAccount>>, { page?: number; per_page?: number }>({
      query: (params) => ({
        url: '/accounts',
        params,
      }),
      providesTags: [{ type: 'Account', id: 'LIST' }],
    }),

    getAccount: builder.query<ApiResponse<ChartOfAccount>, string>({
      query: (id) => `/accounts/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Account', id }],
    }),

    createAccount: builder.mutation<ApiResponse<ChartOfAccount>, Partial<ChartOfAccount>>({
      query: (data) => ({
        url: '/accounts',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [{ type: 'Account', id: 'LIST' }],
    }),

    updateAccount: builder.mutation<ApiResponse<ChartOfAccount>, { id: string; data: Partial<ChartOfAccount> }>({
      query: ({ id, data }) => ({
        url: `/accounts/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Account', id },
        { type: 'Account', id: 'LIST' },
      ],
    }),

    // Journal Entries
    getJournalEntries: builder.query<ApiResponse<PaginatedResponse<JournalEntry>>, { page?: number; per_page?: number; fiscal_period_id?: string }>({
      query: (params) => ({
        url: '/journal-entries',
        params,
      }),
      providesTags: [{ type: 'JournalEntry', id: 'LIST' }],
    }),

    getJournalEntry: builder.query<ApiResponse<JournalEntry>, string>({
      query: (id) => `/journal-entries/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'JournalEntry', id }],
    }),

    // Fiscal Periods
    getFiscalPeriods: builder.query<ApiResponse<PaginatedResponse<FiscalPeriod>>, { page?: number; per_page?: number }>({
      query: (params) => ({
        url: '/fiscal-periods',
        params,
      }),
      providesTags: [{ type: 'FiscalPeriod', id: 'LIST' }],
    }),

    // Reports
    getTrialBalance: builder.query<ApiResponse<TrialBalanceResponse>, { fiscal_period_id?: string }>({
      query: (params) => ({
        url: '/reports/trial-balance',
        params,
      }),
    }),

    getIncomeStatement: builder.query<ApiResponse<IncomeStatementResponse>, { fiscal_period_id: string }>({
      query: (params) => ({
        url: '/reports/income-statement',
        params,
      }),
    }),

    getBalanceSheet: builder.query<ApiResponse<BalanceSheetResponse>, { fiscal_period_id: string }>({
      query: (params) => ({
        url: '/reports/balance-sheet',
        params,
      }),
    }),

    getExpenseSummary: builder.query<ApiResponse<{
      total_count: number;
      total_amount: number;
      by_status: Array<{ status: string; count: number; total: number }>;
      by_department: Array<{ department_id: string; department: { name: string }; count: number; total: number }>;
    }>, { from_date?: string; to_date?: string }>({
      query: (params) => ({
        url: '/reports/expense-summary',
        params,
      }),
    }),

    // Budgets
    getBudgets: builder.query<ApiResponse<PaginatedResponse<Budget>>, { page?: number; per_page?: number; fiscal_period_id?: string }>({
      query: (params) => ({
        url: '/budgets',
        params,
      }),
      providesTags: [{ type: 'Budget', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetAccountsQuery,
  useGetAccountQuery,
  useCreateAccountMutation,
  useUpdateAccountMutation,
  useGetJournalEntriesQuery,
  useGetJournalEntryQuery,
  useGetFiscalPeriodsQuery,
  useGetTrialBalanceQuery,
  useGetIncomeStatementQuery,
  useGetBalanceSheetQuery,
  useGetExpenseSummaryQuery,
  useGetBudgetsQuery,
} = accountingApi;
