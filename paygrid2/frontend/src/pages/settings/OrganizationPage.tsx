import { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  TextField,
  Button,
  Grid,
  Divider,
  CircularProgress,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Tab,
  Tabs,
  Avatar,
  Alert,
} from '@mui/material';
import {
  Business as BusinessIcon,
  Save as SaveIcon,
  History as HistoryIcon,
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useNotification } from '@/hooks';
import {
  useGetOrganizationQuery,
  useUpdateOrganizationMutation,
  useGetAuditLogsQuery,
} from '@/api/organizationApi';
import { formatDistanceToNow } from 'date-fns';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

const organizationSchema = z.object({
  name: z.string().min(1, 'Organization name is required'),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  tax_id: z.string().optional(),
  rc_number: z.string().optional(),
});

type OrganizationFormData = z.infer<typeof organizationSchema>;

export default function OrganizationPage() {
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();

  const [tabValue, setTabValue] = useState(0);
  const [auditPage, setAuditPage] = useState(0);
  const [auditRowsPerPage, setAuditRowsPerPage] = useState(10);

  const { data: orgData, isLoading } = useGetOrganizationQuery();
  const [updateOrganization, { isLoading: isUpdating }] = useUpdateOrganizationMutation();

  const { data: auditData, isLoading: isLoadingAudit } = useGetAuditLogsQuery({
    page: auditPage + 1,
    per_page: auditRowsPerPage,
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<OrganizationFormData>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      tax_id: '',
      rc_number: '',
    },
  });

  useEffect(() => {
    dispatch(setPageTitle('Organization Settings'));
  }, [dispatch]);

  useEffect(() => {
    if (orgData?.data) {
      reset({
        name: orgData.data.name || '',
        phone: orgData.data.phone || '',
        address: orgData.data.address || '',
        city: orgData.data.city || '',
        state: orgData.data.state || '',
        tax_id: orgData.data.tax_id || '',
        rc_number: orgData.data.rc_number || '',
      });
    }
  }, [orgData, reset]);

  const onSubmit = async (formData: OrganizationFormData) => {
    try {
      await updateOrganization(formData).unwrap();
      success('Organization updated successfully');
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to update organization');
    }
  };

  const organization = orgData?.data;
  const auditLogs = auditData?.data?.data || [];
  const auditTotal = auditData?.data?.meta?.total || 0;

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created':
        return 'success';
      case 'updated':
        return 'info';
      case 'deleted':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatAuditableType = (type: string) => {
    return type.split('\\').pop() || type;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
          <BusinessIcon fontSize="large" />
        </Avatar>
        <Box>
          <Typography variant="h5">Organization Settings</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your organization's profile and view activity logs
          </Typography>
        </Box>
      </Box>

      <Card>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label="Profile" icon={<BusinessIcon />} iconPosition="start" />
          <Tab label="Activity Log" icon={<HistoryIcon />} iconPosition="start" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <CardContent>
            {isLoading ? (
              <Grid container spacing={3}>
                {[...Array(7)].map((_, i) => (
                  <Grid size={{ xs: 12, sm: 6 }} key={i}>
                    <Skeleton variant="rectangular" height={56} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
                  Basic Information
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="name"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Organization Name"
                          fullWidth
                          error={!!errors.name}
                          helperText={errors.name?.message}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Email"
                      value={organization?.email || ''}
                      fullWidth
                      disabled
                      helperText="Email cannot be changed"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="phone"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="Phone" fullWidth />
                      )}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
                  Address
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12 }}>
                    <Controller
                      name="address"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="Address" fullWidth />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="city"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="City" fullWidth />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="state"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="State" fullWidth />
                      )}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
                  Legal Information
                </Typography>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="tax_id"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="Tax ID (TIN)" fullWidth />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="rc_number"
                      control={control}
                      render={({ field }) => (
                        <TextField {...field} label="RC Number" fullWidth />
                      )}
                    />
                  </Grid>
                </Grid>

                {organization?.paystack_dva_account_number && (
                  <>
                    <Divider sx={{ my: 3 }} />
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
                      Virtual Account (DVA)
                    </Typography>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      This is your dedicated virtual account for receiving funds via Paystack.
                    </Alert>
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="Account Number"
                          value={organization.paystack_dva_account_number}
                          fullWidth
                          disabled
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="Bank Name"
                          value={organization.paystack_dva_bank_name || ''}
                          fullWidth
                          disabled
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          label="Account Name"
                          value={organization.paystack_dva_account_name || ''}
                          fullWidth
                          disabled
                        />
                      </Grid>
                    </Grid>
                  </>
                )}

                <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={isUpdating ? <CircularProgress size={20} /> : <SaveIcon />}
                    disabled={isUpdating || !isDirty}
                  >
                    {isUpdating ? 'Saving...' : 'Save Changes'}
                  </Button>
                </Box>
              </form>
            )}
          </CardContent>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Recent activity across your organization
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>User</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Resource</TableCell>
                    <TableCell>Changes</TableCell>
                    <TableCell>Time</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {isLoadingAudit ? (
                    [...Array(5)].map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton /></TableCell>
                        <TableCell><Skeleton width={60} /></TableCell>
                        <TableCell><Skeleton /></TableCell>
                        <TableCell><Skeleton /></TableCell>
                        <TableCell><Skeleton width={80} /></TableCell>
                      </TableRow>
                    ))
                  ) : auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography color="text.secondary" sx={{ py: 4 }}>
                          No activity logs found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditLogs.map((log) => (
                      <TableRow key={log.id} hover>
                        <TableCell>
                          {log.user ? (
                            <Box>
                              <Typography variant="body2">
                                {log.user.first_name} {log.user.last_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {log.user.email}
                              </Typography>
                            </Box>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={log.action}
                            color={getActionColor(log.action)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {formatAuditableType(log.auditable_type)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            ID: {log.auditable_id.slice(0, 8)}...
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {log.new_values ? (
                            <Typography variant="caption" component="pre" sx={{ m: 0 }}>
                              {Object.keys(log.new_values).slice(0, 3).join(', ')}
                              {Object.keys(log.new_values).length > 3 && '...'}
                            </Typography>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {!isLoadingAudit && auditLogs.length > 0 && (
              <TablePagination
                component="div"
                count={auditTotal}
                page={auditPage}
                onPageChange={(_, newPage) => setAuditPage(newPage)}
                rowsPerPage={auditRowsPerPage}
                onRowsPerPageChange={(e) => {
                  setAuditRowsPerPage(parseInt(e.target.value, 10));
                  setAuditPage(0);
                }}
              />
            )}
          </CardContent>
        </TabPanel>
      </Card>
    </Box>
  );
}
