// Base types
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

// Organization
export interface Organization {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  tax_id?: string;
  rc_number?: string;
  logo_path?: string;
  paystack_customer_code?: string;
  paystack_dva_account_number?: string;
  paystack_dva_bank_name?: string;
  paystack_dva_account_name?: string;
  status: 'active' | 'suspended' | 'inactive';
  settings?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// User
export interface User {
  id: string;
  organization_id: string;
  organization?: Organization;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone?: string;
  avatar_path?: string;
  is_owner: boolean;
  status: 'active' | 'inactive' | 'suspended';
  department_id?: string;
  department?: Department;
  roles: Role[];
  permissions: string[];
  email_verified_at?: string;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: number;
  name: string;
  guard_name: string;
}

// Department
export interface Department {
  id: string;
  organization_id: string;
  name: string;
  code?: string;
  description?: string;
  manager_id?: string;
  manager?: User;
  parent_department_id?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

// Vendor
export interface Vendor {
  id: string;
  organization_id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_id?: string;
  contact_person?: string;
  bank_account_number?: string;
  bank_account_name?: string;
  bank_code?: string;
  bank_name?: string;
  payment_terms?: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

// Expense
export type ExpenseStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'pending_disbursement'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'cancelled';

export interface Expense {
  id: string;
  organization_id: string;
  expense_number: string;
  title: string;
  description?: string;
  requester_id: string;
  requester?: User;
  department_id?: string;
  department?: Department;
  total_amount: number;
  currency: string;
  status: ExpenseStatus;
  beneficiary_type: 'employee' | 'vendor';
  beneficiary_id?: string;
  beneficiary?: User | Vendor;
  bank_account_number?: string;
  bank_account_name?: string;
  bank_code?: string;
  payment_method?: 'bank_transfer' | 'cash' | 'cheque';
  due_date?: string;
  submitted_at?: string;
  approved_at?: string;
  paid_at?: string;
  rejection_reason?: string;
  rejected_by_id?: string;
  workflow_id?: string;
  current_approval_level?: number;
  recurring_template_id?: string;
  metadata?: Record<string, unknown>;
  lines: ExpenseLine[];
  attachments: ExpenseAttachment[];
  approvals: ExpenseApproval[];
  created_at: string;
  updated_at: string;
}

export interface ExpenseLine {
  id: string;
  expense_id: string;
  account_id?: string;
  account?: ChartOfAccount;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  tax_rate?: number;
  tax_amount?: number;
}

export interface ExpenseAttachment {
  id: string;
  expense_id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  uploaded_by_id: string;
  uploaded_by?: User;
  created_at: string;
}

// Approval
export interface ExpenseApproval {
  id: string;
  expense_id: string;
  expense?: Expense;
  workflow_level_id: string;
  workflow_level?: ApprovalWorkflowLevel;
  approver_id: string;
  approver?: User;
  level_order: number;
  status: 'pending' | 'approved' | 'rejected' | 'skipped';
  comments?: string;
  acted_at?: string;
  created_at: string;
  updated_at: string;
}

// Approval Workflow
export interface ApprovalWorkflow {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  is_default: boolean;
  is_active: boolean;
  levels: ApprovalWorkflowLevel[];
  created_at: string;
  updated_at: string;
}

export interface ApprovalWorkflowLevel {
  id: string;
  workflow_id: string;
  level_order: number;
  name: string;
  approver_type: 'user' | 'role' | 'department_head' | 'dynamic';
  approver_id?: string;
  approver_role?: string;
  min_amount?: number;
  max_amount?: number;
  department_id?: string;
  is_required: boolean;
  can_skip_if_same_as_previous: boolean;
}

// Chart of Accounts
export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface ChartOfAccount {
  id: string;
  organization_id: string;
  account_code: string;
  account_name: string;
  account_type: AccountType;
  account_subtype?: string;
  parent_account_id?: string;
  parent_account?: ChartOfAccount;
  normal_balance: 'debit' | 'credit';
  is_system_account: boolean;
  is_active: boolean;
  description?: string;
  created_at: string;
  updated_at: string;
}

// Fiscal Period
export interface FiscalPeriod {
  id: string;
  organization_id: string;
  name: string;
  period_type: 'month' | 'quarter' | 'year';
  start_date: string;
  end_date: string;
  status: 'open' | 'closed' | 'locked';
  closed_by_id?: string;
  closed_at?: string;
  created_at: string;
  updated_at: string;
}

// Journal Entry
export interface JournalEntry {
  id: string;
  organization_id: string;
  fiscal_period_id: string;
  fiscal_period?: FiscalPeriod;
  entry_number: string;
  entry_date: string;
  description: string;
  reference?: string;
  source_type: 'expense' | 'adjustment' | 'opening' | 'closing' | 'manual';
  source_id?: string;
  total_debit: number;
  total_credit: number;
  status: 'draft' | 'posted' | 'reversed';
  posted_by_id?: string;
  posted_at?: string;
  reversed_by_entry_id?: string;
  lines: JournalEntryLine[];
  created_at: string;
  updated_at: string;
}

export interface JournalEntryLine {
  id: string;
  journal_entry_id: string;
  account_id: string;
  account?: ChartOfAccount;
  debit_amount: number;
  credit_amount: number;
  description?: string;
  department_id?: string;
  department?: Department;
}

// Budget
export interface Budget {
  id: string;
  organization_id: string;
  fiscal_period_id: string;
  fiscal_period?: FiscalPeriod;
  department_id?: string;
  department?: Department;
  account_id: string;
  account?: ChartOfAccount;
  budgeted_amount: number;
  actual_amount: number;
  variance: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Banking
export interface BankAccount {
  id: string;
  organization_id: string;
  account_type: 'main' | 'departmental';
  department_id?: string;
  department?: Department;
  paystack_dva_id?: string;
  account_number: string;
  account_name: string;
  bank_name: string;
  bank_code: string;
  balance: number;
  is_primary: boolean;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface BankTransaction {
  id: string;
  organization_id: string;
  bank_account_id: string;
  bank_account?: BankAccount;
  transaction_type: 'credit' | 'debit';
  amount: number;
  balance_before: number;
  balance_after: number;
  reference: string;
  description?: string;
  paystack_reference?: string;
  source_type: 'deposit' | 'disbursement' | 'fee' | 'reversal';
  source_id?: string;
  transaction_date: string;
  created_at: string;
}

export interface Disbursement {
  id: string;
  organization_id: string;
  expense_id: string;
  expense?: Expense;
  bank_account_id: string;
  bank_account?: BankAccount;
  amount: number;
  recipient_account_number: string;
  recipient_account_name: string;
  recipient_bank_code: string;
  recipient_bank_name: string;
  paystack_transfer_code?: string;
  paystack_reference?: string;
  status: 'pending' | 'processing' | 'success' | 'failed' | 'reversed';
  failure_reason?: string;
  processed_by_id?: string;
  processed_by?: User;
  processed_at?: string;
  created_at: string;
  updated_at: string;
}

// Auth types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  organization_name: string;
  organization_email: string;
  organization_phone?: string;
  organization_address?: string;
  organization_city?: string;
  organization_state?: string;
  tax_id?: string;
  rc_number?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirmation: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Bank verification
export interface BankVerificationResponse {
  account_number: string;
  account_name: string;
  bank_id: number;
}

export interface Bank {
  id: number;
  name: string;
  slug: string;
  code: string;
  longcode: string;
  gateway?: string;
  pay_with_bank: boolean;
  active: boolean;
  is_deleted: boolean;
  country: string;
  currency: string;
  type: string;
}
