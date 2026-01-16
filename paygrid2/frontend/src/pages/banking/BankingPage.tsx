import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Chip,
  Button,
  Alert,
  Avatar,
  Tab,
  Tabs,
} from '@mui/material';
import {
  AccountBalance as BankIcon,
  ArrowUpward as DepositIcon,
  ArrowDownward as WithdrawIcon,
  ContentCopy as CopyIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useAppDispatch, useNotification } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import {
  useGetBankAccountsQuery,
  useGetPaystackBalanceQuery,
  useGetTransactionsQuery,
  useCreateDVAMutation,
} from '@/api/bankingApi';
import { formatCurrency, formatDate, formatRelativeTime } from '@/utils/formatters';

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

export default function BankingPage() {
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();
  const [tabValue, setTabValue] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const { data: accountsData, isLoading: accountsLoading } = useGetBankAccountsQuery({});
  const { data: balanceData, isLoading: balanceLoading } = useGetPaystackBalanceQuery();
  const { data: transactionsData, isLoading: transactionsLoading } = useGetTransactionsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const [createDVA, { isLoading: isCreatingDVA }] = useCreateDVAMutation();

  useEffect(() => {
    dispatch(setPageTitle('Banking'));
  }, [dispatch]);

  const accounts = accountsData?.data?.data || [];
  const primaryAccount = accounts.find((a) => a.is_primary);
  const transactions = transactionsData?.data?.data || [];
  const totalTransactions = transactionsData?.data?.meta?.total || 0;
  const paystackBalance = balanceData?.data?.balance || 0;

  const handleCopyAccountNumber = (accountNumber: string) => {
    navigator.clipboard.writeText(accountNumber);
    success('Account number copied to clipboard');
  };

  const handleCreateDVA = async () => {
    try {
      await createDVA().unwrap();
      success('Virtual account created successfully');
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to create virtual account');
    }
  };

  const getTransactionIcon = (type: string) => {
    return type === 'credit' ? (
      <Avatar sx={{ bgcolor: 'success.light', width: 32, height: 32 }}>
        <DepositIcon fontSize="small" />
      </Avatar>
    ) : (
      <Avatar sx={{ bgcolor: 'error.light', width: 32, height: 32 }}>
        <WithdrawIcon fontSize="small" />
      </Avatar>
    );
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Banking
      </Typography>

      {/* Account Overview */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Available Balance
                  </Typography>
                  {balanceLoading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    <Typography variant="h4" fontWeight="bold">
                      {formatCurrency(paystackBalance)}
                    </Typography>
                  )}
                </Box>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)' }}>
                  <BankIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          {accountsLoading ? (
            <Card>
              <CardContent sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </CardContent>
            </Card>
          ) : primaryAccount ? (
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">
                      Virtual Account (DVA)
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {primaryAccount.account_name}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                      <Typography variant="h5" fontFamily="monospace">
                        {primaryAccount.account_number}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => handleCopyAccountNumber(primaryAccount.account_number)}
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {primaryAccount.bank_name}
                    </Typography>
                  </Box>
                  <Chip
                    label={primaryAccount.status}
                    color={primaryAccount.status === 'active' ? 'success' : 'default'}
                    size="small"
                  />
                </Box>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent>
                <Alert severity="info" sx={{ mb: 2 }}>
                  No virtual account found. Create one to receive payments.
                </Alert>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleCreateDVA}
                  disabled={isCreatingDVA}
                >
                  {isCreatingDVA ? <CircularProgress size={20} /> : 'Create Virtual Account'}
                </Button>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Transactions */}
      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}>
            <Tab label="All Transactions" />
            <Tab label="Deposits" />
            <Tab label="Withdrawals" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          <TransactionsTable
            transactions={transactions}
            loading={transactionsLoading}
            total={totalTransactions}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(0);
            }}
            getTransactionIcon={getTransactionIcon}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <TransactionsTable
            transactions={transactions.filter((t) => t.transaction_type === 'credit')}
            loading={transactionsLoading}
            total={transactions.filter((t) => t.transaction_type === 'credit').length}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(0);
            }}
            getTransactionIcon={getTransactionIcon}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <TransactionsTable
            transactions={transactions.filter((t) => t.transaction_type === 'debit')}
            loading={transactionsLoading}
            total={transactions.filter((t) => t.transaction_type === 'debit').length}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(0);
            }}
            getTransactionIcon={getTransactionIcon}
          />
        </TabPanel>
      </Card>
    </Box>
  );
}

// Need to import IconButton
import { IconButton } from '@mui/material';
import type { BankTransaction } from '@/types';

interface TransactionsTableProps {
  transactions: BankTransaction[];
  loading: boolean;
  total: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (value: number) => void;
  getTransactionIcon: (type: string) => React.ReactNode;
}

function TransactionsTable({
  transactions,
  loading,
  total,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  getTransactionIcon,
}: TransactionsTableProps) {
  return (
    <>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Reference</TableCell>
              <TableCell>Description</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell align="right">Balance</TableCell>
              <TableCell>Date</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    No transactions found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => (
                <TableRow key={tx.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getTransactionIcon(tx.transaction_type)}
                      <Chip
                        label={tx.transaction_type}
                        color={tx.transaction_type === 'credit' ? 'success' : 'error'}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontFamily="monospace">
                      {tx.reference}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {tx.description || '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {tx.source_type}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography
                      variant="body2"
                      fontWeight="bold"
                      color={tx.transaction_type === 'credit' ? 'success.main' : 'error.main'}
                    >
                      {tx.transaction_type === 'credit' ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">
                      {formatCurrency(tx.balance_after)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {formatDate(tx.transaction_date)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatRelativeTime(tx.transaction_date)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={(_, newPage) => onPageChange(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
        rowsPerPageOptions={[5, 10, 25, 50]}
      />
    </>
  );
}
