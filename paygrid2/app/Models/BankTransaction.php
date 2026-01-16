<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BankTransaction extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'organization_id',
        'bank_account_id',
        'transaction_type',
        'amount',
        'balance_before',
        'balance_after',
        'reference',
        'description',
        'paystack_reference',
        'source_type',
        'source_id',
        'transaction_date',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'balance_before' => 'decimal:2',
        'balance_after' => 'decimal:2',
        'transaction_date' => 'datetime',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function bankAccount(): BelongsTo
    {
        return $this->belongsTo(BankAccount::class);
    }

    public function isCredit(): bool
    {
        return $this->transaction_type === 'credit';
    }

    public function isDebit(): bool
    {
        return $this->transaction_type === 'debit';
    }
}
