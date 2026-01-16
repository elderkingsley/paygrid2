import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControl,
  FormHelperText,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Send as SubmitIcon,
  ArrowBack as BackIcon,
} from '@mui/icons-material';
import { useAppDispatch, useNotification } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import {
  useGetExpenseQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useSubmitExpenseMutation,
} from '@/api/expenseApi';
import { formatCurrency } from '@/utils/formatters';

const expenseLineSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  quantity: z.number().min(0.01, 'Quantity must be greater than 0'),
  unit_price: z.number().min(0.01, 'Unit price must be greater than 0'),
  account_id: z.string().optional(),
});

const expenseSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  department_id: z.string().optional(),
  beneficiary_type: z.enum(['employee', 'vendor']),
  beneficiary_id: z.string().optional(),
  bank_account_number: z.string().optional(),
  bank_account_name: z.string().optional(),
  bank_code: z.string().optional(),
  payment_method: z.enum(['bank_transfer', 'cash', 'cheque']).optional(),
  due_date: z.string().optional(),
  lines: z.array(expenseLineSchema).min(1, 'At least one line item is required'),
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

export default function ExpenseFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();
  const isEditing = Boolean(id);

  const { data: expenseData, isLoading: isLoadingExpense } = useGetExpenseQuery(id!, {
    skip: !id,
  });

  const [createExpense, { isLoading: isCreating }] = useCreateExpenseMutation();
  const [updateExpense, { isLoading: isUpdating }] = useUpdateExpenseMutation();
  const [submitExpense, { isLoading: isSubmitting }] = useSubmitExpenseMutation();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      title: '',
      description: '',
      beneficiary_type: 'employee',
      payment_method: 'bank_transfer',
      lines: [{ description: '', quantity: 1, unit_price: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  });

  const watchLines = watch('lines');
  const totalAmount = watchLines.reduce(
    (sum, line) => sum + (line.quantity || 0) * (line.unit_price || 0),
    0
  );

  useEffect(() => {
    dispatch(setPageTitle(isEditing ? 'Edit Expense' : 'New Expense'));
  }, [dispatch, isEditing]);

  useEffect(() => {
    if (expenseData?.data) {
      const expense = expenseData.data;
      reset({
        title: expense.title,
        description: expense.description || '',
        department_id: expense.department_id || '',
        beneficiary_type: expense.beneficiary_type,
        beneficiary_id: expense.beneficiary_id || '',
        bank_account_number: expense.bank_account_number || '',
        bank_account_name: expense.bank_account_name || '',
        bank_code: expense.bank_code || '',
        payment_method: expense.payment_method || 'bank_transfer',
        due_date: expense.due_date || '',
        lines: expense.lines.map((line) => ({
          description: line.description,
          quantity: line.quantity,
          unit_price: line.unit_price,
          account_id: line.account_id || '',
        })),
      });
    }
  }, [expenseData, reset]);

  const onSubmit = async (data: ExpenseFormData, shouldSubmit = false) => {
    try {
      const payload = {
        ...data,
        lines: data.lines.map((line) => ({
          ...line,
          amount: line.quantity * line.unit_price,
        })),
      };

      let expenseId = id;

      if (isEditing) {
        await updateExpense({ id: id!, ...payload }).unwrap();
        success('Expense updated successfully');
      } else {
        const result = await createExpense(payload).unwrap();
        expenseId = result.data?.id;
        success('Expense created successfully');
      }

      if (shouldSubmit && expenseId) {
        await submitExpense(expenseId).unwrap();
        success('Expense submitted for approval');
      }

      navigate('/expenses');
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to save expense');
    }
  };

  const handleSave = handleSubmit((data) => onSubmit(data, false));
  const handleSaveAndSubmit = handleSubmit((data) => onSubmit(data, true));

  const isLoading = isCreating || isUpdating || isSubmitting;

  if (isEditing && isLoadingExpense) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/expenses')}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5">
          {isEditing ? 'Edit Expense' : 'New Expense'}
        </Typography>
      </Box>

      <form>
        <Grid container spacing={3}>
          {/* Basic Info */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Expense Details
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={12}>
                    <TextField
                      {...register('title')}
                      label="Title"
                      fullWidth
                      required
                      error={!!errors.title}
                      helperText={errors.title?.message}
                    />
                  </Grid>
                  <Grid size={12}>
                    <TextField
                      {...register('description')}
                      label="Description"
                      fullWidth
                      multiline
                      rows={3}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth error={!!errors.beneficiary_type}>
                      <InputLabel>Beneficiary Type</InputLabel>
                      <Select
                        {...register('beneficiary_type')}
                        label="Beneficiary Type"
                        defaultValue="employee"
                      >
                        <MenuItem value="employee">Employee</MenuItem>
                        <MenuItem value="vendor">Vendor</MenuItem>
                      </Select>
                      {errors.beneficiary_type && (
                        <FormHelperText>{errors.beneficiary_type.message}</FormHelperText>
                      )}
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Payment Method</InputLabel>
                      <Select
                        {...register('payment_method')}
                        label="Payment Method"
                        defaultValue="bank_transfer"
                      >
                        <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                        <MenuItem value="cash">Cash</MenuItem>
                        <MenuItem value="cheque">Cheque</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      {...register('due_date')}
                      label="Due Date"
                      type="date"
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                {/* Line Items */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">Line Items</Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => append({ description: '', quantity: 1, unit_price: 0 })}
                  >
                    Add Line
                  </Button>
                </Box>

                {fields.map((field, index) => (
                  <Box key={field.id} sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid size={{ xs: 12, sm: 5 }}>
                        <TextField
                          {...register(`lines.${index}.description`)}
                          label="Description"
                          fullWidth
                          size="small"
                          error={!!errors.lines?.[index]?.description}
                          helperText={errors.lines?.[index]?.description?.message}
                        />
                      </Grid>
                      <Grid size={{ xs: 6, sm: 2 }}>
                        <TextField
                          {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
                          label="Qty"
                          type="number"
                          fullWidth
                          size="small"
                          inputProps={{ min: 0.01, step: 0.01 }}
                          error={!!errors.lines?.[index]?.quantity}
                        />
                      </Grid>
                      <Grid size={{ xs: 6, sm: 2 }}>
                        <TextField
                          {...register(`lines.${index}.unit_price`, { valueAsNumber: true })}
                          label="Unit Price"
                          type="number"
                          fullWidth
                          size="small"
                          inputProps={{ min: 0, step: 0.01 }}
                          error={!!errors.lines?.[index]?.unit_price}
                        />
                      </Grid>
                      <Grid size={{ xs: 10, sm: 2 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(
                            (watchLines[index]?.quantity || 0) * (watchLines[index]?.unit_price || 0)
                          )}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 2, sm: 1 }}>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Grid>
                    </Grid>
                  </Box>
                ))}

                {errors.lines?.message && (
                  <Typography color="error" variant="caption">
                    {errors.lines.message}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Summary Sidebar */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Summary
                </Typography>

                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography color="text.secondary">Subtotal</Typography>
                    <Typography>{formatCurrency(totalAmount)}</Typography>
                  </Box>
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography fontWeight="bold">Total</Typography>
                    <Typography fontWeight="bold" color="primary">
                      {formatCurrency(totalAmount)}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<SaveIcon />}
                    onClick={handleSave}
                    disabled={isLoading}
                  >
                    {isLoading ? <CircularProgress size={20} /> : 'Save as Draft'}
                  </Button>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<SubmitIcon />}
                    onClick={handleSaveAndSubmit}
                    disabled={isLoading}
                  >
                    {isLoading ? <CircularProgress size={20} /> : 'Save & Submit'}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
}
