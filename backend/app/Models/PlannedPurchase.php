<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['couple_id', 'created_by', 'name', 'image_path', 'estimated_cents', 'saved_cents', 'target_on', 'priority', 'supplier', 'product_url', 'notes'])]
class PlannedPurchase extends Model
{
    use HasFactory;
    use HasUuids;

    protected function casts(): array
    {
        return ['target_on' => 'date'];
    }

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function contributions(): HasMany
    {
        return $this->hasMany(PlannedPurchaseContribution::class);
    }
}
