<?php

namespace App\Http\Controllers\Api;

use App\Models\RecurringExpenseTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecurringTemplateController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = RecurringExpenseTemplate::where('organization_id', $this->getOrganizationId())
            ->with(['department:id,name', 'createdBy:id,first_name,last_name']);

        $this->applyFilters($query, $request, ['is_active', 'frequency']);
        $this->applySearch($query, $request, ['title']);

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'beneficiary_type' => 'nullable|in:employee,vendor',
            'beneficiary_id' => 'nullable|uuid',
            'estimated_amount' => 'required|numeric|min:0',
            'frequency' => 'required|in:weekly,monthly,quarterly,annually',
            'next_due_date' => 'required|date',
            'workflow_id' => 'nullable|uuid|exists:approval_workflows,id',
            'lines' => 'required|array|min:1',
            'lines.*.account_id' => 'nullable|uuid|exists:chart_of_accounts,id',
            'lines.*.description' => 'required|string|max:500',
            'lines.*.quantity' => 'required|numeric|min:0.01',
            'lines.*.unit_price' => 'required|numeric|min:0',
        ]);

        $template = RecurringExpenseTemplate::create([
            'organization_id' => $this->getOrganizationId(),
            'created_by_id' => $this->getAuthUser()->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'department_id' => $validated['department_id'] ?? null,
            'beneficiary_type' => $validated['beneficiary_type'] ?? null,
            'beneficiary_id' => $validated['beneficiary_id'] ?? null,
            'estimated_amount' => $validated['estimated_amount'],
            'frequency' => $validated['frequency'],
            'next_due_date' => $validated['next_due_date'],
            'workflow_id' => $validated['workflow_id'] ?? null,
        ]);

        foreach ($validated['lines'] as $line) {
            $template->lines()->create([
                'account_id' => $line['account_id'] ?? null,
                'description' => $line['description'],
                'quantity' => $line['quantity'],
                'unit_price' => $line['unit_price'],
                'amount' => $line['quantity'] * $line['unit_price'],
            ]);
        }

        return $this->created($template->load('lines'), 'Template created successfully');
    }

    public function show(RecurringExpenseTemplate $template): JsonResponse
    {
        if ($template->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($template->load(['lines.account', 'department', 'workflow', 'createdBy']));
    }

    public function update(Request $request, RecurringExpenseTemplate $template): JsonResponse
    {
        if ($template->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:1000',
            'estimated_amount' => 'sometimes|numeric|min:0',
            'frequency' => 'sometimes|in:weekly,monthly,quarterly,annually',
            'next_due_date' => 'sometimes|date',
            'is_active' => 'boolean',
        ]);

        $template->update($validated);

        return $this->success($template->fresh(), 'Template updated successfully');
    }

    public function destroy(RecurringExpenseTemplate $template): JsonResponse
    {
        if ($template->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $template->delete();

        return $this->noContent('Template deleted successfully');
    }

    public function generate(RecurringExpenseTemplate $template): JsonResponse
    {
        if ($template->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $expense = $template->generateExpense($this->getAuthUser());

        return $this->created($expense->load('lines'), 'Expense generated from template');
    }
}
