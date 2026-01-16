<?php

namespace App\Http\Controllers\Api;

use App\Models\BankAccount;
use App\Models\BankTransaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BankingController extends BaseController
{
    public function accounts(): JsonResponse
    {
        $accounts = BankAccount::where('organization_id', $this->getOrganizationId())->get();

        return $this->success($accounts);
    }

    public function createDVA(Request $request): JsonResponse
    {
        // TODO: Implement Paystack DVA creation
        return $this->success(null, 'DVA creation feature coming soon');
    }

    public function balance(): JsonResponse
    {
        $primaryAccount = BankAccount::where('organization_id', $this->getOrganizationId())
            ->where('is_primary', true)
            ->first();

        return $this->success([
            'balance' => $primaryAccount?->balance ?? 0,
            'account' => $primaryAccount,
        ]);
    }

    public function transactions(Request $request): JsonResponse
    {
        $query = BankTransaction::where('organization_id', $this->getOrganizationId())
            ->with('bankAccount:id,account_name,account_number');

        $this->applyFilters($query, $request, ['transaction_type', 'bank_account_id']);
        $this->applyDateRange($query, $request, 'transaction_date');
        $this->applySorting($query, $request, 'transaction_date', 'desc');

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function verifyAccount(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'account_number' => 'required|string|max:20',
            'bank_code' => 'required|string|max:10',
        ]);

        // TODO: Implement Paystack account verification
        return $this->success(null, 'Account verification feature coming soon');
    }
}
