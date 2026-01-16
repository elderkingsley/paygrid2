<?php

namespace App\Http\Controllers\Api;

use App\Models\ChartOfAccount;
use App\Models\JournalEntryLine;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = ChartOfAccount::where('organization_id', $this->getOrganizationId());

        $this->applyFilters($query, $request, ['account_type', 'is_active']);
        $this->applySearch($query, $request, ['account_code', 'account_name']);
        $this->applySorting($query, $request, 'account_code', 'asc');

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'account_code' => 'required|string|max:20',
            'account_name' => 'required|string|max:255',
            'account_type' => 'required|in:asset,liability,equity,revenue,expense',
            'account_subtype' => 'nullable|string|max:50',
            'parent_account_id' => 'nullable|uuid|exists:chart_of_accounts,id',
            'normal_balance' => 'required|in:debit,credit',
            'description' => 'nullable|string|max:500',
        ]);

        $account = ChartOfAccount::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        return $this->created($account, 'Account created successfully');
    }

    public function show(ChartOfAccount $account): JsonResponse
    {
        if ($account->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($account->load(['parentAccount', 'childAccounts']));
    }

    public function update(Request $request, ChartOfAccount $account): JsonResponse
    {
        if ($account->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if ($account->is_system_account) {
            return $this->forbidden('System accounts cannot be modified');
        }

        $validated = $request->validate([
            'account_name' => 'sometimes|string|max:255',
            'account_subtype' => 'nullable|string|max:50',
            'description' => 'nullable|string|max:500',
            'is_active' => 'boolean',
        ]);

        $account->update($validated);

        return $this->success($account->fresh(), 'Account updated successfully');
    }

    public function destroy(ChartOfAccount $account): JsonResponse
    {
        if ($account->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if ($account->is_system_account) {
            return $this->forbidden('System accounts cannot be deleted');
        }

        $account->delete();

        return $this->noContent('Account deleted successfully');
    }

    public function statement(Request $request, ChartOfAccount $account): JsonResponse
    {
        if ($account->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $query = JournalEntryLine::where('account_id', $account->id)
            ->whereHas('journalEntry', fn($q) => $q->where('status', 'posted'))
            ->with('journalEntry:id,entry_number,entry_date,description');

        $this->applyDateRange($query, $request, 'created_at');
        $this->applySorting($query, $request, 'created_at', 'asc');

        return $this->paginated($query->paginate($this->getPagination($request)));
    }
}
