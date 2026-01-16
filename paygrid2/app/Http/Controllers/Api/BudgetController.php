<?php

namespace App\Http\Controllers\Api;

use App\Models\Budget;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BudgetController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = Budget::where('organization_id', $this->getOrganizationId())
            ->with(['fiscalPeriod:id,name', 'department:id,name', 'account:id,account_code,account_name']);

        $this->applyFilters($query, $request, ['fiscal_period_id', 'department_id', 'account_id']);

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'fiscal_period_id' => 'required|uuid|exists:fiscal_periods,id',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'account_id' => 'required|uuid|exists:chart_of_accounts,id',
            'budgeted_amount' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        $budget = Budget::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        return $this->created($budget->load(['fiscalPeriod', 'department', 'account']), 'Budget created successfully');
    }

    public function show(Budget $budget): JsonResponse
    {
        if ($budget->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($budget->load(['fiscalPeriod', 'department', 'account', 'alerts']));
    }

    public function update(Request $request, Budget $budget): JsonResponse
    {
        if ($budget->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'budgeted_amount' => 'sometimes|numeric|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        $budget->update($validated);
        $budget->recalculate();

        return $this->success($budget->fresh(), 'Budget updated successfully');
    }

    public function destroy(Budget $budget): JsonResponse
    {
        if ($budget->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $budget->delete();

        return $this->noContent('Budget deleted successfully');
    }

    public function utilization(Request $request): JsonResponse
    {
        $budgets = Budget::where('organization_id', $this->getOrganizationId())
            ->with(['department:id,name', 'account:id,account_code,account_name'])
            ->get()
            ->map(fn($b) => [
                'id' => $b->id,
                'department' => $b->department?->name ?? 'All Departments',
                'account' => $b->account->account_name,
                'budgeted' => $b->budgeted_amount,
                'actual' => $b->actual_amount,
                'variance' => $b->variance,
                'utilization' => $b->getUtilizationPercentage(),
                'remaining' => $b->getRemainingAmount(),
            ]);

        return $this->success($budgets);
    }
}
