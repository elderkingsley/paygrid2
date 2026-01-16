import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

// Currency formatting
export const formatCurrency = (
  amount: number,
  currency = 'NGN',
  locale = 'en-NG'
): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatNumber = (
  value: number,
  decimals = 2,
  locale = 'en-NG'
): string => {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
};

// Date formatting
export const formatDate = (
  date: string | Date,
  format = 'MMM D, YYYY'
): string => {
  return dayjs(date).format(format);
};

export const formatDateTime = (
  date: string | Date,
  format = 'MMM D, YYYY h:mm A'
): string => {
  return dayjs(date).format(format);
};

export const formatRelativeTime = (date: string | Date): string => {
  return dayjs(date).fromNow();
};

export const formatDateForInput = (date: string | Date): string => {
  return dayjs(date).format('YYYY-MM-DD');
};

// Status formatting
export const getExpenseStatusColor = (
  status: string
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
  const statusColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
    draft: 'default',
    pending_approval: 'warning',
    approved: 'info',
    rejected: 'error',
    pending_disbursement: 'primary',
    processing: 'secondary',
    paid: 'success',
    failed: 'error',
    cancelled: 'default',
  };
  return statusColors[status] || 'default';
};

export const getExpenseStatusLabel = (status: string): string => {
  const statusLabels: Record<string, string> = {
    draft: 'Draft',
    pending_approval: 'Pending Approval',
    approved: 'Approved',
    rejected: 'Rejected',
    pending_disbursement: 'Pending Disbursement',
    processing: 'Processing',
    paid: 'Paid',
    failed: 'Failed',
    cancelled: 'Cancelled',
  };
  return statusLabels[status] || status;
};

export const getApprovalStatusColor = (
  status: string
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
  const statusColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'error',
    skipped: 'default',
  };
  return statusColors[status] || 'default';
};

export const getDisbursementStatusColor = (
  status: string
): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
  const statusColors: Record<string, 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'> = {
    pending: 'warning',
    processing: 'info',
    success: 'success',
    failed: 'error',
    reversed: 'secondary',
  };
  return statusColors[status] || 'default';
};

// File size formatting
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Account code formatting
export const formatAccountCode = (code: string): string => {
  return code.replace(/(\d{4})(?=\d)/g, '$1-');
};

// Phone number formatting
export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11 && cleaned.startsWith('0')) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
  }
  if (cleaned.length === 13 && cleaned.startsWith('234')) {
    return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  }
  return phone;
};

// Truncate text
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};
