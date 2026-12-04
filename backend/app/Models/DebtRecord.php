<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['couple_id', 'created_by', 'name', 'creditor', 'amount_cents', 'due_on', 'notes', 'approval_status', 'reviewed_by', 'reviewed_at'])]
class DebtRecord extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return ['due_on' => 'date:Y-m-d', 'reviewed_at' => 'datetime'];
    }

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function payments(): HasMany
    {
        return $this->hasMany(DebtPayment::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
