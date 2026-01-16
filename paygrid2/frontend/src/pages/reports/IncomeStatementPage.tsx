import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Typography,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Divider,
  Alert,
} from '@mui/material';
import { Print as PrintIcon, TrendingUp, TrendingDown } from '@mui/icons-material';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useGetIncomeStatementQuery, useGetFiscalPeriodsQuery } from '@/api/accountingApi';
import { formatCurrency } from '@/utils/formatters';

export default function IncomeStatementPage() {
  const dispatch = useAppDispatch();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  const { data: periodsData } = useGetFiscalPeriodsQuery({ per_page: 100 });
  const { data, isLoading, error } = useGetIncomeStatementQuery(
    { fiscal_period_id: selectedPeriod },
    { skip: !selectedPeriod }
  );

  useEffect(() => {
    dispatch(setPageTitle('Income Statement'));
  }, [dispatch]);

  const periods = periodsData?.data?.data || [];
  const incomeStatement = data?.data;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">Income Statement (P&L)</Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 200 }} required>
            <InputLabel>Fiscal Period</InputLabel>
            <Select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              label="Fiscal Period"
            >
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
            disabled={!selectedPeriod}
            className="no-print"
          >
            Print
          </Button>
        </Box>
      </Box>

      {!selectedPeriod ? (
        <Alert severity="info">
          Please select a fiscal period to view the Income Statement.
        </Alert>
      ) : (
        <Card>
          <CardContent>
            {/* Report Header */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography variant="h5" fontWeight="bold">
                Income Statement
              </Typography>
              <Typography variant="subtitle1">
                For the Period: {incomeStatement?.period || '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Generated: {new Date().toLocaleDateString()}
              </Typography>
            </Box>

            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Alert severity="warning">
                Income Statement report is not yet available for this period.
              </Alert>
            ) : (
              <TableContainer>
                <Table>
                  <TableBody>
                    {/* Revenue Section */}
                    <TableRow sx={{ bgcolor: 'success.light' }}>
                      <TableCell colSpan={2}>
                        <Typography variant="subtitle1" fontWeight="bold" color="success.dark">
                          Revenue
                        </Typography>
                      </TableCell>
                    </TableRow>
                    {incomeStatement?.revenue.accounts.map((account) => (
                      <TableRow key={account.account_code} hover>
                        <TableCell sx={{ pl: 4 }}>
                          <Typography variant="body2">
                            {account.account_code} - {account.account_name}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2">
                            {formatCurrency(account.amount)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: 'grey.100' }}>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="bold">
                          Total Revenue
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2" fontWeight="bold" color="success.main">
                          {formatCurrency(incomeStatement?.revenue.total || 0)}
                        </Typography>
                      </TableCell>
                    </TableRow>

                    {/* Spacing */}
                    <TableRow>
                      <TableCell colSpan={2} sx={{ py: 2 }} />
                    </TableRow>

                    {/* Expenses Section */}
                    <TableRow sx={{ bgcolor: 'error.light' }}>
                      <TableCell colSpan={2}>
                        <Typography variant="subtitle1" fontWeight="bold" color="error.dark">
                          Expenses
                        </Typography>
                      </TableCell>
                    </TableRow>
                    {incomeStatement?.expenses.accounts.map((account) => (
                      <TableRow key={account.account_code} hover>
                        <TableCell sx={{ pl: 4 }}>
                          <Typography variant="body2">
                            {account.account_code} - {account.account_name}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2">
                            {formatCurrency(account.amount)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: 'grey.100' }}>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight="bold">
                          Total Expenses
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2" fontWeight="bold" color="error.main">
                          {formatCurrency(incomeStatement?.expenses.total || 0)}
                        </Typography>
                      </TableCell>
                    </TableRow>

                    {/* Spacing */}
                    <TableRow>
                      <TableCell colSpan={2} sx={{ py: 2 }}>
                        <Divider />
                      </TableCell>
                    </TableRow>

                    {/* Net Income */}
                    <TableRow sx={{ bgcolor: 'primary.main' }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {(incomeStatement?.net_income || 0) >= 0 ? (
                            <TrendingUp sx={{ color: 'white' }} />
                          ) : (
                            <TrendingDown sx={{ color: 'white' }} />
                          )}
                          <Typography variant="h6" fontWeight="bold" color="white">
                            {(incomeStatement?.net_income || 0) >= 0 ? 'Net Income' : 'Net Loss'}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="h6" fontWeight="bold" color="white">
                          {formatCurrency(Math.abs(incomeStatement?.net_income || 0))}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
