<?php

namespace App\Services;

use App\Models\ApprovalWorkflow;
use App\Models\AuditLog;
use App\Models\Expense;
use App\Models\ExpenseApproval;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ApprovalService
{
    public function __construct(
        protected AccountingService $accountingService
    ) {}
    public function submitForApproval(Expense $expense): void
    {
        DB::transaction(function () use ($expense) {
            // Get the workflow to use
            $workflow = $expense->workflow ?? $expense->organization->getDefaultWorkflow();

            if (!$workflow) {
                // If no workflow, auto-approve
                $expense->update([
                    'status' => 'approved',
                    'submitted_at' => now(),
                    'approved_at' => now(),
                ]);
                return;
            }

            // Get applicable levels for this expense amount
            $levels = $workflow->getApplicableLevels(
                $expense->total_amount,
                $expense->department_id
            );

            if ($levels->isEmpty()) {
                // No applicable levels, auto-approve
                $expense->update([
                    'status' => 'approved',
                    'submitted_at' => now(),
                    'approved_at' => now(),
                ]);
                return;
            }

            // Create approval records for each level
            $levelOrder = 1;
            foreach ($levels as $level) {
                $approver = $level->getApprover($expense);

                // Skip if approver is the same as requester (unless required)
                if ($approver && $approver->id === $expense->requester_id && $level->can_skip_if_same_as_previous) {
                    continue;
                }

                if ($approver) {
                    ExpenseApproval::create([
                        'expense_id' => $expense->id,
                        'workflow_level_id' => $level->id,
                        'approver_id' => $approver->id,
                        'level_order' => $levelOrder,
                        'status' => $levelOrder === 1 ? 'pending' : 'pending',
                    ]);
                    $levelOrder++;
                }
            }

            $expense->update([
                'status' => 'pending_approval',
                'submitted_at' => now(),
                'workflow_id' => $workflow->id,
                'current_approval_level' => 1,
            ]);
        });
    }

    public function approve(ExpenseApproval $approval, User $approver, ?string $comments = null): void
    {
        DB::transaction(function () use ($approval, $approver, $comments) {
            $expense = $approval->expense;

            // Verify this is the current pending approval
            if ($approval->status !== 'pending') {
                throw new \Exception('This approval is not pending');
            }

            if ($approval->approver_id !== $approver->id && !$approver->isOwner()) {
                throw new \Exception('You are not authorized to approve this expense');
            }

            // Mark this level as approved
            $approval->approve($comments);

            AuditLog::log($expense, 'approved',
                ['current_approval_level' => $approval->level_order],
                ['approved_by' => $approver->full_name, 'comments' => $comments],
                $approver
            );

            // Check if there are more approval levels
            $nextApproval = $expense->approvals()
                ->where('level_order', '>', $approval->level_order)
                ->where('status', 'pending')
                ->orderBy('level_order')
                ->first();

            if ($nextApproval) {
                // Move to next level
                $expense->update([
                    'current_approval_level' => $nextApproval->level_order,
                ]);
            } else {
                // All levels approved
                $expense->update([
                    'status' => 'approved',
                    'approved_at' => now(),
                    'current_approval_level' => null,
                ]);

                // Create journal entry for the approved expense
                // Debit: Expense Account, Credit: Accounts Payable
                try {
                    $this->accountingService->createExpenseApprovalEntry($expense);
                    Log::info('Created journal entry for approved expense', [
                        'expense_id' => $expense->id,
                        'expense_number' => $expense->expense_number,
                    ]);
                } catch (\Exception $e) {
                    Log::error('Failed to create journal entry for expense', [
                        'expense_id' => $expense->id,
                        'error' => $e->getMessage(),
                    ]);
                    // Don't fail the approval - journal entry can be created manually
                }
            }
        });
    }

    public function reject(ExpenseApproval $approval, User $rejector, string $reason): void
    {
        DB::transaction(function () use ($approval, $rejector, $reason) {
            $expense = $approval->expense;

            // Verify this is the current pending approval
            if ($approval->status !== 'pending') {
                throw new \Exception('This approval is not pending');
            }

            if ($approval->approver_id !== $rejector->id && !$rejector->isOwner()) {
                throw new \Exception('You are not authorized to reject this expense');
            }

            // Mark this level as rejected
            $approval->reject($reason);

            // Update expense status
            $expense->update([
                'status' => 'rejected',
                'rejection_reason' => $reason,
                'rejected_by_id' => $rejector->id,
                'current_approval_level' => null,
            ]);

            AuditLog::log($expense, 'rejected',
                ['status' => 'pending_approval'],
                ['status' => 'rejected', 'rejected_by' => $rejector->full_name, 'reason' => $reason],
                $rejector
            );
        });
    }
}
