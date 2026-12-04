<?php

namespace App\Models;

use Database\Factories\CoupleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'anniversary_date'])]
class Couple extends Model
{
    /** @use HasFactory<CoupleFactory> */
    use HasFactory;

    use HasUuids;

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'couple_members')->withPivot(['role', 'joined_at'])->withTimestamps();
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function prayerRequests(): HasMany
    {
        return $this->hasMany(PrayerRequest::class);
    }
}
