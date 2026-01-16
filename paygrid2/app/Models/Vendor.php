<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Vendor extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'name',
        'email',
        'phone',
        'address',
        'city',
        'state',
        'tax_id',
        'contact_person',
        'bank_account_number',
        'bank_account_name',
        'bank_code',
        'bank_name',
        'payment_terms',
        'status',
    ];

    protected $casts = [
        'payment_terms' => 'integer',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function hasBankDetails(): bool
    {
        return !empty($this->bank_account_number) && !empty($this->bank_code);
    }
}
