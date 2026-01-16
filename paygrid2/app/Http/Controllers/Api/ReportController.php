<?php

namespace App\Http\Controllers\Api;

use App\Models\AccountBalance;
use App\Models\ChartOfAccount;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends BaseController
{
    public function trialBalance(Request $request): JsonResponse
    {
        $accounts = ChartOfAccount::where('organization_id', $this->getOrganizationId())
            ->where('is_active', true)
            ->with(['accountBalances' => function ($q) use ($request) {
                if ($request->has('fiscal_period_id')) {
                    $q->where('fiscal_period_id', $request->get('fiscal_period_id'));
                }
            }])
            ->orderBy('account_code')
            ->get();

        $data = $accounts->map(fn($a) => [
            'account_code' => $a->account_code,
            'account_name' => $a->account_name,
            'account_type' => $a->account_type,
            'debit' => $a->accountBalances->sum('closing_debit'),
            'credit' => $a->accountBalances->sum('closing_credit'),
        ]);

        return $this->success([
            'accounts' => $data,
            'total_debit' => $data->sum('debit'),
            'total_credit' => $data->sum('credit'),
        ]);
    }

    public function incomeStatement(Request $request): JsonResponse
    {
        // TODO: Implement full income statement
        return $this->success(null, 'Income statement report coming soon');
    }

    public function balanceSheet(Request $request): JsonResponse
    {
        // TODO: Implement full balance sheet
        return $this->success(null, 'Balance sheet report coming soon');
    }

    public function cashFlow(Request $request): JsonResponse
    {
        // TODO: Implement cash flow statement
        return $this->success(null, 'Cash flow statement coming soon');
    }

    public function expenseSummary(Request $request): JsonResponse
    {
        $query = Expense::where('organization_id', $this->getOrganizationId())
            ->whereIn('status', ['approved', 'paid']);

        $this->applyDateRange($query, $request);

        $summary = [
            'total_count' => $query->count(),
            'total_amount' => $query->sum('total_amount'),
            'by_status' => Expense::where('organization_id', $this->getOrganizationId())
                ->selectRaw('status, count(*) as count, sum(total_amount) as total')
                ->groupBy('status')
                ->get(),
            'by_department' => Expense::where('organization_id', $this->getOrganizationId())
                ->whereIn('status', ['approved', 'paid'])
                ->selectRaw('department_id, count(*) as count, sum(total_amount) as total')
                ->groupBy('department_id')
                ->with('department:id,name')
                ->get(),
        ];

        return $this->success($summary);
    }

    public function budgetVsActual(Request $request): JsonResponse
    {
        // TODO: Implement budget vs actual report
        return $this->success(null, 'Budget vs actual report coming soon');
    }

    public function vendorSummary(Request $request): JsonResponse
    {
        $summary = Expense::where('organization_id', $this->getOrganizationId())
            ->where('beneficiary_type', 'vendor')
            ->whereIn('status', ['approved', 'paid'])
            ->selectRaw('beneficiary_id, count(*) as count, sum(total_amount) as total')
            ->groupBy('beneficiary_id')
            ->get();

        return $this->success($summary);
    }

    public function departmentSummary(Request $request): JsonResponse
    {
        $summary = Expense::where('organization_id', $this->getOrganizationId())
            ->whereIn('status', ['approved', 'paid'])
            ->selectRaw('department_id, count(*) as count, sum(total_amount) as total')
            ->groupBy('department_id')
            ->with('department:id,name')
            ->get();

        return $this->success($summary);
    }

    public function export(Request $request): JsonResponse
    {
        // TODO: Implement PDF/Excel export
        return $this->success(null, 'Report export coming soon');
    }
}
