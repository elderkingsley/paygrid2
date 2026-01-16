<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Budget extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'fiscal_period_id',
        'department_id',
        'account_id',
        'budgeted_amount',
        'actual_amount',
        'variance',
        'notes',
    ];

    protected $casts = [
        'budgeted_amount' => 'decimal:2',
        'actual_amount' => 'decimal:2',
        'variance' => 'decimal:2',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function fiscalPeriod(): BelongsTo
    {
        return $this->belongsTo(FiscalPeriod::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(ChartOfAccount::class, 'account_id');
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(BudgetAlert::class);
    }

    public function recalculate(): void
    {
        $this->variance = $this->budgeted_amount - $this->actual_amount;
        $this->save();
    }

    public function getUtilizationPercentage(): float
    {
        if ($this->budgeted_amount == 0) {
            return 0;
        }

        return ($this->actual_amount / $this->budgeted_amount) * 100;
    }

    public function isOverBudget(): bool
    {
        return $this->actual_amount > $this->budgeted_amount;
    }

    public function getRemainingAmount(): float
    {
        return max(0, $this->budgeted_amount - $this->actual_amount);
    }

    public function addActual(float $amount): void
    {
        $this->actual_amount += $amount;
        $this->recalculate();
        $this->checkThresholds();
    }

    protected function checkThresholds(): void
    {
        $utilization = $this->getUtilizationPercentage();

        if ($utilization >= 100 && !$this->hasAlert('exceeded', 100)) {
            $this->createAlert('exceeded', 100);
        } elseif ($utilization >= 80 && !$this->hasAlert('warning', 80)) {
            $this->createAlert('warning', 80);
        }
    }

    protected function hasAlert(string $type, int $threshold): bool
    {
        return $this->alerts()
            ->where('alert_type', $type)
            ->where('threshold_percentage', $threshold)
            ->exists();
    }

    protected function createAlert(string $type, int $threshold): void
    {
        $this->alerts()->create([
            'alert_type' => $type,
            'threshold_percentage' => $threshold,
            'triggered_at' => now(),
        ]);
    }
}
