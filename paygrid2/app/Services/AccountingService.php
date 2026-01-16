<?php

namespace App\Services;

use App\Models\AccountBalance;
use App\Models\Budget;
use App\Models\ChartOfAccount;
use App\Models\Expense;
use App\Models\FiscalPeriod;
use App\Models\JournalEntry;
use App\Models\Organization;
use Illuminate\Support\Facades\DB;

class AccountingService
{
    /**
     * Get or create current fiscal period for organization
     */
    public function getCurrentPeriod(Organization $organization): FiscalPeriod
    {
        $today = now();

        // Find existing open period containing today
        $period = FiscalPeriod::where('organization_id', $organization->id)
            ->where('status', 'open')
            ->where('start_date', '<=', $today)
            ->where('end_date', '>=', $today)
            ->first();

        if (!$period) {
            // Create monthly period for current month
            $period = FiscalPeriod::create([
                'organization_id' => $organization->id,
                'name' => $today->format('F Y'),
                'period_type' => 'month',
                'start_date' => $today->startOfMonth()->toDateString(),
                'end_date' => $today->endOfMonth()->toDateString(),
                'status' => 'open',
            ]);
        }

        return $period;
    }

    /**
     * Create journal entry for expense approval
     * Debit: Expense Account (from expense lines)
     * Credit: Accounts Payable
     */
    public function createExpenseApprovalEntry(Expense $expense): JournalEntry
    {
        return DB::transaction(function () use ($expense) {
            $period = $this->getCurrentPeriod($expense->organization);
            $accountsPayable = $this->getSystemAccount($expense->organization_id, '2000');

            $entry = JournalEntry::create([
                'organization_id' => $expense->organization_id,
                'fiscal_period_id' => $period->id,
                'entry_date' => now()->toDateString(),
                'description' => "Expense approved: {$expense->expense_number} - {$expense->title}",
                'reference' => $expense->expense_number,
                'source_type' => 'expense',
                'source_id' => $expense->id,
                'status' => 'posted',
                'posted_at' => now(),
            ]);

            // Debit expense accounts (one line per expense line)
            foreach ($expense->lines as $line) {
                $account = $line->account ?? $this->getDefaultExpenseAccount($expense->organization_id);

                $entry->lines()->create([
                    'account_id' => $account->id,
                    'debit_amount' => $line->amount,
                    'credit_amount' => 0,
                    'description' => $line->description,
                    'department_id' => $expense->department_id,
                ]);

                // Update account balance
                $this->updateAccountBalance($account, $period, $line->amount, 0);

                // Update budget actual
                $this->updateBudgetActual($expense->organization_id, $period->id, $account->id, $expense->department_id, $line->amount);
            }

            // Credit Accounts Payable
            $entry->lines()->create([
                'account_id' => $accountsPayable->id,
                'debit_amount' => 0,
                'credit_amount' => $expense->total_amount,
                'description' => "Payable for {$expense->expense_number}",
                'department_id' => $expense->department_id,
            ]);

            // Update AP balance
            $this->updateAccountBalance($accountsPayable, $period, 0, $expense->total_amount);

            $entry->calculateTotals();

            return $entry;
        });
    }

    /**
     * Create journal entry for expense payment/disbursement
     * Debit: Accounts Payable
     * Credit: Bank/Cash Account
     */
    public function createExpensePaymentEntry(Expense $expense): JournalEntry
    {
        return DB::transaction(function () use ($expense) {
            $period = $this->getCurrentPeriod($expense->organization);
            $accountsPayable = $this->getSystemAccount($expense->organization_id, '2000');
            $bankAccount = $this->getSystemAccount($expense->organization_id, '1010');

            $entry = JournalEntry::create([
                'organization_id' => $expense->organization_id,
                'fiscal_period_id' => $period->id,
                'entry_date' => now()->toDateString(),
                'description' => "Payment for expense: {$expense->expense_number}",
                'reference' => $expense->expense_number,
                'source_type' => 'expense',
                'source_id' => $expense->id,
                'status' => 'posted',
                'posted_at' => now(),
            ]);

            // Debit Accounts Payable
            $entry->lines()->create([
                'account_id' => $accountsPayable->id,
                'debit_amount' => $expense->total_amount,
                'credit_amount' => 0,
                'description' => "Clear payable for {$expense->expense_number}",
                'department_id' => $expense->department_id,
            ]);

            // Credit Bank Account
            $entry->lines()->create([
                'account_id' => $bankAccount->id,
                'debit_amount' => 0,
                'credit_amount' => $expense->total_amount,
                'description' => "Payment for {$expense->expense_number}",
                'department_id' => $expense->department_id,
            ]);

            // Update balances
            $this->updateAccountBalance($accountsPayable, $period, $expense->total_amount, 0);
            $this->updateAccountBalance($bankAccount, $period, 0, $expense->total_amount);

            $entry->calculateTotals();

            return $entry;
        });
    }

    /**
     * Create journal entry for bank deposit
     * Debit: Bank Account
     * Credit: Owner's Equity or Revenue
     */
    public function createDepositEntry(
        Organization $organization,
        float $amount,
        string $reference,
        string $description
    ): JournalEntry {
        return DB::transaction(function () use ($organization, $amount, $reference, $description) {
            $period = $this->getCurrentPeriod($organization);
            $bankAccount = $this->getSystemAccount($organization->id, '1010');
            $equityAccount = $this->getSystemAccount($organization->id, '3000');

            $entry = JournalEntry::create([
                'organization_id' => $organization->id,
                'fiscal_period_id' => $period->id,
                'entry_date' => now()->toDateString(),
                'description' => $description,
                'reference' => $reference,
                'source_type' => 'manual',
                'status' => 'posted',
                'posted_at' => now(),
            ]);

            // Debit Bank Account
            $entry->lines()->create([
                'account_id' => $bankAccount->id,
                'debit_amount' => $amount,
                'credit_amount' => 0,
                'description' => $description,
            ]);

            // Credit Equity Account
            $entry->lines()->create([
                'account_id' => $equityAccount->id,
                'debit_amount' => 0,
                'credit_amount' => $amount,
                'description' => $description,
            ]);

            // Update balances
            $this->updateAccountBalance($bankAccount, $period, $amount, 0);
            $this->updateAccountBalance($equityAccount, $period, 0, $amount);

            $entry->calculateTotals();

            return $entry;
        });
    }

    /**
     * Reverse a journal entry
     */
    public function reverseEntry(JournalEntry $entry): JournalEntry
    {
        return DB::transaction(function () use ($entry) {
            $period = $this->getCurrentPeriod($entry->organization);

            $reversal = JournalEntry::create([
                'organization_id' => $entry->organization_id,
                'fiscal_period_id' => $period->id,
                'entry_date' => now()->toDateString(),
                'description' => "Reversal of {$entry->entry_number}",
                'reference' => $entry->reference,
                'source_type' => 'adjustment',
                'source_id' => $entry->id,
                'status' => 'posted',
                'posted_at' => now(),
            ]);

            // Reverse all lines (swap debits and credits)
            foreach ($entry->lines as $line) {
                $reversal->lines()->create([
                    'account_id' => $line->account_id,
                    'debit_amount' => $line->credit_amount,
                    'credit_amount' => $line->debit_amount,
                    'description' => "Reversal: {$line->description}",
                    'department_id' => $line->department_id,
                ]);

                // Update balances (reverse)
                $this->updateAccountBalance(
                    $line->account,
                    $period,
                    $line->credit_amount,
                    $line->debit_amount
                );
            }

            // Mark original entry as reversed
            $entry->update([
                'status' => 'reversed',
                'reversed_by_entry_id' => $reversal->id,
            ]);

            $reversal->calculateTotals();

            return $reversal;
        });
    }

    /**
     * Update account balance for a period
     */
    protected function updateAccountBalance(
        ChartOfAccount $account,
        FiscalPeriod $period,
        float $debitAmount,
        float $creditAmount
    ): void {
        $balance = AccountBalance::firstOrCreate(
            [
                'organization_id' => $account->organization_id,
                'account_id' => $account->id,
                'fiscal_period_id' => $period->id,
            ],
            [
                'opening_debit' => 0,
                'opening_credit' => 0,
                'period_debit' => 0,
                'period_credit' => 0,
                'closing_debit' => 0,
                'closing_credit' => 0,
            ]
        );

        $balance->increment('period_debit', $debitAmount);
        $balance->increment('period_credit', $creditAmount);
        $balance->recalculate();
    }

    /**
     * Update budget actual amount
     */
    protected function updateBudgetActual(
        string $organizationId,
        string $periodId,
        string $accountId,
        ?string $departmentId,
        float $amount
    ): void {
        $budget = Budget::where('organization_id', $organizationId)
            ->where('fiscal_period_id', $periodId)
            ->where('account_id', $accountId)
            ->where(function ($q) use ($departmentId) {
                $q->where('department_id', $departmentId)
                    ->orWhereNull('department_id');
            })
            ->first();

        if ($budget) {
            $budget->addActual($amount);
        }
    }

    /**
     * Get system account by code
     */
    protected function getSystemAccount(string $organizationId, string $code): ChartOfAccount
    {
        return ChartOfAccount::where('organization_id', $organizationId)
            ->where('account_code', $code)
            ->firstOrFail();
    }

    /**
     * Get default expense account (Miscellaneous Expenses)
     */
    protected function getDefaultExpenseAccount(string $organizationId): ChartOfAccount
    {
        return ChartOfAccount::where('organization_id', $organizationId)
            ->where('account_code', '5990')
            ->first() ?? $this->getSystemAccount($organizationId, '5000');
    }

    /**
     * Generate Trial Balance report
     */
    public function generateTrialBalance(Organization $organization, ?FiscalPeriod $period = null): array
    {
        $query = AccountBalance::where('organization_id', $organization->id)
            ->with('account:id,account_code,account_name,account_type,normal_balance');

        if ($period) {
            $query->where('fiscal_period_id', $period->id);
        }

        $balances = $query->get();

        $accounts = [];
        $totalDebit = 0;
        $totalCredit = 0;

        foreach ($balances as $balance) {
            $account = $balance->account;
            $closingDebit = $balance->closing_debit;
            $closingCredit = $balance->closing_credit;

            // Calculate net balance based on normal balance
            $netDebit = max(0, $closingDebit - $closingCredit);
            $netCredit = max(0, $closingCredit - $closingDebit);

            if ($account->normal_balance === 'debit') {
                $netDebit = $closingDebit - $closingCredit;
                $netCredit = 0;
                if ($netDebit < 0) {
                    $netCredit = abs($netDebit);
                    $netDebit = 0;
                }
            } else {
                $netCredit = $closingCredit - $closingDebit;
                $netDebit = 0;
                if ($netCredit < 0) {
                    $netDebit = abs($netCredit);
                    $netCredit = 0;
                }
            }

            $accounts[] = [
                'account_code' => $account->account_code,
                'account_name' => $account->account_name,
                'account_type' => $account->account_type,
                'debit' => $netDebit,
                'credit' => $netCredit,
            ];

            $totalDebit += $netDebit;
            $totalCredit += $netCredit;
        }

        // Sort by account code
        usort($accounts, fn($a, $b) => $a['account_code'] <=> $b['account_code']);

        return [
            'accounts' => $accounts,
            'total_debit' => $totalDebit,
            'total_credit' => $totalCredit,
            'is_balanced' => abs($totalDebit - $totalCredit) < 0.01,
        ];
    }

    /**
     * Generate Income Statement (P&L)
     */
    public function generateIncomeStatement(Organization $organization, FiscalPeriod $period): array
    {
        $revenues = $this->getAccountBalancesByType($organization->id, $period->id, 'revenue');
        $expenses = $this->getAccountBalancesByType($organization->id, $period->id, 'expense');

        $totalRevenue = $revenues->sum(fn($b) => $b->closing_credit - $b->closing_debit);
        $totalExpenses = $expenses->sum(fn($b) => $b->closing_debit - $b->closing_credit);
        $netIncome = $totalRevenue - $totalExpenses;

        return [
            'period' => $period->name,
            'revenue' => [
                'accounts' => $revenues->map(fn($b) => [
                    'account_code' => $b->account->account_code,
                    'account_name' => $b->account->account_name,
                    'amount' => $b->closing_credit - $b->closing_debit,
                ]),
                'total' => $totalRevenue,
            ],
            'expenses' => [
                'accounts' => $expenses->map(fn($b) => [
                    'account_code' => $b->account->account_code,
                    'account_name' => $b->account->account_name,
                    'amount' => $b->closing_debit - $b->closing_credit,
                ]),
                'total' => $totalExpenses,
            ],
            'net_income' => $netIncome,
        ];
    }

    /**
     * Generate Balance Sheet
     */
    public function generateBalanceSheet(Organization $organization, FiscalPeriod $period): array
    {
        $assets = $this->getAccountBalancesByType($organization->id, $period->id, 'asset');
        $liabilities = $this->getAccountBalancesByType($organization->id, $period->id, 'liability');
        $equity = $this->getAccountBalancesByType($organization->id, $period->id, 'equity');

        $totalAssets = $assets->sum(fn($b) => $b->closing_debit - $b->closing_credit);
        $totalLiabilities = $liabilities->sum(fn($b) => $b->closing_credit - $b->closing_debit);
        $totalEquity = $equity->sum(fn($b) => $b->closing_credit - $b->closing_debit);

        return [
            'as_of_date' => $period->end_date,
            'assets' => [
                'accounts' => $assets->map(fn($b) => [
                    'account_code' => $b->account->account_code,
                    'account_name' => $b->account->account_name,
                    'amount' => $b->closing_debit - $b->closing_credit,
                ]),
                'total' => $totalAssets,
            ],
            'liabilities' => [
                'accounts' => $liabilities->map(fn($b) => [
                    'account_code' => $b->account->account_code,
                    'account_name' => $b->account->account_name,
                    'amount' => $b->closing_credit - $b->closing_debit,
                ]),
                'total' => $totalLiabilities,
            ],
            'equity' => [
                'accounts' => $equity->map(fn($b) => [
                    'account_code' => $b->account->account_code,
                    'account_name' => $b->account->account_name,
                    'amount' => $b->closing_credit - $b->closing_debit,
                ]),
                'total' => $totalEquity,
            ],
            'total_liabilities_and_equity' => $totalLiabilities + $totalEquity,
            'is_balanced' => abs($totalAssets - ($totalLiabilities + $totalEquity)) < 0.01,
        ];
    }

    protected function getAccountBalancesByType(string $orgId, string $periodId, string $type)
    {
        return AccountBalance::where('organization_id', $orgId)
            ->where('fiscal_period_id', $periodId)
            ->whereHas('account', fn($q) => $q->where('account_type', $type))
            ->with('account:id,account_code,account_name,account_type')
            ->get();
    }
}
