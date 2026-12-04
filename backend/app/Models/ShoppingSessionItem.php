<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['shopping_session_id', 'shopping_item_id', 'name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'actual_total_cents', 'status', 'assigned_to'])]
class ShoppingSessionItem extends Model
{
    use HasFactory;
    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ShoppingSession::class, 'shopping_session_id');
    }
}
