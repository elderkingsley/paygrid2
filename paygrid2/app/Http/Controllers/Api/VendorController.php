<?php

namespace App\Http\Controllers\Api;

use App\Models\AuditLog;
use App\Models\Vendor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VendorController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = Vendor::where('organization_id', $this->getOrganizationId());

        $this->applyFilters($query, $request, ['status']);
        $this->applySearch($query, $request, ['name', 'email', 'phone', 'contact_person']);
        $this->applySorting($query, $request, 'name', 'asc');

        $vendors = $query->paginate($this->getPagination($request));

        return $this->paginated($vendors);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'tax_id' => 'nullable|string|max:50',
            'contact_person' => 'nullable|string|max:100',
            'bank_account_number' => 'nullable|string|max:20',
            'bank_account_name' => 'nullable|string|max:100',
            'bank_code' => 'nullable|string|max:10',
            'bank_name' => 'nullable|string|max:100',
            'payment_terms' => 'nullable|integer|min:0|max:365',
        ]);

        $vendor = Vendor::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        AuditLog::log($vendor, 'created', null, $vendor->toArray(), $this->getAuthUser());

        return $this->created($vendor, 'Vendor created successfully');
    }

    public function show(Vendor $vendor): JsonResponse
    {
        if ($vendor->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($vendor);
    }

    public function update(Request $request, Vendor $vendor): JsonResponse
    {
        if ($vendor->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'tax_id' => 'nullable|string|max:50',
            'contact_person' => 'nullable|string|max:100',
            'bank_account_number' => 'nullable|string|max:20',
            'bank_account_name' => 'nullable|string|max:100',
            'bank_code' => 'nullable|string|max:10',
            'bank_name' => 'nullable|string|max:100',
            'payment_terms' => 'nullable|integer|min:0|max:365',
            'status' => 'sometimes|in:active,inactive',
        ]);

        $oldValues = $vendor->only(array_keys($validated));
        $vendor->update($validated);

        AuditLog::log($vendor, 'updated', $oldValues, $validated, $this->getAuthUser());

        return $this->success($vendor->fresh(), 'Vendor updated successfully');
    }

    public function destroy(Vendor $vendor): JsonResponse
    {
        if ($vendor->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $vendor->delete();

        AuditLog::log($vendor, 'deleted', $vendor->toArray(), null, $this->getAuthUser());

        return $this->noContent('Vendor deleted successfully');
    }
}
