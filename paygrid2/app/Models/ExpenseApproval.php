<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenseApproval extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'expense_id',
        'workflow_level_id',
        'approver_id',
        'level_order',
        'status',
        'comments',
        'acted_at',
    ];

    protected $casts = [
        'level_order' => 'integer',
        'acted_at' => 'datetime',
    ];

    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    public function workflowLevel(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflowLevel::class, 'workflow_level_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approver_id');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function approve(?string $comments = null): void
    {
        $this->update([
            'status' => 'approved',
            'comments' => $comments,
            'acted_at' => now(),
        ]);
    }

    public function reject(string $reason): void
    {
        $this->update([
            'status' => 'rejected',
            'comments' => $reason,
            'acted_at' => now(),
        ]);
    }
}
