import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  MoreVert as MoreVertIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Send as SubmitIcon,
} from '@mui/icons-material';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useGetExpensesQuery, useDeleteExpenseMutation, useSubmitExpenseMutation } from '@/api/expenseApi';
import { formatCurrency, formatDate, getExpenseStatusColor, getExpenseStatusLabel } from '@/utils/formatters';
import type { Expense } from '@/types';

export default function ExpenseListPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  const { data, isLoading, refetch } = useGetExpensesQuery({
    page: page + 1,
    per_page: rowsPerPage,
    search: search || undefined,
  });

  const [deleteExpense] = useDeleteExpenseMutation();
  const [submitExpense] = useSubmitExpenseMutation();

  useEffect(() => {
    dispatch(setPageTitle('Expenses'));
  }, [dispatch]);

  const expenses = data?.data?.data || [];
  const totalCount = data?.data?.meta?.total || 0;

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, expense: Expense) => {
    setAnchorEl(event.currentTarget);
    setSelectedExpense(expense);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedExpense(null);
  };

  const handleView = () => {
    if (selectedExpense) {
      navigate(`/expenses/${selectedExpense.id}`);
    }
    handleMenuClose();
  };

  const handleEdit = () => {
    if (selectedExpense) {
      navigate(`/expenses/${selectedExpense.id}/edit`);
    }
    handleMenuClose();
  };

  const handleDelete = async () => {
    if (selectedExpense) {
      try {
        await deleteExpense(selectedExpense.id).unwrap();
        refetch();
      } catch (error) {
        console.error('Failed to delete expense:', error);
      }
    }
    handleMenuClose();
  };

  const handleSubmit = async () => {
    if (selectedExpense) {
      try {
        await submitExpense(selectedExpense.id).unwrap();
        refetch();
      } catch (error) {
        console.error('Failed to submit expense:', error);
      }
    }
    handleMenuClose();
  };

  const canEdit = (expense: Expense) => expense.status === 'draft';
  const canDelete = (expense: Expense) => expense.status === 'draft';
  const canSubmit = (expense: Expense) => expense.status === 'draft';

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">Expenses</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/expenses/new')}
        >
          New Expense
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2 }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              placeholder="Search expenses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              sx={{ minWidth: 300 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            <Button variant="outlined" startIcon={<FilterIcon />}>
              Filters
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Expense #</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Department</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No expenses found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                expenses.map((expense) => (
                  <TableRow
                    key={expense.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/expenses/${expense.id}`)}
                  >
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {expense.expense_number}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{expense.title}</Typography>
                      {expense.description && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {expense.description.length > 50
                            ? expense.description.slice(0, 50) + '...'
                            : expense.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {expense.department?.name || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight="medium">
                        {formatCurrency(expense.total_amount)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={getExpenseStatusLabel(expense.status)}
                        color={getExpenseStatusColor(expense.status)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatDate(expense.created_at)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <IconButton
                        size="small"
                        onClick={(e) => handleMenuOpen(e, expense)}
                      >
                        <MoreVertIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleView}>
          <ViewIcon fontSize="small" sx={{ mr: 1 }} />
          View
        </MenuItem>
        {selectedExpense && canEdit(selectedExpense) && (
          <MenuItem onClick={handleEdit}>
            <EditIcon fontSize="small" sx={{ mr: 1 }} />
            Edit
          </MenuItem>
        )}
        {selectedExpense && canSubmit(selectedExpense) && (
          <MenuItem onClick={handleSubmit}>
            <SubmitIcon fontSize="small" sx={{ mr: 1 }} />
            Submit for Approval
          </MenuItem>
        )}
        {selectedExpense && canDelete(selectedExpense) && (
          <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
            <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
            Delete
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
}
