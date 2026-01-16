<?php

namespace App\Http\Controllers\Api;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class UserController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $query = User::where('organization_id', $this->getOrganizationId())
            ->with(['department:id,name', 'roles']);

        $this->applyFilters($query, $request, ['status', 'department_id']);
        $this->applySearch($query, $request, ['first_name', 'last_name', 'email']);
        $this->applySorting($query, $request);

        $users = $query->paginate($this->getPagination($request));

        return $this->paginated($users);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'email' => 'required|email',
            'phone' => 'nullable|string|max:20',
            'password' => ['required', Password::min(8)->letters()->numbers()],
            'department_id' => 'nullable|uuid|exists:departments,id',
            'roles' => 'nullable|array',
            'roles.*' => 'string|exists:roles,name',
        ]);

        // Check email uniqueness within organization
        $exists = User::where('organization_id', $this->getOrganizationId())
            ->where('email', $validated['email'])
            ->exists();

        if ($exists) {
            return $this->validationError(['email' => ['This email is already in use in your organization.']]);
        }

        $user = User::create([
            'organization_id' => $this->getOrganizationId(),
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => $validated['password'],
            'department_id' => $validated['department_id'] ?? null,
            'status' => 'active',
        ]);

        // Assign roles
        $roles = $validated['roles'] ?? ['requester'];
        $user->syncRoles($roles);

        AuditLog::log($user, 'created', null, $user->toArray(), $this->getAuthUser());

        return $this->created($user->load(['department', 'roles']), 'User created successfully');
    }

    public function show(User $user): JsonResponse
    {
        if ($user->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($user->load(['department', 'roles', 'permissions']));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if ($user->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'first_name' => 'sometimes|string|max:100',
            'last_name' => 'sometimes|string|max:100',
            'phone' => 'nullable|string|max:20',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'status' => 'sometimes|in:active,inactive,suspended',
        ]);

        $oldValues = $user->only(array_keys($validated));
        $user->update($validated);

        AuditLog::log($user, 'updated', $oldValues, $validated, $this->getAuthUser());

        return $this->success($user->fresh()->load(['department', 'roles']), 'User updated successfully');
    }

    public function destroy(User $user): JsonResponse
    {
        if ($user->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        if ($user->is_owner) {
            return $this->forbidden('Cannot delete the organization owner');
        }

        if ($user->id === $this->getAuthUser()->id) {
            return $this->forbidden('Cannot delete your own account');
        }

        $user->delete();

        AuditLog::log($user, 'deleted', $user->toArray(), null, $this->getAuthUser());

        return $this->noContent('User deleted successfully');
    }

    public function assignRoles(Request $request, User $user): JsonResponse
    {
        if ($user->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'roles' => 'required|array',
            'roles.*' => 'string|exists:roles,name',
        ]);

        // Prevent changing owner role
        if ($user->is_owner && !in_array('owner', $validated['roles'])) {
            return $this->forbidden('Cannot remove owner role from organization owner');
        }

        $oldRoles = $user->getRoleNames()->toArray();
        $user->syncRoles($validated['roles']);

        AuditLog::log($user, 'updated', ['roles' => $oldRoles], ['roles' => $validated['roles']], $this->getAuthUser());

        return $this->success($user->fresh()->load('roles'), 'Roles updated successfully');
    }
}
