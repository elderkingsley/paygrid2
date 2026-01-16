<?php

namespace App\Http\Controllers\Api;

use App\Models\FiscalPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FiscalPeriodController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = FiscalPeriod::where('organization_id', $this->getOrganizationId());

        $this->applyFilters($query, $request, ['period_type', 'status']);
        $this->applySorting($query, $request, 'start_date', 'desc');

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'period_type' => 'required|in:month,quarter,year',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
        ]);

        $period = FiscalPeriod::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        return $this->created($period, 'Fiscal period created successfully');
    }

    public function show(FiscalPeriod $fiscalPeriod): JsonResponse
    {
        if ($fiscalPeriod->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($fiscalPeriod);
    }

    public function update(Request $request, FiscalPeriod $fiscalPeriod): JsonResponse
    {
        if ($fiscalPeriod->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$fiscalPeriod->isOpen()) {
            return $this->error('Only open periods can be updated', 400);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:100',
        ]);

        $fiscalPeriod->update($validated);

        return $this->success($fiscalPeriod->fresh(), 'Fiscal period updated successfully');
    }

    public function close(FiscalPeriod $fiscalPeriod): JsonResponse
    {
        if ($fiscalPeriod->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if (!$fiscalPeriod->isOpen()) {
            return $this->error('Only open periods can be closed', 400);
        }

        $fiscalPeriod->update([
            'status' => 'closed',
            'closed_by_id' => $this->getAuthUser()->id,
            'closed_at' => now(),
        ]);

        return $this->success($fiscalPeriod->fresh(), 'Fiscal period closed successfully');
    }
}
