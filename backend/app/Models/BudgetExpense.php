<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['couple_id', 'shopping_session_id', 'amount_cents', 'category', 'spent_on'])]
class BudgetExpense extends Model
{
    use HasFactory;
    use HasUuids;

    protected function casts(): array
    {
        return ['spent_on' => 'date'];
    }

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(ShoppingSession::class, 'shopping_session_id');
    }
}
