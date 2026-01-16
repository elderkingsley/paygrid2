import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Chip,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Avatar,
} from '@mui/material';
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { useAppDispatch, useNotification } from '@/hooks';
import { setPageTitle } from '@/features/ui/uiSlice';
import {
  useGetPendingApprovalsQuery,
  useGetApprovalHistoryQuery,
  useApproveExpenseMutation,
  useRejectExpenseMutation,
} from '@/api/approvalApi';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getApprovalStatusColor,
} from '@/utils/formatters';
import type { ExpenseApproval } from '@/types';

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

export default function ApprovalQueuePage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { success, error: showError } = useNotification();

  const [tabValue, setTabValue] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog states
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ExpenseApproval | null>(null);
  const [comments, setComments] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const { data: pendingData, isLoading: pendingLoading } = useGetPendingApprovalsQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const { data: historyData, isLoading: historyLoading } = useGetApprovalHistoryQuery({
    page: page + 1,
    per_page: rowsPerPage,
  });

  const [approveExpense, { isLoading: isApproving }] = useApproveExpenseMutation();
  const [rejectExpense, { isLoading: isRejecting }] = useRejectExpenseMutation();

  useEffect(() => {
    dispatch(setPageTitle('Approvals'));
  }, [dispatch]);

  const pendingApprovals = pendingData?.data?.data || [];
  const historyApprovals = historyData?.data?.data || [];
  const pendingCount = pendingData?.data?.meta?.total || 0;
  const historyCount = historyData?.data?.meta?.total || 0;

  const handleApproveClick = (approval: ExpenseApproval) => {
    setSelectedApproval(approval);
    setComments('');
    setApproveDialogOpen(true);
  };

  const handleRejectClick = (approval: ExpenseApproval) => {
    setSelectedApproval(approval);
    setRejectReason('');
    setRejectDialogOpen(true);
  };

  const handleApprove = async () => {
    if (!selectedApproval) return;
    try {
      await approveExpense({ id: selectedApproval.id, comments }).unwrap();
      success('Expense approved successfully');
      setApproveDialogOpen(false);
      setSelectedApproval(null);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to approve expense');
    }
  };

  const handleReject = async () => {
    if (!selectedApproval || !rejectReason.trim()) return;
    try {
      await rejectExpense({ id: selectedApproval.id, reason: rejectReason }).unwrap();
      success('Expense rejected');
      setRejectDialogOpen(false);
      setSelectedApproval(null);
    } catch (err) {
      const error = err as { data?: { message?: string } };
      showError(error.data?.message || 'Failed to reject expense');
    }
  };

  const renderApprovalTable = (approvals: ExpenseApproval[], isPending: boolean, isLoading: boolean) => (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Expense</TableCell>
            <TableCell>Requester</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell>Level</TableCell>
            <TableCell>{isPending ? 'Submitted' : 'Status'}</TableCell>
            {isPending && <TableCell align="center">Actions</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={isPending ? 6 : 5} align="center" sx={{ py: 4 }}>
                <CircularProgress />
              </TableCell>
            </TableRow>
          ) : approvals.length === 0 ? (
            <TableRow>
              <TableCell colSpan={isPending ? 6 : 5} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">
                  {isPending ? 'No pending approvals' : 'No approval history'}
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            approvals.map((approval) => (
              <TableRow key={approval.id} hover>
                <TableCell>
                  <Box
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/expenses/${approval.expense_id}`)}
                  >
                    <Typography variant="body2" fontWeight="medium" color="primary">
                      {approval.expense?.expense_number}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {approval.expense?.title}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.light' }}>
                      <PersonIcon fontSize="small" />
                    </Avatar>
                    <Box>
                      <Typography variant="body2">
                        {approval.expense?.requester?.full_name || 'Unknown'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {approval.expense?.department?.name || '-'}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight="medium">
                    {formatCurrency(approval.expense?.total_amount || 0)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    Level {approval.level_order}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {approval.workflow_level?.name}
                  </Typography>
                </TableCell>
                <TableCell>
                  {isPending ? (
                    <Typography variant="body2" color="text.secondary">
                      {formatRelativeTime(approval.created_at)}
                    </Typography>
                  ) : (
                    <Box>
                      <Chip
                        label={approval.status}
                        color={getApprovalStatusColor(approval.status)}
                        size="small"
                      />
                      {approval.acted_at && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {formatDate(approval.acted_at)}
                        </Typography>
                      )}
                    </Box>
                  )}
                </TableCell>
                {isPending && (
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<ApproveIcon />}
                        onClick={() => handleApproveClick(approval)}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<RejectIcon />}
                        onClick={() => handleRejectClick(approval)}
                      >
                        Reject
                      </Button>
                    </Box>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Approvals
      </Typography>

      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}>
            <Tab label={`Pending (${pendingCount})`} />
            <Tab label="History" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0}>
          {renderApprovalTable(pendingApprovals, true, pendingLoading)}
          <TablePagination
            component="div"
            count={pendingCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {renderApprovalTable(historyApprovals, false, historyLoading)}
          <TablePagination
            component="div"
            count={historyCount}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TabPanel>
      </Card>

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onClose={() => setApproveDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Approve Expense</DialogTitle>
        <DialogContent>
          {selectedApproval?.expense && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary">
                {selectedApproval.expense.expense_number}
              </Typography>
              <Typography variant="h6">{selectedApproval.expense.title}</Typography>
              <Typography variant="h5" color="primary" sx={{ mt: 1 }}>
                {formatCurrency(selectedApproval.expense.total_amount)}
              </Typography>
            </Box>
          )}
          <TextField
            label="Comments (Optional)"
            multiline
            rows={3}
            fullWidth
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add any comments about this approval..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleApprove}
            disabled={isApproving}
          >
            {isApproving ? <CircularProgress size={20} /> : 'Approve'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Expense</DialogTitle>
        <DialogContent>
          {selectedApproval?.expense && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" color="text.secondary">
                {selectedApproval.expense.expense_number}
              </Typography>
              <Typography variant="h6">{selectedApproval.expense.title}</Typography>
              <Typography variant="h5" color="primary" sx={{ mt: 1 }}>
                {formatCurrency(selectedApproval.expense.total_amount)}
              </Typography>
            </Box>
          )}
          <TextField
            label="Rejection Reason"
            multiline
            rows={3}
            fullWidth
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Please provide a reason for rejecting this expense..."
            error={rejectDialogOpen && !rejectReason.trim()}
            helperText={rejectDialogOpen && !rejectReason.trim() ? 'Reason is required' : ''}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleReject}
            disabled={isRejecting || !rejectReason.trim()}
          >
            {isRejecting ? <CircularProgress size={20} /> : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
