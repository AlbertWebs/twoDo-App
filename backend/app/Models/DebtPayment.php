<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['debt_record_id', 'created_by', 'amount_cents', 'paid_on', 'note', 'approval_status', 'reviewed_by', 'reviewed_at'])]
class DebtPayment extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return ['paid_on' => 'date:Y-m-d', 'reviewed_at' => 'datetime'];
    }

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function debt(): BelongsTo
    {
        return $this->belongsTo(DebtRecord::class, 'debt_record_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
