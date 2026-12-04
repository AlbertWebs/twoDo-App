<?php

namespace App\Models;

use Database\Factories\TaskFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['couple_id', 'created_by', 'assigned_to', 'title', 'description', 'priority', 'status', 'due_at', 'completed_at', 'repeat_days'])]
class Task extends Model
{
    protected $attributes = ['priority' => 'normal', 'status' => 'open'];

    /** @use HasFactory<TaskFactory> */
    use HasFactory;

    use HasUuids;

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'completed_at' => 'datetime', 'repeat_days' => 'array'];
    }

    public function uniqueIds(): array
    {
        return ['public_id'];
    }

    public function couple(): BelongsTo
    {
        return $this->belongsTo(Couple::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }
}
