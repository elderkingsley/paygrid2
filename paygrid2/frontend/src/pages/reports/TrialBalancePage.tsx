import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
} from '@mui/material';
import {
  Print as PrintIcon,
  CheckCircle as BalancedIcon,
  Error as UnbalancedIcon,
} from '@mui/icons-material';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useGetTrialBalanceQuery, useGetFiscalPeriodsQuery } from '@/api/accountingApi';
import { formatCurrency } from '@/utils/formatters';

export default function TrialBalancePage() {
  const dispatch = useAppDispatch();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  const { data: periodsData } = useGetFiscalPeriodsQuery({ per_page: 100 });
  const { data, isLoading } = useGetTrialBalanceQuery(
    { fiscal_period_id: selectedPeriod || undefined },
    { skip: false }
  );

  useEffect(() => {
    dispatch(setPageTitle('Trial Balance'));
  }, [dispatch]);

  const periods = periodsData?.data?.data || [];
  const trialBalance = data?.data;
  const accounts = trialBalance?.accounts || [];

  // Group accounts by type
  const groupedAccounts = accounts.reduce((acc, account) => {
    const type = account.account_type;
    if (!acc[type]) {
      acc[type] = [];
    }
    acc[type].push(account);
    return acc;
  }, {} as Record<string, typeof accounts>);

  const accountTypeOrder = ['asset', 'liability', 'equity', 'revenue', 'expense'];
  const accountTypeLabels: Record<string, string> = {
    asset: 'Assets',
    liability: 'Liabilities',
    equity: 'Equity',
    revenue: 'Revenue',
    expense: 'Expenses',
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">Trial Balance</Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Fiscal Period</InputLabel>
            <Select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              label="Fiscal Period"
            >
              <MenuItem value="">All Periods</MenuItem>
              {periods.map((period) => (
                <MenuItem key={period.id} value={period.id}>
                  {period.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={handlePrint}
            className="no-print"
          >
            Print
          </Button>
        </Box>
      </Box>

      <Card>
        <CardContent>
          {/* Report Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h5" fontWeight="bold">
              Trial Balance
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {selectedPeriod
                ? periods.find((p) => p.id === selectedPeriod)?.name
                : 'All Periods'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Generated: {new Date().toLocaleDateString()}
            </Typography>
          </Box>

          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : accounts.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography color="text.secondary">
                No account balances found for the selected period
              </Typography>
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Account Code</TableCell>
                      <TableCell>Account Name</TableCell>
                      <TableCell align="right">Debit</TableCell>
                      <TableCell align="right">Credit</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {accountTypeOrder.map((type) => {
                      const typeAccounts = groupedAccounts[type];
                      if (!typeAccounts || typeAccounts.length === 0) return null;

                      const typeDebit = typeAccounts.reduce((sum, a) => sum + a.debit, 0);
                      const typeCredit = typeAccounts.reduce((sum, a) => sum + a.credit, 0);

                      return (
                        <Box component="tbody" key={type}>
                          {/* Type Header */}
                          <TableRow sx={{ bgcolor: 'grey.100' }}>
                            <TableCell colSpan={4}>
                              <Typography variant="subtitle2" fontWeight="bold">
                                {accountTypeLabels[type]}
                              </Typography>
                            </TableCell>
                          </TableRow>

                          {/* Accounts */}
                          {typeAccounts.map((account) => (
                            <TableRow key={account.account_code} hover>
                              <TableCell>
                                <Typography variant="body2" fontFamily="monospace">
                                  {account.account_code}
                                </Typography>
                              </TableCell>
                              <TableCell>{account.account_name}</TableCell>
                              <TableCell align="right">
                                {account.debit > 0 ? formatCurrency(account.debit) : '-'}
                              </TableCell>
                              <TableCell align="right">
                                {account.credit > 0 ? formatCurrency(account.credit) : '-'}
                              </TableCell>
                            </TableRow>
                          ))}

                          {/* Type Subtotal */}
                          <TableRow sx={{ bgcolor: 'grey.50' }}>
                            <TableCell colSpan={2}>
                              <Typography variant="body2" fontWeight="medium">
                                Total {accountTypeLabels[type]}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight="medium">
                                {typeDebit > 0 ? formatCurrency(typeDebit) : '-'}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight="medium">
                                {typeCredit > 0 ? formatCurrency(typeCredit) : '-'}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        </Box>
                      );
                    })}

                    {/* Grand Total */}
                    <TableRow sx={{ bgcolor: 'primary.main' }}>
                      <TableCell colSpan={2}>
                        <Typography variant="subtitle1" fontWeight="bold" color="white">
                          Total
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle1" fontWeight="bold" color="white">
                          {formatCurrency(trialBalance?.total_debit || 0)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle1" fontWeight="bold" color="white">
                          {formatCurrency(trialBalance?.total_credit || 0)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Balance Status */}
              <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
                {trialBalance?.is_balanced ? (
                  <Chip
                    icon={<BalancedIcon />}
                    label="Trial Balance is Balanced"
                    color="success"
                    variant="outlined"
                  />
                ) : (
                  <Chip
                    icon={<UnbalancedIcon />}
                    label={`Out of Balance by ${formatCurrency(Math.abs((trialBalance?.total_debit || 0) - (trialBalance?.total_credit || 0)))}`}
                    color="error"
                    variant="outlined"
                  />
                )}
              </Box>
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
