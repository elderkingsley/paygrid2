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
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Alert,
  Collapse,
} from '@mui/material';
import {
  Add as AddIcon,
  MoreVert as MoreIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  DragIndicator as DragIcon,
} from '@mui/icons-material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAppDispatch } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import { useNotification } from '@/hooks';
import {
  useGetWorkflowsQuery,
  useGetWorkflowQuery,
  useCreateWorkflowMutation,
  useUpdateWorkflowMutation,
  useDeleteWorkflowMutation,
  useAddWorkflowLevelMutation,
  useUpdateWorkflowLevelMutation,
  useDeleteWorkflowLevelMutation,
} from '@/api/workflowApi';
import { useGetUsersQuery } from '@/api/userApi';
import { useGetDepartmentsQuery } from '@/api/departmentApi';
import type { ApprovalWorkflow, ApprovalWorkflowLevel } from '@/types';

const workflowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  is_default: z.boolean().optional(),
});

const levelSchema = z.object({
  name: z.string().min(1, 'Level name is required'),
  approver_type: z.enum(['user', 'role', 'department_head', 'dynamic']),
  approver_id: z.string().optional(),
  approver_role: z.string().optional(),
  min_amount: z.coerce.number().optional(),
  max_amount: z.coerce.number().optional(),
  department_id: z.string().optional(),
  is_required: z.boolean().optional(),
});

type WorkflowFormData = z.infer<typeof workflowSchema>;
type LevelFormData = z.infer<typeof levelSchema>;

const AVAILABLE_ROLES = ['admin', 'approver', 'disburser', 'requester', 'viewer'];

export default function WorkflowsPage() {
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<ApprovalWorkflow | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [workflowToDelete, setWorkflowToDelete] = useState<ApprovalWorkflow | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [menuWorkflow, setMenuWorkflow] = useState<ApprovalWorkflow | null>(null);
  const [expandedWorkflow, setExpandedWorkflow] = useState<string | null>(null);
  const [levelDialogOpen, setLevelDialogOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<ApprovalWorkflowLevel | null>(null);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);
  const [deleteLevelDialogOpen, setDeleteLevelDialogOpen] = useState(false);
  const [levelToDelete, setLevelToDelete] = useState<ApprovalWorkflowLevel | null>(null);

  const { data, isLoading } = useGetWorkflowsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const { data: workflowDetail } = useGetWorkflowQuery(expandedWorkflow!, {
    skip: !expandedWorkflow,
  });

  const { data: usersData } = useGetUsersQuery({ per_page: 100 });
  const { data: departmentsData } = useGetDepartmentsQuery({ per_page: 100 });

  const [createWorkflow, { isLoading: isCreating }] = useCreateWorkflowMutation();
  const [updateWorkflow, { isLoading: isUpdating }] = useUpdateWorkflowMutation();
  const [deleteWorkflow, { isLoading: isDeleting }] = useDeleteWorkflowMutation();
  const [addLevel, { isLoading: isAddingLevel }] = useAddWorkflowLevelMutation();
  const [updateLevel, { isLoading: isUpdatingLevel }] = useUpdateWorkflowLevelMutation();
  const [deleteLevel, { isLoading: isDeletingLevel }] = useDeleteWorkflowLevelMutation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WorkflowFormData>({
    resolver: zodResolver(workflowSchema),
    defaultValues: {
      name: '',
      description: '',
      is_default: false,
    },
  });

  const {
    control: levelControl,
    handleSubmit: handleLevelSubmit,
    reset: resetLevel,
    watch: watchLevel,
    formState: { errors: levelErrors },
  } = useForm<LevelFormData>({
    resolver: zodResolver(levelSchema),
    defaultValues: {
      name: '',
      approver_type: 'user',
      approver_id: '',
      approver_role: '',
      min_amount: undefined,
      max_amount: undefined,
      department_id: '',
      is_required: true,
    },
  });

  const approverType = watchLevel('approver_type');

  useEffect(() => {
    dispatch(setPageTitle('Approval Workflows'));
  }, [dispatch]);

  useEffect(() => {
    if (editingWorkflow) {
      reset({
        name: editingWorkflow.name,
        description: editingWorkflow.description || '',
        is_default: editingWorkflow.is_default,
      });
    } else {
      reset({
        name: '',
        description: '',
        is_default: false,
      });
    }
  }, [editingWorkflow, reset]);

  useEffect(() => {
    if (editingLevel) {
      resetLevel({
        name: editingLevel.name,
        approver_type: editingLevel.approver_type,
        approver_id: editingLevel.approver_id || '',
        approver_role: editingLevel.approver_role || '',
        min_amount: editingLevel.min_amount || undefined,
        max_amount: editingLevel.max_amount || undefined,
        department_id: editingLevel.department_id || '',
        is_required: editingLevel.is_required,
      });
    } else {
      resetLevel({
        name: '',
        approver_type: 'user',
        approver_id: '',
        approver_role: '',
        min_amount: undefined,
        max_amount: undefined,
        department_id: '',
        is_required: true,
      });
    }
  }, [editingLevel, resetLevel]);

  const handleOpenDialog = (workflow?: ApprovalWorkflow) => {
    setEditingWorkflow(workflow || null);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingWorkflow(null);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, workflow: ApprovalWorkflow) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setMenuWorkflow(workflow);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuWorkflow(null);
  };

  const handleExpandWorkflow = (workflowId: string) => {
    setExpandedWorkflow(expandedWorkflow === workflowId ? null : workflowId);
  };

  const handleOpenLevelDialog = (workflowId: string, level?: ApprovalWorkflowLevel) => {
    setSelectedWorkflowId(workflowId);
    setEditingLevel(level || null);
    setLevelDialogOpen(true);
  };

  const handleCloseLevelDialog = () => {
    setLevelDialogOpen(false);
    setEditingLevel(null);
    setSelectedWorkflowId(null);
  };

  const onSubmit = async (formData: WorkflowFormData) => {
    try {
      if (editingWorkflow) {
        await updateWorkflow({ id: editingWorkflow.id, data: formData }).unwrap();
        success('Workflow updated successfully');
      } else {
        await createWorkflow(formData).unwrap();
        success('Workflow created successfully');
      }
      handleCloseDialog();
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Operation failed');
    }
  };

  const onLevelSubmit = async (formData: LevelFormData) => {
    if (!selectedWorkflowId) return;
    try {
      const cleanData = {
        ...formData,
        approver_id: formData.approver_id || undefined,
        approver_role: formData.approver_role || undefined,
        department_id: formData.department_id || undefined,
        min_amount: formData.min_amount || undefined,
        max_amount: formData.max_amount || undefined,
      };

      if (editingLevel) {
        await updateLevel({
          workflowId: selectedWorkflowId,
          levelId: editingLevel.id,
          data: cleanData,
        }).unwrap();
        success('Level updated successfully');
      } else {
        await addLevel({ workflowId: selectedWorkflowId, data: cleanData }).unwrap();
        success('Level added successfully');
      }
      handleCloseLevelDialog();
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!workflowToDelete) return;
    try {
      await deleteWorkflow(workflowToDelete.id).unwrap();
      success('Workflow deleted successfully');
      setDeleteDialogOpen(false);
      setWorkflowToDelete(null);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to delete workflow');
    }
  };

  const handleDeleteLevel = async () => {
    if (!levelToDelete || !expandedWorkflow) return;
    try {
      await deleteLevel({ workflowId: expandedWorkflow, levelId: levelToDelete.id }).unwrap();
      success('Level deleted successfully');
      setDeleteLevelDialogOpen(false);
      setLevelToDelete(null);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to delete level');
    }
  };

  const handleToggleActive = async (workflow: ApprovalWorkflow) => {
    try {
      await updateWorkflow({
        id: workflow.id,
        data: { is_active: !workflow.is_active },
      }).unwrap();
      success(`Workflow ${workflow.is_active ? 'deactivated' : 'activated'} successfully`);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to update workflow');
    }
  };

  const workflows = data?.data?.data || [];
  const total = data?.data?.meta?.total || 0;
  const users = usersData?.data?.data || [];
  const departments = departmentsData?.data?.data || [];

  const getApproverTypeLabel = (type: string) => {
    switch (type) {
      case 'user':
        return 'Specific User';
      case 'role':
        return 'Role-based';
      case 'department_head':
        return 'Department Head';
      case 'dynamic':
        return 'Dynamic';
      default:
        return type;
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5">Approval Workflows</Typography>
          <Typography variant="body2" color="text.secondary">
            Configure multi-level approval workflows for expenses
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDialog()}>
          Create Workflow
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell width={40}></TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Levels</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Default</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton width={24} /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton /></TableCell>
                      <TableCell><Skeleton width={40} /></TableCell>
                      <TableCell><Skeleton width={60} /></TableCell>
                      <TableCell><Skeleton width={40} /></TableCell>
                      <TableCell><Skeleton width={40} /></TableCell>
                    </TableRow>
                  ))
                ) : workflows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="text.secondary" sx={{ py: 4 }}>
                        No workflows found. Create your first approval workflow.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  workflows.map((workflow) => (
                    <>
                      <TableRow
                        key={workflow.id}
                        hover
                        onClick={() => handleExpandWorkflow(workflow.id)}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell>
                          <IconButton size="small">
                            {expandedWorkflow === workflow.id ? (
                              <ExpandLessIcon />
                            ) : (
                              <ExpandMoreIcon />
                            )}
                          </IconButton>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={500}>{workflow.name}</Typography>
                        </TableCell>
                        <TableCell>{workflow.description || '-'}</TableCell>
                        <TableCell>
                          <Chip label={workflow.levels?.length || 0} size="small" />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={workflow.is_active ? 'Active' : 'Inactive'}
                            color={workflow.is_active ? 'success' : 'default'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {workflow.is_default && (
                            <Chip label="Default" color="primary" size="small" variant="outlined" />
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={(e) => handleMenuOpen(e, workflow)}
                          >
                            <MoreIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell colSpan={7} sx={{ py: 0 }}>
                          <Collapse in={expandedWorkflow === workflow.id}>
                            <Box sx={{ py: 2, px: 2 }}>
                              <Box
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  mb: 2,
                                }}
                              >
                                <Typography variant="subtitle2">Approval Levels</Typography>
                                <Button
                                  size="small"
                                  startIcon={<AddIcon />}
                                  onClick={() => handleOpenLevelDialog(workflow.id)}
                                >
                                  Add Level
                                </Button>
                              </Box>
                              {workflowDetail?.data?.levels && workflowDetail.data.levels.length > 0 ? (
                                <Paper variant="outlined">
                                  <List disablePadding>
                                    {workflowDetail.data.levels
                                      .slice()
                                      .sort((a, b) => a.level_order - b.level_order)
                                      .map((level, index) => (
                                        <Box key={level.id}>
                                          {index > 0 && <Divider />}
                                          <ListItem>
                                            <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                                              <DragIcon color="disabled" />
                                              <Chip
                                                label={level.level_order}
                                                size="small"
                                                sx={{ ml: 1, minWidth: 32 }}
                                              />
                                            </Box>
                                            <ListItemText
                                              primary={level.name}
                                              secondary={
                                                <Box component="span">
                                                  {getApproverTypeLabel(level.approver_type)}
                                                  {level.approver_role && ` - ${level.approver_role}`}
                                                  {level.min_amount !== null &&
                                                    level.min_amount !== undefined &&
                                                    ` | Min: ₦${level.min_amount.toLocaleString()}`}
                                                  {level.max_amount !== null &&
                                                    level.max_amount !== undefined &&
                                                    ` | Max: ₦${level.max_amount.toLocaleString()}`}
                                                </Box>
                                              }
                                            />
                                            <ListItemSecondaryAction>
                                              <IconButton
                                                size="small"
                                                onClick={() => handleOpenLevelDialog(workflow.id, level)}
                                              >
                                                <EditIcon fontSize="small" />
                                              </IconButton>
                                              <IconButton
                                                size="small"
                                                onClick={() => {
                                                  setLevelToDelete(level);
                                                  setDeleteLevelDialogOpen(true);
                                                }}
                                                color="error"
                                              >
                                                <DeleteIcon fontSize="small" />
                                              </IconButton>
                                            </ListItemSecondaryAction>
                                          </ListItem>
                                        </Box>
                                      ))}
                                  </List>
                                </Paper>
                              ) : (
                                <Alert severity="info">
                                  No approval levels configured. Add levels to enable this workflow.
                                </Alert>
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {!isLoading && workflows.length > 0 && (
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
            />
          )}
        </CardContent>
      </Card>

      {/* Actions Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            handleOpenDialog(menuWorkflow!);
          }}
        >
          <EditIcon fontSize="small" sx={{ mr: 1 }} /> Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            handleToggleActive(menuWorkflow!);
          }}
        >
          {menuWorkflow?.is_active ? 'Deactivate' : 'Activate'}
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            setWorkflowToDelete(menuWorkflow);
            setDeleteDialogOpen(true);
          }}
          sx={{ color: 'error.main' }}
        >
          <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>

      {/* Create/Edit Workflow Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle>{editingWorkflow ? 'Edit Workflow' : 'Create Workflow'}</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Workflow Name"
                    fullWidth
                    error={!!errors.name}
                    helperText={errors.name?.message}
                  />
                )}
              />
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Description (optional)"
                    fullWidth
                    multiline
                    rows={3}
                  />
                )}
              />
              <Controller
                name="is_default"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={field.value} onChange={field.onChange} />}
                    label="Set as default workflow"
                  />
                )}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={isCreating || isUpdating}>
              {isCreating || isUpdating ? (
                <CircularProgress size={20} />
              ) : editingWorkflow ? (
                'Update'
              ) : (
                'Create'
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Add/Edit Level Dialog */}
      <Dialog open={levelDialogOpen} onClose={handleCloseLevelDialog} maxWidth="sm" fullWidth>
        <form onSubmit={handleLevelSubmit(onLevelSubmit)}>
          <DialogTitle>{editingLevel ? 'Edit Approval Level' : 'Add Approval Level'}</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="name"
                    control={levelControl}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Level Name"
                        fullWidth
                        error={!!levelErrors.name}
                        helperText={levelErrors.name?.message}
                        placeholder="e.g., Manager Approval, Finance Review"
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="approver_type"
                    control={levelControl}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Approver Type</InputLabel>
                        <Select {...field} label="Approver Type">
                          <MenuItem value="user">Specific User</MenuItem>
                          <MenuItem value="role">Role-based</MenuItem>
                          <MenuItem value="department_head">Department Head</MenuItem>
                          <MenuItem value="dynamic">Dynamic</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
                {approverType === 'user' && (
                  <Grid size={{ xs: 12 }}>
                    <Controller
                      name="approver_id"
                      control={levelControl}
                      render={({ field }) => (
                        <FormControl fullWidth>
                          <InputLabel>Select User</InputLabel>
                          <Select {...field} label="Select User">
                            <MenuItem value="">
                              <em>None</em>
                            </MenuItem>
                            {users.map((user) => (
                              <MenuItem key={user.id} value={user.id}>
                                {user.full_name} ({user.email})
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                )}
                {approverType === 'role' && (
                  <Grid size={{ xs: 12 }}>
                    <Controller
                      name="approver_role"
                      control={levelControl}
                      render={({ field }) => (
                        <FormControl fullWidth>
                          <InputLabel>Select Role</InputLabel>
                          <Select {...field} label="Select Role">
                            <MenuItem value="">
                              <em>None</em>
                            </MenuItem>
                            {AVAILABLE_ROLES.map((role) => (
                              <MenuItem key={role} value={role}>
                                {role}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                )}
                {approverType === 'department_head' && (
                  <Grid size={{ xs: 12 }}>
                    <Controller
                      name="department_id"
                      control={levelControl}
                      render={({ field }) => (
                        <FormControl fullWidth>
                          <InputLabel>Department</InputLabel>
                          <Select {...field} label="Department">
                            <MenuItem value="">
                              <em>Requester's Department</em>
                            </MenuItem>
                            {departments.map((dept) => (
                              <MenuItem key={dept.id} value={dept.id}>
                                {dept.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    />
                  </Grid>
                )}
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="min_amount"
                    control={levelControl}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Min Amount (₦)"
                        type="number"
                        fullWidth
                        placeholder="Optional"
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller
                    name="max_amount"
                    control={levelControl}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Max Amount (₦)"
                        type="number"
                        fullWidth
                        placeholder="Optional"
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller
                    name="is_required"
                    control={levelControl}
                    render={({ field }) => (
                      <FormControlLabel
                        control={<Switch checked={field.value} onChange={field.onChange} />}
                        label="This approval level is required"
                      />
                    )}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseLevelDialog}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isAddingLevel || isUpdatingLevel}
            >
              {isAddingLevel || isUpdatingLevel ? (
                <CircularProgress size={20} />
              ) : editingLevel ? (
                'Update'
              ) : (
                'Add Level'
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Workflow Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Workflow</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{workflowToDelete?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={isDeleting}>
            {isDeleting ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Level Confirmation Dialog */}
      <Dialog open={deleteLevelDialogOpen} onClose={() => setDeleteLevelDialogOpen(false)}>
        <DialogTitle>Delete Approval Level</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete the level "{levelToDelete?.name}"? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteLevelDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDeleteLevel}
            color="error"
            variant="contained"
            disabled={isDeletingLevel}
          >
            {isDeletingLevel ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
