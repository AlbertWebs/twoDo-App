<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['couple_id', 'created_by', 'name', 'kind', 'budget_cents', 'recurrence', 'custom_interval_days', 'next_shopping_on', 'is_template', 'archived_at'])]
class ShoppingList extends Model
{
    use HasFactory;
    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    protected function casts(): array
    {
        return ['is_template' => 'boolean', 'next_shopping_on' => 'date:Y-m-d', 'archived_at' => 'datetime'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(ShoppingItem::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(ShoppingSession::class);
    }

    public function couple(): BelongsTo
    {
        return $this->belongsTo(Couple::class);
    }
}
