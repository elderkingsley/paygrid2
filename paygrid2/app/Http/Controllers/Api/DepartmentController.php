<?php

namespace App\Http\Controllers\Api;

use App\Models\AuditLog;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DepartmentController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = Department::where('organization_id', $this->getOrganizationId())
            ->with(['manager:id,first_name,last_name,email', 'parentDepartment:id,name']);

        $this->applyFilters($query, $request, ['status', 'parent_department_id']);
        $this->applySearch($query, $request, ['name', 'code']);
        $this->applySorting($query, $request, 'name', 'asc');

        $departments = $query->paginate($this->getPagination($request));

        return $this->paginated($departments);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'nullable|string|max:50',
            'description' => 'nullable|string|max:500',
            'manager_id' => 'nullable|uuid|exists:users,id',
            'parent_department_id' => 'nullable|uuid|exists:departments,id',
        ]);

        // Check code uniqueness within organization
        if (!empty($validated['code'])) {
            $exists = Department::where('organization_id', $this->getOrganizationId())
                ->where('code', $validated['code'])
                ->exists();

            if ($exists) {
                return $this->validationError(['code' => ['This department code is already in use.']]);
            }
        }

        $department = Department::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        AuditLog::log($department, 'created', null, $department->toArray(), $this->getAuthUser());

        return $this->created($department->load(['manager', 'parentDepartment']), 'Department created successfully');
    }

    public function show(Department $department): JsonResponse
    {
        if ($department->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($department->load(['manager', 'parentDepartment', 'childDepartments', 'users']));
    }

    public function update(Request $request, Department $department): JsonResponse
    {
        if ($department->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'code' => 'nullable|string|max:50',
            'description' => 'nullable|string|max:500',
            'manager_id' => 'nullable|uuid|exists:users,id',
            'parent_department_id' => 'nullable|uuid|exists:departments,id',
            'status' => 'sometimes|in:active,inactive',
        ]);

        // Check code uniqueness (excluding current department)
        if (!empty($validated['code'])) {
            $exists = Department::where('organization_id', $this->getOrganizationId())
                ->where('code', $validated['code'])
                ->where('id', '!=', $department->id)
                ->exists();

            if ($exists) {
                return $this->validationError(['code' => ['This department code is already in use.']]);
            }
        }

        // Prevent circular parent reference
        if (isset($validated['parent_department_id']) && $validated['parent_department_id'] === $department->id) {
            return $this->validationError(['parent_department_id' => ['A department cannot be its own parent.']]);
        }

        $oldValues = $department->only(array_keys($validated));
        $department->update($validated);

        AuditLog::log($department, 'updated', $oldValues, $validated, $this->getAuthUser());

        return $this->success($department->fresh()->load(['manager', 'parentDepartment']), 'Department updated successfully');
    }

    public function destroy(Department $department): JsonResponse
    {
        if ($department->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        // Check if department has users
        if ($department->users()->count() > 0) {
            return $this->error('Cannot delete department with assigned users', 400);
        }

        // Check if department has child departments
        if ($department->childDepartments()->count() > 0) {
            return $this->error('Cannot delete department with sub-departments', 400);
        }

        $department->delete();

        AuditLog::log($department, 'deleted', $department->toArray(), null, $this->getAuthUser());

        return $this->noContent('Department deleted successfully');
    }
}
