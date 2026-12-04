<?php

namespace App\Models;

use Database\Factories\PlannedPurchaseContributionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['planned_purchase_id', 'user_id', 'amount_cents', 'note'])]
class PlannedPurchaseContribution extends Model
{
    /** @use HasFactory<PlannedPurchaseContributionFactory> */
    use HasFactory;

    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }
}
