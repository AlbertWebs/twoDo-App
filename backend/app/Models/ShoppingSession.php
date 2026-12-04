<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['shopping_list_id', 'started_by', 'completed_by', 'status', 'budget_cents', 'shop', 'payment_method', 'receipt_path', 'completed_at'])]
class ShoppingSession extends Model
{
    use HasFactory;
    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    protected function casts(): array
    {
        return ['completed_at' => 'datetime'];
    }

    public function list(): BelongsTo
    {
        return $this->belongsTo(ShoppingList::class, 'shopping_list_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ShoppingSessionItem::class);
    }

    public function expense(): HasOne
    {
        return $this->hasOne(BudgetExpense::class);
    }
}
