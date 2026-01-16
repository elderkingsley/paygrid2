<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecurringExpenseTemplateLine extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'template_id',
        'account_id',
        'description',
        'quantity',
        'unit_price',
        'amount',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_price' => 'decimal:2',
        'amount' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::saving(function (RecurringExpenseTemplateLine $line) {
            $line->amount = $line->quantity * $line->unit_price;
        });
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(RecurringExpenseTemplate::class, 'template_id');
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ChartOfAccount::class, 'account_id');
    }
}
