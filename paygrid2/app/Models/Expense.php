<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Expense extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'expense_number',
        'title',
        'description',
        'requester_id',
        'department_id',
        'total_amount',
        'currency',
        'status',
        'beneficiary_type',
        'beneficiary_id',
        'bank_account_number',
        'bank_account_name',
        'bank_code',
        'bank_name',
        'payment_method',
        'due_date',
        'submitted_at',
        'approved_at',
        'paid_at',
        'rejection_reason',
        'rejected_by_id',
        'workflow_id',
        'current_approval_level',
        'recurring_template_id',
        'metadata',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'due_date' => 'date',
        'submitted_at' => 'datetime',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
        'metadata' => 'array',
        'current_approval_level' => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (Expense $expense) {
            if (empty($expense->expense_number)) {
                $expense->expense_number = self::generateExpenseNumber($expense->organization_id);
            }
        });
    }

    public static function generateExpenseNumber(string $organizationId): string
    {
        $year = now()->format('Y');
        $count = self::where('organization_id', $organizationId)
            ->whereYear('created_at', $year)
            ->count() + 1;

        return sprintf('EXP-%s-%04d', $year, $count);
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function rejectedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rejected_by_id');
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflow::class);
    }

    public function recurringTemplate(): BelongsTo
    {
        return $this->belongsTo(RecurringExpenseTemplate::class);
    }

    public function lines(): HasMany
    {
        return $this->hasMany(ExpenseLine::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ExpenseAttachment::class);
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(ExpenseApproval::class)->orderBy('level_order');
    }

    public function disbursement(): HasOne
    {
        return $this->hasOne(Disbursement::class);
    }

    public function beneficiary()
    {
        if ($this->beneficiary_type === 'vendor') {
            return $this->belongsTo(Vendor::class, 'beneficiary_id');
        }
        return $this->belongsTo(User::class, 'beneficiary_id');
    }

    public function calculateTotal(): void
    {
        $this->total_amount = $this->lines()->sum('amount');
        $this->saveQuietly();
    }

    public function isDraft(): bool
    {
        return $this->status === 'draft';
    }

    public function isPendingApproval(): bool
    {
        return $this->status === 'pending_approval';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isPaid(): bool
    {
        return $this->status === 'paid';
    }

    public function canBeEdited(): bool
    {
        return in_array($this->status, ['draft', 'rejected']);
    }

    public function canBeSubmitted(): bool
    {
        return $this->status === 'draft' && $this->lines()->count() > 0;
    }

    public function canBeRecalled(): bool
    {
        return $this->status === 'pending_approval';
    }

    public function getPendingApproval(): ?ExpenseApproval
    {
        return $this->approvals()->where('status', 'pending')->first();
    }

    public function getCurrentApprovalLevel(): ?ExpenseApproval
    {
        return $this->approvals()
            ->where('level_order', $this->current_approval_level)
            ->first();
    }
}
