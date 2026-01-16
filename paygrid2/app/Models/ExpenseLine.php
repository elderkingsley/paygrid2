<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenseLine extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'expense_id',
        'account_id',
        'description',
        'quantity',
        'unit_price',
        'amount',
        'tax_rate',
        'tax_amount',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_price' => 'decimal:2',
        'amount' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::saving(function (ExpenseLine $line) {
            $line->amount = $line->quantity * $line->unit_price;
            if ($line->tax_rate) {
                $line->tax_amount = $line->amount * ($line->tax_rate / 100);
            }
        });

        static::saved(function (ExpenseLine $line) {
            $line->expense->calculateTotal();
        });

        static::deleted(function (ExpenseLine $line) {
            $line->expense->calculateTotal();
        });
    }

    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ChartOfAccount::class, 'account_id');
    }
}
