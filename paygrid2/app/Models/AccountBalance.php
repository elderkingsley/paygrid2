<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountBalance extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'organization_id',
        'account_id',
        'fiscal_period_id',
        'opening_debit',
        'opening_credit',
        'period_debit',
        'period_credit',
        'closing_debit',
        'closing_credit',
    ];

    protected $casts = [
        'opening_debit' => 'decimal:2',
        'opening_credit' => 'decimal:2',
        'period_debit' => 'decimal:2',
        'period_credit' => 'decimal:2',
        'closing_debit' => 'decimal:2',
        'closing_credit' => 'decimal:2',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ChartOfAccount::class, 'account_id');
    }

    public function fiscalPeriod(): BelongsTo
    {
        return $this->belongsTo(FiscalPeriod::class);
    }

    public function getOpeningBalance(): float
    {
        return $this->opening_debit - $this->opening_credit;
    }

    public function getPeriodMovement(): float
    {
        return $this->period_debit - $this->period_credit;
    }

    public function getClosingBalance(): float
    {
        return $this->closing_debit - $this->closing_credit;
    }

    public function recalculate(): void
    {
        $this->closing_debit = $this->opening_debit + $this->period_debit;
        $this->closing_credit = $this->opening_credit + $this->period_credit;
        $this->save();
    }
}
