import { useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Skeleton,
} from '@mui/material';
import {
  Receipt as ExpenseIcon,
  CheckCircle as ApprovalIcon,
  Payment as PaymentIcon,
  AccountBalance as BalanceIcon,
  TrendingUp as TrendingUpIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth, useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { formatCurrency, formatRelativeTime, getExpenseStatusColor, getExpenseStatusLabel } from '@/utils/formatters';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  loading?: boolean;
}

function StatCard({ title, value, icon, color, loading }: StatCardProps) {
  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Typography color="text.secondary" variant="body2" gutterBottom>
              {title}
            </Typography>
            {loading ? (
              <Skeleton width={100} height={40} />
            ) : (
              <Typography variant="h4" fontWeight="bold">
                {value}
              </Typography>
            )}
          </Box>
          <Avatar sx={{ bgcolor: color, width: 48, height: 48 }}>{icon}</Avatar>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  useEffect(() => {
    dispatch(setPageTitle('Dashboard'));
  }, [dispatch]);

  // Mock data - will be replaced with actual API calls
  const stats = {
    totalExpenses: 45,
    pendingApprovals: 8,
    pendingDisbursements: 3,
    accountBalance: 2500000,
  };

  const recentExpenses = [
    {
      id: '1',
      expense_number: 'EXP-2024-0045',
      title: 'Office Supplies',
      total_amount: 45000,
      status: 'pending_approval',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: '2',
      expense_number: 'EXP-2024-0044',
      title: 'Travel Reimbursement',
      total_amount: 125000,
      status: 'approved',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: '3',
      expense_number: 'EXP-2024-0043',
      title: 'Software Subscription',
      total_amount: 89000,
      status: 'paid',
      created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const pendingApprovals = [
    {
      id: '1',
      expense_number: 'EXP-2024-0045',
      title: 'Office Supplies',
      requester: 'John Doe',
      total_amount: 45000,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: '2',
      expense_number: 'EXP-2024-0042',
      title: 'Marketing Materials',
      requester: 'Jane Smith',
      total_amount: 250000,
      created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
  ];

  return (
    <Box>
      {/* Welcome Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Welcome back, {user?.first_name}!
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Here's what's happening with your expenses today.
        </Typography>
      </Box>

      {/* Stats Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total Expenses"
            value={stats.totalExpenses}
            icon={<ExpenseIcon />}
            color="#1976d2"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Pending Approvals"
            value={stats.pendingApprovals}
            icon={<ApprovalIcon />}
            color="#ed6c02"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Pending Disbursements"
            value={stats.pendingDisbursements}
            icon={<PaymentIcon />}
            color="#9c27b0"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Account Balance"
            value={formatCurrency(stats.accountBalance)}
            icon={<BalanceIcon />}
            color="#2e7d32"
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/expenses/new')}
          >
            New Expense
          </Button>
          <Button
            variant="outlined"
            startIcon={<ApprovalIcon />}
            onClick={() => navigate('/approvals')}
          >
            Review Approvals
          </Button>
          <Button
            variant="outlined"
            startIcon={<TrendingUpIcon />}
            onClick={() => navigate('/reports/expense-summary')}
          >
            View Reports
          </Button>
        </Box>
      </Box>

      {/* Recent Activity */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Recent Expenses</Typography>
                <Button size="small" onClick={() => navigate('/expenses')}>
                  View All
                </Button>
              </Box>
              <List disablePadding>
                {recentExpenses.map((expense) => (
                  <ListItem
                    key={expense.id}
                    sx={{ px: 0, cursor: 'pointer' }}
                    onClick={() => navigate(`/expenses/${expense.id}`)}
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: 'primary.light' }}>
                        <ExpenseIcon />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={expense.title}
                      secondary={
                        <Box component="span" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          {expense.expense_number} &bull; {formatRelativeTime(expense.created_at)}
                        </Box>
                      }
                    />
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" fontWeight="bold">
                        {formatCurrency(expense.total_amount)}
                      </Typography>
                      <Chip
                        label={getExpenseStatusLabel(expense.status)}
                        color={getExpenseStatusColor(expense.status)}
                        size="small"
                      />
                    </Box>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Pending Your Approval</Typography>
                <Button size="small" onClick={() => navigate('/approvals')}>
                  View All
                </Button>
              </Box>
              {pendingApprovals.length > 0 ? (
                <List disablePadding>
                  {pendingApprovals.map((approval) => (
                    <ListItem
                      key={approval.id}
                      sx={{ px: 0, cursor: 'pointer' }}
                      onClick={() => navigate(`/approvals/${approval.id}`)}
                    >
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'warning.light' }}>
                          <ApprovalIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={approval.title}
                        secondary={
                          <Box component="span">
                            {approval.expense_number} &bull; by {approval.requester}
                          </Box>
                        }
                      />
                      <Typography variant="body2" fontWeight="bold">
                        {formatCurrency(approval.total_amount)}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    No pending approvals
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
