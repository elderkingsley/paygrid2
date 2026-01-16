<?php

namespace App\Http\Controllers\Api;

use App\Models\AuditLog;
use App\Models\Expense;
use App\Models\ExpenseAttachment;
use App\Models\ExpenseApproval;
use App\Services\ApprovalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ExpenseController extends BaseController
{
    public function __construct(
        protected ApprovalService $approvalService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Expense::where('organization_id', $this->getOrganizationId())
            ->with(['requester:id,first_name,last_name,email', 'department:id,name']);

        // If user can't view all expenses, show only their own
        if (!$this->getAuthUser()->can('expenses.view_all')) {
            $query->where('requester_id', $this->getAuthUser()->id);
        }

        $this->applyFilters($query, $request, ['status', 'department_id', 'beneficiary_type']);
        $this->applySearch($query, $request, ['expense_number', 'title']);
        $this->applyDateRange($query, $request);
        $this->applySorting($query, $request);

        $expenses = $query->paginate($this->getPagination($request));

        return $this->paginated($expenses);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'beneficiary_type' => 'nullable|in:employee,vendor',
            'beneficiary_id' => 'nullable|uuid',
            'bank_account_number' => 'nullable|string|max:20',
            'bank_account_name' => 'nullable|string|max:100',
            'bank_code' => 'nullable|string|max:10',
            'bank_name' => 'nullable|string|max:100',
            'payment_method' => 'nullable|in:bank_transfer,cash,cheque',
            'due_date' => 'nullable|date|after:today',
            'lines' => 'required|array|min:1',
            'lines.*.account_id' => 'nullable|uuid|exists:chart_of_accounts,id',
            'lines.*.description' => 'required|string|max:500',
            'lines.*.quantity' => 'required|numeric|min:0.01',
            'lines.*.unit_price' => 'required|numeric|min:0',
            'lines.*.tax_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        try {
            DB::beginTransaction();

            $expense = Expense::create([
                'organization_id' => $this->getOrganizationId(),
                'requester_id' => $this->getAuthUser()->id,
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'department_id' => $validated['department_id'] ?? $this->getAuthUser()->department_id,
                'beneficiary_type' => $validated['beneficiary_type'] ?? null,
                'beneficiary_id' => $validated['beneficiary_id'] ?? null,
                'bank_account_number' => $validated['bank_account_number'] ?? null,
                'bank_account_name' => $validated['bank_account_name'] ?? null,
                'bank_code' => $validated['bank_code'] ?? null,
                'bank_name' => $validated['bank_name'] ?? null,
                'payment_method' => $validated['payment_method'] ?? 'bank_transfer',
                'due_date' => $validated['due_date'] ?? null,
                'status' => 'draft',
            ]);

            foreach ($validated['lines'] as $line) {
                $expense->lines()->create([
                    'account_id' => $line['account_id'] ?? null,
                    'description' => $line['description'],
                    'quantity' => $line['quantity'],
                    'unit_price' => $line['unit_price'],
                    'amount' => $line['quantity'] * $line['unit_price'],
                    'tax_rate' => $line['tax_rate'] ?? null,
                ]);
            }

            $expense->calculateTotal();

            DB::commit();

            AuditLog::log($expense, 'created', null, $expense->toArray(), $this->getAuthUser());

            return $this->created(
                $expense->fresh()->load(['lines', 'requester', 'department']),
                'Expense created successfully'
            );

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->serverError('Failed to create expense: ' . $e->getMessage());
        }
    }

    public function show(Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        // Check if user can view this expense
        if (!$this->getAuthUser()->can('expenses.view_all') && $expense->requester_id !== $this->getAuthUser()->id) {
            return $this->forbidden('You do not have permission to view this expense');
        }

        return $this->success($expense->load([
            'lines.account',
            'attachments',
            'approvals.approver:id,first_name,last_name,email',
            'requester:id,first_name,last_name,email',
            'department:id,name',
            'workflow',
        ]));
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$expense->canBeEdited()) {
            return $this->error('This expense cannot be edited in its current state', 400);
        }

        if ($expense->requester_id !== $this->getAuthUser()->id && !$this->getAuthUser()->can('expenses.update')) {
            return $this->forbidden('You do not have permission to edit this expense');
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:1000',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'beneficiary_type' => 'nullable|in:employee,vendor',
            'beneficiary_id' => 'nullable|uuid',
            'bank_account_number' => 'nullable|string|max:20',
            'bank_account_name' => 'nullable|string|max:100',
            'bank_code' => 'nullable|string|max:10',
            'bank_name' => 'nullable|string|max:100',
            'payment_method' => 'nullable|in:bank_transfer,cash,cheque',
            'due_date' => 'nullable|date|after:today',
            'lines' => 'sometimes|array|min:1',
            'lines.*.id' => 'nullable|uuid',
            'lines.*.account_id' => 'nullable|uuid|exists:chart_of_accounts,id',
            'lines.*.description' => 'required|string|max:500',
            'lines.*.quantity' => 'required|numeric|min:0.01',
            'lines.*.unit_price' => 'required|numeric|min:0',
            'lines.*.tax_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        try {
            DB::beginTransaction();

            $oldValues = $expense->only(['title', 'description', 'department_id', 'beneficiary_type', 'beneficiary_id', 'payment_method', 'due_date']);

            $expense->update(collect($validated)->except('lines')->toArray());

            // Update lines if provided
            if (isset($validated['lines'])) {
                // Delete existing lines and recreate
                $expense->lines()->delete();

                foreach ($validated['lines'] as $line) {
                    $expense->lines()->create([
                        'account_id' => $line['account_id'] ?? null,
                        'description' => $line['description'],
                        'quantity' => $line['quantity'],
                        'unit_price' => $line['unit_price'],
                        'amount' => $line['quantity'] * $line['unit_price'],
                        'tax_rate' => $line['tax_rate'] ?? null,
                    ]);
                }

                $expense->calculateTotal();
            }

            // If expense was rejected, reset to draft
            if ($expense->status === 'rejected') {
                $expense->update([
                    'status' => 'draft',
                    'rejection_reason' => null,
                    'rejected_by_id' => null,
                ]);
                $expense->approvals()->delete();
            }

            DB::commit();

            AuditLog::log($expense, 'updated', $oldValues, $validated, $this->getAuthUser());

            return $this->success(
                $expense->fresh()->load(['lines', 'requester', 'department']),
                'Expense updated successfully'
            );

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->serverError('Failed to update expense: ' . $e->getMessage());
        }
    }

    public function destroy(Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!in_array($expense->status, ['draft'])) {
            return $this->error('Only draft expenses can be deleted', 400);
        }

        if ($expense->requester_id !== $this->getAuthUser()->id && !$this->getAuthUser()->can('expenses.delete')) {
            return $this->forbidden('You do not have permission to delete this expense');
        }

        $expense->delete();

        AuditLog::log($expense, 'deleted', $expense->toArray(), null, $this->getAuthUser());

        return $this->noContent('Expense deleted successfully');
    }

    public function submit(Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$expense->canBeSubmitted()) {
            return $this->error('This expense cannot be submitted', 400);
        }

        if ($expense->requester_id !== $this->getAuthUser()->id) {
            return $this->forbidden('You can only submit your own expenses');
        }

        try {
            $this->approvalService->submitForApproval($expense);

            AuditLog::log($expense, 'submitted', ['status' => 'draft'], ['status' => 'pending_approval'], $this->getAuthUser());

            return $this->success(
                $expense->fresh()->load(['approvals.approver']),
                'Expense submitted for approval'
            );

        } catch (\Exception $e) {
            return $this->serverError('Failed to submit expense: ' . $e->getMessage());
        }
    }

    public function recall(Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$expense->canBeRecalled()) {
            return $this->error('This expense cannot be recalled', 400);
        }

        if ($expense->requester_id !== $this->getAuthUser()->id) {
            return $this->forbidden('You can only recall your own expenses');
        }

        $expense->update([
            'status' => 'draft',
            'submitted_at' => null,
            'current_approval_level' => null,
        ]);

        $expense->approvals()->delete();

        AuditLog::log($expense, 'updated', ['status' => 'pending_approval'], ['status' => 'draft'], $this->getAuthUser());

        return $this->success($expense->fresh(), 'Expense recalled successfully');
    }

    public function history(Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $history = AuditLog::where('auditable_type', Expense::class)
            ->where('auditable_id', $expense->id)
            ->with('user:id,first_name,last_name,email')
            ->orderBy('created_at', 'desc')
            ->get();

        return $this->success($history);
    }

    public function uploadAttachment(Request $request, Expense $expense): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'file' => 'required|file|max:5120|mimes:pdf,jpg,jpeg,png,doc,docx,xls,xlsx',
        ]);

        $file = $request->file('file');
        $path = $file->store("expenses/{$expense->id}", 'public');

        $attachment = $expense->attachments()->create([
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
            'uploaded_by_id' => $this->getAuthUser()->id,
        ]);

        return $this->created($attachment, 'Attachment uploaded successfully');
    }

    public function deleteAttachment(Expense $expense, ExpenseAttachment $attachment): JsonResponse
    {
        if ($expense->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if ($attachment->expense_id !== $expense->id) {
            return $this->notFound();
        }

        Storage::disk('public')->delete($attachment->file_path);
        $attachment->delete();

        return $this->noContent('Attachment deleted successfully');
    }
}
