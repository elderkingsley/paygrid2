<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApprovalWorkflowLevel extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'workflow_id',
        'level_order',
        'name',
        'approver_type',
        'approver_id',
        'approver_role',
        'min_amount',
        'max_amount',
        'department_id',
        'is_required',
        'can_skip_if_same_as_previous',
    ];

    protected $casts = [
        'level_order' => 'integer',
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'is_required' => 'boolean',
        'can_skip_if_same_as_previous' => 'boolean',
    ];

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflow::class, 'workflow_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approver_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function getApprover(Expense $expense): ?User
    {
        return match ($this->approver_type) {
            'user' => User::find($this->approver_id),
            'role' => $this->getApproverByRole($expense),
            'department_head' => $expense->department?->manager,
            'dynamic' => $this->getDynamicApprover($expense),
            default => null,
        };
    }

    protected function getApproverByRole(Expense $expense): ?User
    {
        return User::where('organization_id', $expense->organization_id)
            ->whereHas('roles', fn($q) => $q->where('name', $this->approver_role))
            ->where('status', 'active')
            ->first();
    }

    protected function getDynamicApprover(Expense $expense): ?User
    {
        // Could implement more complex logic based on expense properties
        return $expense->department?->manager;
    }

    public function isApplicableToAmount(float $amount): bool
    {
        if ($this->min_amount && $amount < $this->min_amount) {
            return false;
        }

        if ($this->max_amount && $amount > $this->max_amount) {
            return false;
        }

        return true;
    }
}
