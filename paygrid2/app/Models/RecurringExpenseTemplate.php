<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class RecurringExpenseTemplate extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'title',
        'description',
        'department_id',
        'beneficiary_type',
        'beneficiary_id',
        'estimated_amount',
        'frequency',
        'next_due_date',
        'workflow_id',
        'is_active',
        'created_by_id',
    ];

    protected $casts = [
        'estimated_amount' => 'decimal:2',
        'next_due_date' => 'date',
        'is_active' => 'boolean',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflow::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_id');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(RecurringExpenseTemplateLine::class, 'template_id');
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class, 'recurring_template_id');
    }

    public function beneficiary()
    {
        if ($this->beneficiary_type === 'vendor') {
            return $this->belongsTo(Vendor::class, 'beneficiary_id');
        }
        return $this->belongsTo(User::class, 'beneficiary_id');
    }

    public function isActive(): bool
    {
        return $this->is_active;
    }

    public function isDue(): bool
    {
        return $this->next_due_date && $this->next_due_date->isPast();
    }

    public function generateExpense(User $requester): Expense
    {
        $expense = Expense::create([
            'organization_id' => $this->organization_id,
            'title' => $this->title,
            'description' => $this->description,
            'requester_id' => $requester->id,
            'department_id' => $this->department_id,
            'beneficiary_type' => $this->beneficiary_type,
            'beneficiary_id' => $this->beneficiary_id,
            'workflow_id' => $this->workflow_id,
            'recurring_template_id' => $this->id,
            'status' => 'draft',
        ]);

        foreach ($this->lines as $line) {
            $expense->lines()->create([
                'account_id' => $line->account_id,
                'description' => $line->description,
                'quantity' => $line->quantity,
                'unit_price' => $line->unit_price,
                'amount' => $line->amount,
            ]);
        }

        $expense->calculateTotal();
        $this->updateNextDueDate();

        return $expense;
    }

    public function updateNextDueDate(): void
    {
        $nextDate = match ($this->frequency) {
            'weekly' => $this->next_due_date->addWeek(),
            'monthly' => $this->next_due_date->addMonth(),
            'quarterly' => $this->next_due_date->addQuarter(),
            'annually' => $this->next_due_date->addYear(),
            default => $this->next_due_date,
        };

        $this->update(['next_due_date' => $nextDate]);
    }
}
