<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['shopping_list_id', 'name', 'category', 'quantity', 'unit', 'estimated_unit_cents', 'last_actual_unit_cents', 'priority', 'preferred_shop', 'assigned_to', 'notes', 'target_on'])]
class ShoppingItem extends Model
{
    use HasFactory;
    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function list(): BelongsTo
    {
        return $this->belongsTo(ShoppingList::class, 'shopping_list_id');
    }
}
