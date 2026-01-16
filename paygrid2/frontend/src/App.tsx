import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { store } from '@/features/store';
import { theme } from '@/utils/theme';

// Layout
import AppLayout from '@/components/layout/AppLayout';

// Auth pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';

// Main pages
import DashboardPage from '@/pages/DashboardPage';
import ExpenseListPage from '@/pages/expenses/ExpenseListPage';
import ExpenseFormPage from '@/pages/expenses/ExpenseFormPage';
import ApprovalQueuePage from '@/pages/approvals/ApprovalQueuePage';
import DisbursementPage from '@/pages/disbursements/DisbursementPage';

// Report pages
import TrialBalancePage from '@/pages/reports/TrialBalancePage';
import IncomeStatementPage from '@/pages/reports/IncomeStatementPage';
import BalanceSheetPage from '@/pages/reports/BalanceSheetPage';
import ExpenseSummaryPage from '@/pages/reports/ExpenseSummaryPage';

// Banking pages
import BankingPage from '@/pages/banking/BankingPage';

// Settings pages
import DepartmentsPage from '@/pages/settings/DepartmentsPage';
import VendorsPage from '@/pages/settings/VendorsPage';
import UsersPage from '@/pages/settings/UsersPage';
import WorkflowsPage from '@/pages/settings/WorkflowsPage';
import OrganizationPage from '@/pages/settings/OrganizationPage';
import ChartOfAccountsPage from '@/pages/settings/ChartOfAccountsPage';

function App() {
  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected routes */}
            <Route path="/" element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />

              {/* Expense routes */}
              <Route path="expenses" element={<ExpenseListPage />} />
              <Route path="expenses/new" element={<ExpenseFormPage />} />
              <Route path="expenses/:id" element={<ComingSoon title="Expense Details" />} />
              <Route path="expenses/:id/edit" element={<ExpenseFormPage />} />

              {/* Approval routes */}
              <Route path="approvals" element={<ApprovalQueuePage />} />
              <Route path="approvals/:id" element={<ComingSoon title="Approval Details" />} />

              {/* Disbursement routes */}
              <Route path="disbursements" element={<DisbursementPage />} />

              {/* Banking routes */}
              <Route path="banking" element={<BankingPage />} />

              {/* Accounting routes */}
              <Route path="accounting/accounts" element={<ChartOfAccountsPage />} />
              <Route path="accounting/journal-entries" element={<ComingSoon title="Journal Entries" />} />
              <Route path="accounting/fiscal-periods" element={<ComingSoon title="Fiscal Periods" />} />

              {/* Report routes */}
              <Route path="reports/trial-balance" element={<TrialBalancePage />} />
              <Route path="reports/income-statement" element={<IncomeStatementPage />} />
              <Route path="reports/balance-sheet" element={<BalanceSheetPage />} />
              <Route path="reports/expense-summary" element={<ExpenseSummaryPage />} />

              {/* Settings routes */}
              <Route path="settings/organization" element={<OrganizationPage />} />
              <Route path="settings/users" element={<UsersPage />} />
              <Route path="settings/departments" element={<DepartmentsPage />} />
              <Route path="settings/vendors" element={<VendorsPage />} />
              <Route path="settings/workflows" element={<WorkflowsPage />} />

              {/* Profile */}
              <Route path="profile" element={<ComingSoon title="Profile" />} />

              {/* 404 */}
              <Route path="*" element={<ComingSoon title="Page Not Found" />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </Provider>
  );
}

// Placeholder component for pages not yet implemented
import { useEffect } from 'react';
import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';

function ComingSoon({ title }: { title: string }) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(setPageTitle(title));
  }, [dispatch, title]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '50vh',
        textAlign: 'center',
      }}
    >
      <Typography variant="h4" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        This page is coming soon.
      </Typography>
      <Button variant="outlined" onClick={() => navigate(-1)}>
        Go Back
      </Button>
    </Box>
  );
}

export default App;
