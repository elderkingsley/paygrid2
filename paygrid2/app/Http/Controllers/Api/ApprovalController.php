<?php

namespace App\Http\Controllers\Api;

use App\Models\ExpenseApproval;
use App\Services\ApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApprovalController extends BaseController
{
    public function __construct(
        protected ApprovalService $approvalService
    ) {}

    public function pending(Request $request): JsonResponse
    {
        $query = ExpenseApproval::where('approver_id', $this->getAuthUser()->id)
            ->where('status', 'pending')
            ->with([
                'expense' => fn($q) => $q->with([
                    'requester:id,first_name,last_name,email',
                    'department:id,name',
                    'lines',
                ]),
                'workflowLevel',
            ]);

        $this->applySorting($query, $request);

        $approvals = $query->paginate($this->getPagination($request));

        return $this->paginated($approvals);
    }

    public function history(Request $request): JsonResponse
    {
        $query = ExpenseApproval::where('approver_id', $this->getAuthUser()->id)
            ->whereIn('status', ['approved', 'rejected'])
            ->with([
                'expense' => fn($q) => $q->with([
                    'requester:id,first_name,last_name,email',
                    'department:id,name',
                ]),
            ]);

        $this->applyFilters($query, $request, ['status']);
        $this->applyDateRange($query, $request, 'acted_at');
        $this->applySorting($query, $request, 'acted_at', 'desc');

        $approvals = $query->paginate($this->getPagination($request));

        return $this->paginated($approvals);
    }

    public function approve(Request $request, ExpenseApproval $approval): JsonResponse
    {
        // Verify the approval belongs to the user's organization
        if ($approval->expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'comments' => 'nullable|string|max:500',
        ]);

        try {
            $this->approvalService->approve(
                $approval,
                $this->getAuthUser(),
                $validated['comments'] ?? null
            );

            return $this->success(
                $approval->fresh()->load(['expense.requester', 'expense.department']),
                'Expense approved successfully'
            );

        } catch (\Exception $e) {
            return $this->error($e->getMessage(), 400);
        }
    }

    public function reject(Request $request, ExpenseApproval $approval): JsonResponse
    {
        // Verify the approval belongs to the user's organization
        if ($approval->expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        try {
            $this->approvalService->reject(
                $approval,
                $this->getAuthUser(),
                $validated['reason']
            );

            return $this->success(
                $approval->fresh()->load(['expense.requester', 'expense.department']),
                'Expense rejected'
            );

        } catch (\Exception $e) {
            return $this->error($e->getMessage(), 400);
        }
    }
}
