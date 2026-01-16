<?php

namespace App\Http\Controllers\Api;

use App\Models\ApprovalWorkflow;
use App\Models\ApprovalWorkflowLevel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkflowController extends BaseController
{
    public function index(Request $request): JsonResponse
    {
        $workflows = ApprovalWorkflow::where('organization_id', $this->getOrganizationId())
            ->with('levels')
            ->paginate($this->getPagination($request));

        return $this->paginated($workflows);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:500',
            'is_default' => 'boolean',
        ]);

        $workflow = ApprovalWorkflow::create([
            'organization_id' => $this->getOrganizationId(),
            ...$validated,
        ]);

        return $this->created($workflow, 'Workflow created successfully');
    }

    public function show(ApprovalWorkflow $workflow): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        return $this->success($workflow->load('levels'));
    }

    public function update(Request $request, ApprovalWorkflow $workflow): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:500',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $workflow->update($validated);

        return $this->success($workflow->fresh(), 'Workflow updated successfully');
    }

    public function destroy(ApprovalWorkflow $workflow): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $workflow->delete();

        return $this->noContent('Workflow deleted successfully');
    }

    public function addLevel(Request $request, ApprovalWorkflow $workflow): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'approver_type' => 'required|in:user,role,department_head,dynamic',
            'approver_id' => 'nullable|uuid',
            'approver_role' => 'nullable|string',
            'min_amount' => 'nullable|numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'is_required' => 'boolean',
        ]);

        $maxOrder = $workflow->levels()->max('level_order') ?? 0;

        $level = $workflow->levels()->create([
            ...$validated,
            'level_order' => $maxOrder + 1,
        ]);

        return $this->created($level, 'Level added successfully');
    }

    public function updateLevel(Request $request, ApprovalWorkflow $workflow, ApprovalWorkflowLevel $level): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:100',
            'approver_type' => 'sometimes|in:user,role,department_head,dynamic',
            'approver_id' => 'nullable|uuid',
            'approver_role' => 'nullable|string',
            'min_amount' => 'nullable|numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0',
            'department_id' => 'nullable|uuid|exists:departments,id',
            'is_required' => 'boolean',
        ]);

        $level->update($validated);

        return $this->success($level->fresh(), 'Level updated successfully');
    }

    public function deleteLevel(ApprovalWorkflow $workflow, ApprovalWorkflowLevel $level): JsonResponse
    {
        if ($workflow->organization_id !== $this->getOrganizationId()) {
            return $this->notFound();
        }

        $level->delete();

        return $this->noContent('Level deleted successfully');
    }
}
