import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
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
  Alert,
  Chip,
} from '@mui/material';
import {
  Print as PrintIcon,
  CheckCircle as BalancedIcon,
  Error as UnbalancedIcon,
} from '@mui/icons-material';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useGetBalanceSheetQuery, useGetFiscalPeriodsQuery } from '@/api/accountingApi';
import { formatCurrency, formatDate } from '@/utils/formatters';

export default function BalanceSheetPage() {
  const dispatch = useAppDispatch();
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  const { data: periodsData } = useGetFiscalPeriodsQuery({ per_page: 100 });
  const { data, isLoading, error } = useGetBalanceSheetQuery(
    { fiscal_period_id: selectedPeriod },
    { skip: !selectedPeriod }
  );

  useEffect(() => {
    dispatch(setPageTitle('Balance Sheet'));
  }, [dispatch]);

  const periods = periodsData?.data?.data || [];
  const balanceSheet = data?.data;

  const handlePrint = () => {
    window.print();
  };

  const renderSection = (
    title: string,
    accounts: Array<{ account_code: string; account_name: string; amount: number }>,
    total: number,
    bgColor: string,
    textColor: string
  ) => (
    <Box sx={{ mb: 3 }}>
      <Typography
        variant="subtitle1"
        fontWeight="bold"
        sx={{ bgcolor: bgColor, color: textColor, p: 1, borderRadius: 1 }}
      >
        {title}
      </Typography>
      <TableContainer>
        <Table size="small">
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.account_code} hover>
                <TableCell sx={{ pl: 3 }}>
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
                  Total {title}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="subtitle2" fontWeight="bold">
                  {formatCurrency(total)}
                </Typography>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">Balance Sheet</Typography>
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
          Please select a fiscal period to view the Balance Sheet.
        </Alert>
      ) : (
        <Card>
          <CardContent>
            {/* Report Header */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Typography variant="h5" fontWeight="bold">
                Balance Sheet
              </Typography>
              <Typography variant="subtitle1">
                As of: {balanceSheet?.as_of_date ? formatDate(balanceSheet.as_of_date) : '-'}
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
                Balance Sheet report is not yet available for this period.
              </Alert>
            ) : (
              <Grid container spacing={4}>
                {/* Assets Column */}
                <Grid size={{ xs: 12, md: 6 }}>
                  {renderSection(
                    'Assets',
                    balanceSheet?.assets.accounts || [],
                    balanceSheet?.assets.total || 0,
                    'primary.light',
                    'primary.dark'
                  )}

                  {/* Total Assets */}
                  <Box sx={{ bgcolor: 'primary.main', p: 2, borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="h6" fontWeight="bold" color="white">
                        Total Assets
                      </Typography>
                      <Typography variant="h6" fontWeight="bold" color="white">
                        {formatCurrency(balanceSheet?.assets.total || 0)}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                {/* Liabilities & Equity Column */}
                <Grid size={{ xs: 12, md: 6 }}>
                  {renderSection(
                    'Liabilities',
                    balanceSheet?.liabilities.accounts || [],
                    balanceSheet?.liabilities.total || 0,
                    'warning.light',
                    'warning.dark'
                  )}

                  {renderSection(
                    'Equity',
                    balanceSheet?.equity.accounts || [],
                    balanceSheet?.equity.total || 0,
                    'success.light',
                    'success.dark'
                  )}

                  {/* Total Liabilities & Equity */}
                  <Box sx={{ bgcolor: 'primary.main', p: 2, borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="h6" fontWeight="bold" color="white">
                        Total Liabilities & Equity
                      </Typography>
                      <Typography variant="h6" fontWeight="bold" color="white">
                        {formatCurrency(balanceSheet?.total_liabilities_and_equity || 0)}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            )}

            {/* Balance Status */}
            {balanceSheet && (
              <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
                {balanceSheet.is_balanced ? (
                  <Chip
                    icon={<BalancedIcon />}
                    label="Balance Sheet is Balanced (Assets = Liabilities + Equity)"
                    color="success"
                    variant="outlined"
                  />
                ) : (
                  <Chip
                    icon={<UnbalancedIcon />}
                    label={`Out of Balance by ${formatCurrency(Math.abs((balanceSheet.assets.total) - (balanceSheet.total_liabilities_and_equity)))}`}
                    color="error"
                    variant="outlined"
                  />
                )}
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
