<?php

namespace App\Http\Controllers\Api;

use App\Models\Disbursement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DisbursementController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = Disbursement::where('organization_id', $this->getOrganizationId())
            ->with(['expense:id,expense_number,title,total_amount', 'processedBy:id,first_name,last_name']);

        $this->applyFilters($query, $request, ['status']);
        $this->applySorting($query, $request);

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function pending(Request $request): JsonResponse
    {
        $query = Disbursement::where('organization_id', $this->getOrganizationId())
            ->where('status', 'pending')
            ->with(['expense:id,expense_number,title,total_amount']);

        return $this->paginated($query->paginate($this->getPagination($request)));
    }

    public function show(Disbursement $disbursement): JsonResponse
    {
        if ($disbursement->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($disbursement->load(['expense', 'bankAccount', 'processedBy']));
    }

    public function process(Disbursement $disbursement): JsonResponse
    {
        if ($disbursement->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        // TODO: Implement Paystack transfer processing
        return $this->success($disbursement, 'Disbursement processing initiated');
    }
}
