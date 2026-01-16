<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BankAccount extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'organization_id',
        'account_type',
        'department_id',
        'paystack_dva_id',
        'account_number',
        'account_name',
        'bank_name',
        'bank_code',
        'balance',
        'is_primary',
        'status',
    ];

    protected $casts = [
        'balance' => 'decimal:2',
        'is_primary' => 'boolean',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(BankTransaction::class);
    }

    public function disbursements(): HasMany
    {
        return $this->hasMany(Disbursement::class);
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function isPrimary(): bool
    {
        return $this->is_primary;
    }

    public function credit(float $amount, string $reference, string $description, ?string $paystackReference = null, string $sourceType = 'deposit', ?string $sourceId = null): BankTransaction
    {
        $balanceBefore = $this->balance;
        $this->increment('balance', $amount);

        return $this->transactions()->create([
            'organization_id' => $this->organization_id,
            'transaction_type' => 'credit',
            'amount' => $amount,
            'balance_before' => $balanceBefore,
            'balance_after' => $this->balance,
            'reference' => $reference,
            'description' => $description,
            'paystack_reference' => $paystackReference,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'transaction_date' => now(),
        ]);
    }

    public function debit(float $amount, string $reference, string $description, ?string $paystackReference = null, string $sourceType = 'disbursement', ?string $sourceId = null): BankTransaction
    {
        $balanceBefore = $this->balance;
        $this->decrement('balance', $amount);

        return $this->transactions()->create([
            'organization_id' => $this->organization_id,
            'transaction_type' => 'debit',
            'amount' => $amount,
            'balance_before' => $balanceBefore,
            'balance_after' => $this->balance,
            'reference' => $reference,
            'description' => $description,
            'paystack_reference' => $paystackReference,
            'source_type' => $sourceType,
            'source_id' => $sourceId,
            'transaction_date' => now(),
        ]);
    }

    public function hasSufficientBalance(float $amount): bool
    {
        return $this->balance >= $amount;
    }
}
