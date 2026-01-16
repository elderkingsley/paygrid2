import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Avatar,
  Grid,
} from '@mui/material';
import {
  Payment as PaymentIcon,
  Person as PersonIcon,
  Refresh as RetryIcon,
  CheckCircle as SuccessIcon,
  Error as FailedIcon,
} from '@mui/icons-material';
import { useAppDispatch, useNotification } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import {
  useGetPendingDisbursementsQuery,
  useGetDisbursementsQuery,
  useProcessDisbursementMutation,
  useRetryDisbursementMutation,
} from '@/api/disbursementApi';
import {
  formatCurrency,
  formatDate,
  getDisbursementStatusColor,
} from '@/utils/formatters';
import type { Expense } from '@/types';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ py: 2 }}>{children}</Box>}
    </div>
  );
}

export default function DisbursementPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();

  const [tabValue, setTabValue] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog state
  const [processDialogOpen, setProcessDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  const { data: pendingData, isLoading: pendingLoading } = useGetPendingDisbursementsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const { data: disbursementsData, isLoading: disbursementsLoading } = useGetDisbursementsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const [processDisbursement, { isLoading: isProcessing }] = useProcessDisbursementMutation();
  const [retryDisbursement, { isLoading: isRetrying }] = useRetryDisbursementMutation();

  useEffect(() => {
    dispatch(setPageTitle('Disbursements'));
  }, [dispatch]);

  const pendingExpenses = pendingData?.data?.data || [];
  const disbursements = disbursementsData?.data?.data || [];
  const pendingCount = pendingData?.data?.meta?.total || 0;
  const disbursementsCount = disbursementsData?.data?.meta?.total || 0;

  const handleProcessClick = (expense: Expense) => {
    setSelectedExpense(expense);
    setProcessDialogOpen(true);
  };

  const handleProcess = async () => {
    if (!selectedExpense) return;
    try {
      await processDisbursement({ expenseId: selectedExpense.id }).unwrap();
      success('Disbursement initiated successfully');
      setProcessDialogOpen(false);
      setSelectedExpense(null);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to process disbursement');
    }
  };

  const handleRetry = async (disbursementId: string) => {
    try {
      await retryDisbursement(disbursementId).unwrap();
      success('Disbursement retry initiated');
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to retry disbursement');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <SuccessIcon color="success" />;
      case 'failed':
        return <FailedIcon color="error" />;
      default:
        return <CircularProgress size={16} />;
    }
  };

  const renderPendingTable = () => (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Expense</TableCell>
            <TableCell>Beneficiary</TableCell>
            <TableCell>Bank Details</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell>Approved</TableCell>
            <TableCell align="center">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {pendingLoading ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : pendingExpenses.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">
                  No pending disbursements
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            pendingExpenses.map((expense) => (
              <TableRow key={expense.id} hover>
                <TableCell>
                  <Box
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/expenses/${expense.id}`)}
                  >
                    <Typography variant="body2" fontWeight="medium" color="primary">
                      {expense.expense_number}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {expense.title}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.light' }}>
                      <PersonIcon fontSize="small" />
                    </Avatar>
                    <Box>
                      <Typography variant="body2">
                        {expense.bank_account_name || 'Unknown'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {expense.beneficiary_type === 'vendor' ? 'Vendor' : 'Employee'}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {expense.bank_account_number || '-'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {expense.bank_code || '-'}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight="bold" color="primary">
                    {formatCurrency(expense.total_amount)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {expense.approved_at ? formatDate(expense.approved_at) : '-'}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<PaymentIcon />}
                    onClick={() => handleProcessClick(expense)}
                  >
                    Pay Now
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const renderDisbursementsTable = () => (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Reference</TableCell>
            <TableCell>Expense</TableCell>
            <TableCell>Recipient</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Date</TableCell>
            <TableCell align="center">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {disbursementsLoading ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : disbursements.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">
                  No disbursements found
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            disbursements.map((disbursement) => (
              <TableRow key={disbursement.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight="medium">
                    {disbursement.paystack_reference || '-'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="primary">
                    {disbursement.expense?.expense_number}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {disbursement.recipient_account_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {disbursement.recipient_account_number} - {disbursement.recipient_bank_name}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight="bold">
                    {formatCurrency(disbursement.amount)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getStatusIcon(disbursement.status)}
                    <Chip
                      label={disbursement.status}
                      color={getDisbursementStatusColor(disbursement.status)}
                      size="small"
                    />
                  </Box>
                  {disbursement.failure_reason && (
                    <Typography variant="caption" color="error" display="block">
                      {disbursement.failure_reason}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(disbursement.created_at)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  {disbursement.status === 'failed' && (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<RetryIcon />}
                      onClick={() => handleRetry(disbursement.id)}
                      disabled={isRetrying}
                    >
                      Retry
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Disbursements
      </Typography>

      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}>
            <Tab label={`Pending (${pendingCount})`} />
            <Tab label="All Disbursements" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          {renderPendingTable()}
          <TablePagination
            component="div"
            count={pendingCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {renderDisbursementsTable()}
          <TablePagination
            component="div"
            count={disbursementsCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TabPanel>
      </Card>

      {/* Process Disbursement Dialog */}
      <Dialog open={processDialogOpen} onClose={() => setProcessDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Process Disbursement</DialogTitle>
        <DialogContent>
          {selectedExpense && (
            <Box>
              <Alert severity="info" sx={{ mb: 3 }}>
                You are about to initiate a bank transfer. This action cannot be undone.
              </Alert>

              <Card variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Expense Details
                  </Typography>
                  <Typography variant="h6">{selectedExpense.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedExpense.expense_number}
                  </Typography>
                </CardContent>
              </Card>

              <Grid container spacing={2}>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Recipient
                  </Typography>
                  <Typography variant="body2" fontWeight="medium">
                    {selectedExpense.bank_account_name}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Account Number
                  </Typography>
                  <Typography variant="body2" fontWeight="medium">
                    {selectedExpense.bank_account_number}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Bank
                  </Typography>
                  <Typography variant="body2" fontWeight="medium">
                    {selectedExpense.bank_code}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary">
                    Amount
                  </Typography>
                  <Typography variant="h6" color="primary" fontWeight="bold">
                    {formatCurrency(selectedExpense.total_amount)}
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProcessDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleProcess}
            disabled={isProcessing}
            startIcon={isProcessing ? <CircularProgress size={16} /> : <PaymentIcon />}
          >
            Confirm Payment
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
