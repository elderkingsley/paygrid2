<?php

namespace App\Http\Controllers\Api;

use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrganizationController extends BaseController
{
    public function show(): JsonResponse
    {
        $organization = $this->getAuthUser()->organization;

        return $this->success($organization);
    }

    public function update(Request $request): JsonResponse
    {
        $organization = $this->getAuthUser()->organization;

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'tax_id' => 'nullable|string|max:50',
            'rc_number' => 'nullable|string|max:50',
        ]);

        $oldValues = $organization->only(array_keys($validated));
        $organization->update($validated);

        AuditLog::log($organization, 'updated', $oldValues, $validated, $this->getAuthUser());

        return $this->success($organization->fresh(), 'Organization updated successfully');
    }

    public function auditLogs(Request $request): JsonResponse
    {
        $query = AuditLog::where('organization_id', $this->getOrganizationId())
            ->with('user:id,first_name,last_name,email');

        $this->applyFilters($query, $request, ['auditable_type', 'action', 'user_id']);
        $this->applyDateRange($query, $request, 'created_at');

        $query->orderBy('created_at', 'desc');

        $logs = $query->paginate($this->getPagination($request));

        return $this->paginated($logs);
    }
}
