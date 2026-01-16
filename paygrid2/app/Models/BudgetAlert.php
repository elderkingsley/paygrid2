<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BudgetAlert extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'budget_id',
        'threshold_percentage',
        'alert_type',
        'triggered_at',
        'acknowledged_by_id',
        'acknowledged_at',
    ];

    protected $casts = [
        'threshold_percentage' => 'integer',
        'triggered_at' => 'datetime',
        'acknowledged_at' => 'datetime',
    ];

    public function budget(): BelongsTo
    {
        return $this->belongsTo(Budget::class);
    }

    public function acknowledgedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acknowledged_by_id');
    }

    public function isWarning(): bool
    {
        return $this->alert_type === 'warning';
    }

    public function isExceeded(): bool
    {
        return $this->alert_type === 'exceeded';
    }

    public function isAcknowledged(): bool
    {
        return !is_null($this->acknowledged_at);
    }

    public function acknowledge(User $user): void
    {
        $this->update([
            'acknowledged_by_id' => $user->id,
            'acknowledged_at' => now(),
        ]);
    }
}
