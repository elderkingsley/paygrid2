import { useState, useEffect } from 'react';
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
  TablePagination,
  Button,
  IconButton,
  Typography,
  Chip,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Menu,
  MenuItem,
  Skeleton,
  Grid,
  FormControl,
  InputLabel,
  Select,
  FormControlLabel,
  Switch,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  MoreVert as MoreIcon,
  Edit as EditIcon,
  AccountBalance as AccountIcon,
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useNotification } from '@/hooks';
import {
  useGetAccountsQuery,
  useCreateAccountMutation,
  useUpdateAccountMutation,
} from '@/api/accountingApi';
import type { ChartOfAccount, AccountType } from '@/types';

const accountSchema = z.object({
  account_code: z.string().min(1, 'Account code is required'),
  account_name: z.string().min(1, 'Account name is required'),
  account_type: z.enum(['asset', 'liability', 'equity', 'revenue', 'expense']),
  account_subtype: z.string().optional(),
  description: z.string().optional(),
  parent_account_id: z.string().optional(),
  is_active: z.boolean().optional(),
});

type AccountFormData = z.infer<typeof accountSchema>;

const ACCOUNT_TYPES: { value: AccountType; label: string; color: 'success' | 'error' | 'info' | 'warning' | 'secondary' }[] = [
  { value: 'asset', label: 'Asset', color: 'success' },
  { value: 'liability', label: 'Liability', color: 'error' },
  { value: 'equity', label: 'Equity', color: 'info' },
  { value: 'revenue', label: 'Revenue', color: 'warning' },
  { value: 'expense', label: 'Expense', color: 'secondary' },
];

const ACCOUNT_SUBTYPES: Record<AccountType, string[]> = {
  asset: ['Current Asset', 'Fixed Asset', 'Other Asset'],
  liability: ['Current Liability', 'Long-term Liability'],
  equity: ['Owner\'s Equity', 'Retained Earnings'],
  revenue: ['Operating Revenue', 'Other Revenue'],
  expense: ['Operating Expense', 'Cost of Goods Sold', 'Other Expense'],
};

export default function ChartOfAccountsPage() {
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ChartOfAccount | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuAccount, setMenuAccount] = useState<ChartOfAccount | null>(null);

  const { data, isLoading } = useGetAccountsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const [createAccount, { isLoading: isCreating }] = useCreateAccountMutation();
  const [updateAccount, { isLoading: isUpdating }] = useUpdateAccountMutation();

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<AccountFormData>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      account_code: '',
      account_name: '',
      account_type: 'expense',
      account_subtype: '',
      description: '',
      parent_account_id: '',
      is_active: true,
    },
  });

  const watchAccountType = watch('account_type');

  useEffect(() => {
    dispatch(setPageTitle('Chart of Accounts'));
  }, [dispatch]);

  useEffect(() => {
    if (editingAccount) {
      reset({
        account_code: editingAccount.account_code,
        account_name: editingAccount.account_name,
        account_type: editingAccount.account_type,
        account_subtype: editingAccount.account_subtype || '',
        description: editingAccount.description || '',
        parent_account_id: editingAccount.parent_account_id || '',
        is_active: editingAccount.is_active,
      });
    } else {
      reset({
        account_code: '',
        account_name: '',
        account_type: 'expense',
        account_subtype: '',
        description: '',
        parent_account_id: '',
        is_active: true,
      });
    }
  }, [editingAccount, reset]);

  const handleOpenDialog = (account?: ChartOfAccount) => {
    setEditingAccount(account || null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingAccount(null);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, account: ChartOfAccount) => {
    setAnchorEl(event.currentTarget);
    setMenuAccount(account);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuAccount(null);
  };

  const onSubmit = async (formData: AccountFormData) => {
    try {
      const cleanData = {
        ...formData,
        account_subtype: formData.account_subtype || undefined,
        description: formData.description || undefined,
        parent_account_id: formData.parent_account_id || undefined,
      };

      if (editingAccount) {
        await updateAccount({ id: editingAccount.id, data: cleanData }).unwrap();
        success('Account updated successfully');
      } else {
        await createAccount(cleanData).unwrap();
        success('Account created successfully');
      }
      handleCloseDialog();
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Operation failed');
    }
  };

  const allAccounts = data?.data?.data || [];
  const total = data?.data?.meta?.total || 0;

  // Filter accounts client-side for search and type filter
  const filteredAccounts = allAccounts.filter((account) => {
    const matchesSearch =
      !search ||
      account.account_code.toLowerCase().includes(search.toLowerCase()) ||
      account.account_name.toLowerCase().includes(search.toLowerCase());
    const matchesType = !filterType || account.account_type === filterType;
    return matchesSearch && matchesType;
  });

  const getTypeColor = (type: AccountType) => {
    return ACCOUNT_TYPES.find((t) => t.value === type)?.color || 'default';
  };

  const getNormalBalanceLabel = (balance: string) => {
    return balance === 'debit' ? 'DR' : 'CR';
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5">Chart of Accounts</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your organization's general ledger accounts
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
          Add Account
        </Button>
      </Box>

      <Card>
        <CardContent>
          <Box sx={{ mb: 2, display: 'flex', gap: 2 }}>
            <TextField
              placeholder="Search accounts..."
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              sx={{ width: 300 }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={filterType}
                label="Type"
                onChange={(e) => setFilterType(e.target.value)}
              >
                <MenuItem value="">All Types</MenuItem>
                {ACCOUNT_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Account Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Subtype</TableCell>
                  <TableCell>Normal Balance</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading ? (
                  [...Array(10)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton width={60} /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton width={80} /></TableCell>
                      <TableCell><Skeleton width={100} /></TableCell>
                      <TableCell><Skeleton width={40} /></TableCell>
                      <TableCell><Skeleton width={60} /></TableCell>
                      <TableCell><Skeleton width={40} /></TableCell>
                    </TableRow>
                  ))
                ) : filteredAccounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="text.secondary" sx={{ py: 4 }}>
                        No accounts found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAccounts.map((account) => (
                    <TableRow key={account.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500} fontFamily="monospace">
                          {account.account_code}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccountIcon fontSize="small" color="action" />
                          <Box>
                            <Typography variant="body2">{account.account_name}</Typography>
                            {account.description && (
                              <Typography variant="caption" color="text.secondary">
                                {account.description}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={account.account_type}
                          color={getTypeColor(account.account_type)}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {account.account_subtype || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getNormalBalanceLabel(account.normal_balance)}
                          size="small"
                          variant="filled"
                          sx={{
                            bgcolor: account.normal_balance === 'debit' ? 'success.light' : 'error.light',
                            color: account.normal_balance === 'debit' ? 'success.dark' : 'error.dark',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={account.is_active ? 'Active' : 'Inactive'}
                          color={account.is_active ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        {!account.is_system_account && (
                          <IconButton size="small" onClick={(e) => handleMenuOpen(e, account)}>
                            <MoreIcon />
                          </IconButton>
                        )}
                        {account.is_system_account && (
                          <Chip label="System" size="small" variant="outlined" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {!isLoading && allAccounts.length > 0 && (
            <TablePagination
              component="div"
              count={total}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50, 100]}
            />
          )}
        </CardContent>
      </Card>

      {/* Actions Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            handleOpenDialog(menuAccount!);
          }}
        >
          <EditIcon fontSize="small" sx={{ mr: 1 }} /> Edit
        </MenuItem>
      </Menu>

      {/* Create/Edit Account Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>{editingAccount ? 'Edit Account' : 'Add Account'}</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name="account_code"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Account Code"
                        fullWidth
                        error={!!errors.account_code}
                        helperText={errors.account_code?.message}
                        placeholder="e.g., 1000"
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <Controller
                    name="account_name"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Account Name"
                        fullWidth
                        error={!!errors.account_name}
                        helperText={errors.account_name?.message}
                        placeholder="e.g., Cash on Hand"
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="account_type"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth error={!!errors.account_type}>
                        <InputLabel>Account Type</InputLabel>
                        <Select {...field} label="Account Type">
                          {ACCOUNT_TYPES.map((type) => (
                            <MenuItem key={type.value} value={type.value}>
                              {type.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="account_subtype"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Subtype</InputLabel>
                        <Select {...field} label="Subtype">
                          <MenuItem value="">
                            <em>None</em>
                          </MenuItem>
                          {ACCOUNT_SUBTYPES[watchAccountType]?.map((subtype) => (
                            <MenuItem key={subtype} value={subtype}>
                              {subtype}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="parent_account_id"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Parent Account</InputLabel>
                        <Select {...field} label="Parent Account">
                          <MenuItem value="">
                            <em>None (Top Level)</em>
                          </MenuItem>
                          {allAccounts
                            .filter((a) => a.account_type === watchAccountType && a.id !== editingAccount?.id)
                            .map((account) => (
                              <MenuItem key={account.id} value={account.id}>
                                {account.account_code} - {account.account_name}
                              </MenuItem>
                            ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Description (optional)"
                        fullWidth
                        multiline
                        rows={2}
                      />
                    )}
                  />
                </Grid>
                {editingAccount && (
                  <Grid size={{ xs: 12 }}>
                    <Controller
                      name="is_active"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Switch checked={field.value} onChange={field.onChange} />
                          }
                          label="Account is active"
                        />
                      )}
                    />
                  </Grid>
                )}
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={isCreating || isUpdating}>
              {isCreating || isUpdating ? (
                <CircularProgress size={20} />
              ) : editingAccount ? (
                'Update'
              ) : (
                'Create'
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
