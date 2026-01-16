import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Typography,
  CircularProgress,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { Print as PrintIcon } from '@mui/icons-material';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useGetExpenseSummaryQuery } from '@/api/accountingApi';
import { formatCurrency, getExpenseStatusColor, getExpenseStatusLabel } from '@/utils/formatters';

export default function ExpenseSummaryPage() {
  const dispatch = useAppDispatch();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data, isLoading, refetch } = useGetExpenseSummaryQuery({
    from_date: fromDate || undefined,
    to_date: toDate || undefined,
  });

  useEffect(() => {
    dispatch(setPageTitle('Expense Summary'));
  }, [dispatch]);

  const summary = data?.data;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">Expense Summary</Typography>
        <Button
          variant="outlined"
          startIcon={<PrintIcon />}
          onClick={handlePrint}
          className="no-print"
        >
          Print
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }} className="no-print">
        <CardContent sx={{ py: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="From Date"
                type="date"
                fullWidth
                size="small"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="To Date"
                type="date"
                fullWidth
                size="small"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Button variant="contained" onClick={() => refetch()}>
                Apply Filter
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Summary Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ bgcolor: 'primary.main', color: 'white' }}>
                <CardContent>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Expenses
                  </Typography>
                  <Typography variant="h4" fontWeight="bold">
                    {summary?.total_count || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ bgcolor: 'success.main', color: 'white' }}>
                <CardContent>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Total Amount
                  </Typography>
                  <Typography variant="h4" fontWeight="bold">
                    {formatCurrency(summary?.total_amount || 0)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Average per Expense
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="primary">
                    {formatCurrency(
                      summary?.total_count
                        ? (summary.total_amount || 0) / summary.total_count
                        : 0
                    )}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card>
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    Departments
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="primary">
                    {summary?.by_department?.length || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Grid container spacing={3}>
            {/* By Status */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    By Status
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Status</TableCell>
                          <TableCell align="right">Count</TableCell>
                          <TableCell align="right">Total</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {summary?.by_status?.map((item) => (
                          <TableRow key={item.status} hover>
                            <TableCell>
                              <Chip
                                label={getExpenseStatusLabel(item.status)}
                                color={getExpenseStatusColor(item.status)}
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right">{item.count}</TableCell>
                            <TableCell align="right">
                              {formatCurrency(item.total)}
                            </TableCell>
                          </TableRow>
                        ))}
                        {(!summary?.by_status || summary.by_status.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={3} align="center">
                              <Typography color="text.secondary" variant="body2">
                                No data available
                              </Typography>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* By Department */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    By Department
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Department</TableCell>
                          <TableCell align="right">Count</TableCell>
                          <TableCell align="right">Total</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {summary?.by_department?.map((item) => (
                          <TableRow key={item.department_id} hover>
                            <TableCell>
                              {item.department?.name || 'Unassigned'}
                            </TableCell>
                            <TableCell align="right">{item.count}</TableCell>
                            <TableCell align="right">
                              {formatCurrency(item.total)}
                            </TableCell>
                          </TableRow>
                        ))}
                        {(!summary?.by_department || summary.by_department.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={3} align="center">
                              <Typography color="text.secondary" variant="body2">
                                No data available
                              </Typography>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
